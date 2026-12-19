// 第三个独立参与者。只用 Node.js 自带的 fetch，不依赖课程客户端或服务器代码。
import { randomUUID } from 'node:crypto';
import { setTimeout as wait } from 'node:timers/promises';

const args = process.argv.slice(2);
const [base = 'http://127.0.0.1:8787', room = 'blue', name = '联调员', text = '能看见吗？'] =
  args.filter(x => !x.startsWith('--'));
const watch = args.includes('--watch');
const broken = args.includes('--broken');

async function request(path, { token, data, expected } = {}) {
  const response = await fetch(new URL(path, base), {
    method: data ? 'POST' : 'GET',
    headers: {
      ...(token && { Authorization: 'Bearer ' + token }),
      ...(data && { 'Content-Type': 'application/json' }),
    },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(8000),
    redirect: 'error',
  });
  const result = await response.json();
  if (expected) {
    if (response.status === 400 && result.error?.code === expected) {
      console.log('已复现预期错误', response.status, expected, result.error.message);
      return;
    }
    throw new Error('没有得到预期的 400 ' + expected);
  }
  if (!response.ok) throw new Error([response.status, result.error?.code, result.error?.message].join(' '));
  return result;
}

async function main() {
  const url = new URL(base);
  if (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) {
    throw new Error('跨网络请使用讲师给出的 HTTPS 地址。');
  }
  const health = await request('/healthz');
  console.log('服务可达，机器人模式', health.mode);
  const { token, userId } = await request('/api/join', { data: { room, name, code: process.env.ROOM_CODE || 'demo' } });
  console.log('已加入', room, name);
  const clientId = randomUUID();
  if (broken) {
    await request('/api/messages', { token, data: { clientId, body: text }, expected: 'INVALID_TEXT' });
  }
  const data = { clientId, text };
  const sent = await request('/api/messages', { token, data });
  const again = await request('/api/messages', { token, data });
  if (sent.duplicate || !again.duplicate || again.message.id !== sent.message.id) throw new Error('重投结果不一致。');
  console.log('服务端已接受，重发仍为同一条消息', sent.message.id);
  let after = 0;
  do {
    const { messages, cursor, gap } = await request('/api/messages?after=' + after, { token });
    if (gap) console.log('部分历史已过期。');
    if (after === 0) {
      const own = messages.filter(m => m.userId === userId && m.clientId === clientId);
      if (own.length !== 1 || own[0].text !== text) throw new Error('回读未找到唯一且原文一致的消息。');
      console.log('回读通过，当前游标', cursor);
      if (watch) console.log('等待组员回复，按 Ctrl+C 停止。');
    }
    for (const m of messages) {
      if (m.id >= sent.message.id) {
        console.log(JSON.stringify({ id: m.id, name: m.name, text: m.text, replyTo: m.replyTo, image: Boolean(m.image) }));
      }
    }
    after = cursor;
    if (watch) await wait(1000);
  } while (watch);
}

main().catch(error => {
  console.error('联调失败。', error.message);
  console.error('请先检查地址和 /healthz，再核对房间、入场码与 API.md 中的错误表。');
  process.exitCode = 1;
});
