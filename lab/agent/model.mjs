import { activityNames, lookup } from './tool.mjs';

export class ModelError extends Error {}

// 模拟器只生成请求和答案，地点与时间必须来自程序回填的工具结果。
export function simulate(messages) {
  const last = messages.at(-1);
  if (last.role === 'tool') {
    const { event, place, time } = JSON.parse(last.content);
    const question = messages.at(-3).content;
    if (messages[0].content.startsWith('你是阿舟')) {
      return { content: `${event}活动，${time}，${place}。` };
    }
    if (/几点|时间|什么时候/.test(question)) return { content: `${event}活动在${time} 开始。` };
    return { content: `${event}活动在${place}举行。` };
  }

  const question = last.content;
  // 刻意让模拟模型提出一次未收录的请求，以便学生看到程序拒绝它。
  const mentioned = text => activityNames.find(name => text.includes(name));
  let event = mentioned(question) ?? (question.includes('游泳') ? '游泳' : undefined);
  if (!event && /那|几点|哪里|哪儿|时间|地点/.test(question)) {
    const previous = messages.findLast(m => m.role === 'user' && mentioned(m.content));
    if (previous) event = mentioned(previous.content);
  }
  if (!event) return { content: `你想查${activityNames.join('还是')}？请告诉我活动名。` };
  return {
    content: null,
    tool_calls: [{
      type: 'function', id: 'call_1',
      function: { name: 'lookup_event', arguments: JSON.stringify({ event }) }
    }]
  };
}

export function connectModel(env, request = fetch) {
  if (!env.MODEL_API_KEY?.trim() || !env.MODEL_NAME?.trim() || !URL.canParse(env.MODEL_URL)) {
    throw new Error('真实模式需要在服务端设置 MODEL_URL、MODEL_NAME 和 MODEL_API_KEY。');
  }
  const url = new URL(env.MODEL_URL);
  const local = url.protocol === 'http:' && ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname);
  if ((!local && url.protocol !== 'https:') || url.username || url.password || url.search || url.hash) {
    throw new Error('MODEL_URL 应为不含凭据、查询参数或片段的 HTTPS 接口地址。本机模拟可用 HTTP。');
  }
  const openAI = url.hostname === 'api.openai.com';
  const options = openAI
    ? { max_completion_tokens: 300, reasoning_effort: 'none' }
    : { max_tokens: 300, ...(url.hostname === 'api.deepseek.com' && { thinking: { type: 'disabled' } }) };
  let remaining = Number(env.MODEL_CALL_LIMIT ?? 320);
  if (!Number.isSafeInteger(remaining) || remaining < 1) {
    throw new Error('MODEL_CALL_LIMIT 必须是正整数。');
  }

  return async function complete(messages, signal) {
    signal.throwIfAborted();
    if (remaining < 1) throw new ModelError('本次服务的模型调用次数已用完，请讲师切回模拟模式。');
    remaining -= 1;
    const response = await request(url, {
      method: 'POST', signal, redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.MODEL_API_KEY}` },
      body: JSON.stringify({
        model: env.MODEL_NAME, ...options,
        messages: openAI ? [{ ...messages[0], role: 'developer' }, ...messages.slice(1)] : messages,
        ...(messages.at(-1).role === 'user' && { tools: [lookup] })
      })
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (response.status === 402) throw new ModelError('模型余额不足，请讲师切回模拟模式。');
      if (response.status === 429) throw new ModelError('模型限流或额度不足，请稍后再试或切回模拟模式。');
      if (response.status === 401) throw new ModelError('模型鉴权失败，请讲师检查服务端配置。');
      throw new ModelError(`模型服务返回 HTTP ${response.status}，请讲师检查接口或切回模拟模式。`);
    }
    const choice = (await response.json()).choices?.[0];
    const message = choice?.message;
    const called = Array.isArray(message?.tool_calls) && message.tool_calls.length > 0;
    if (message?.role !== 'assistant' || message.refusal ||
        choice.finish_reason !== (called ? 'tool_calls' : 'stop')) {
      throw new ModelError('模型没有给出完整答复，请缩短问题或切回模拟模式。');
    }
    return message;
  };
}
