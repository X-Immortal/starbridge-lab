import roles from './roles.json' with { type: 'json' };
import { connectModel, ModelError, simulate } from './model.mjs';
import { activityNames, execute } from './tool.mjs';

const clip = (text, max) => [...text].slice(0, max).join('');

// 一轮对话最多请求两次模型。第二次只能给出答案。
async function runTurn(complete, messages, trace, signal) {
  let answer = await complete(messages, signal);
  if (answer.tool_calls?.length) {
    if (!Array.isArray(answer.tool_calls) || answer.tool_calls.length !== 1) {
      throw new ModelError('一次只能查询一个活动，本次未执行工具。');
    }
    const [call] = answer.tool_calls;
    const result = execute(call);
    if (!result) {
      trace.push({ step: '工具请求', detail: '工具名或参数不在白名单内，程序已拒绝。' });
      throw new ModelError(`没有执行工具。请改问${activityNames.join('或')}，每次只查一个活动。`);
    }
    trace.push({ step: '工具请求', detail: `lookup_event(${JSON.stringify({ event: result.event })})` });
    trace.push({ step: '程序执行', detail: `查询 events.json，在活动表中找到“${result.event}”。` });
    const content = JSON.stringify(result);
    messages.push(
      { role: 'assistant', content: null, tool_calls: [call] },
      { role: 'tool', tool_call_id: call.id, content }
    );
    trace.push({ step: '结果回填', detail: content });
    answer = await complete(messages, signal);
    if (answer.tool_calls?.length) throw new ModelError('已执行一次工具，停止继续调用。');
  }
  if (typeof answer.content !== 'string' || !answer.content.trim()) {
    throw new ModelError('模型没有返回文字，请换个问题。');
  }
  return answer.content.trim();
}

/**
 * @param {{env?: NodeJS.ProcessEnv, timeoutMs?: number}} options
 * @returns {{ mode: 'mock'|'live', respond: Function, clear: (room:string)=>void }}
 */
export function createAgent({ env = process.env, timeoutMs = 15000 } = {}) {
  const mode = env.AGENT_MODE ?? 'mock';
  if (!['live', 'mock'].includes(mode)) throw new Error('AGENT_MODE 只能是 mock 或 live。');
  const complete = mode === 'live' ? connectModel(env) : simulate;
  const conversations = new Map();

  function clear(room) {
    for (const [key, chat] of conversations) {
      if (chat.room !== room) continue;
      chat.active?.abort();
      conversations.delete(key);
    }
  }

  async function respond({ room, sessionId, text, id, role = 'user' }) {
    const trigger = /^@(小星|阿舟)(?:\s|$)/u.exec(text);
    if (role !== 'user' || !trigger) return null;
    const bot = trigger[1];
    const { opening, style } = roles[bot];
    const key = JSON.stringify([room, sessionId, bot]);
    const now = Date.now();
    for (const [oldKey, old] of conversations) {
      if (!old.active && now - old.updated > 4 * 3600_000) conversations.delete(oldKey);
    }
    const chat = conversations.get(key) ?? { room, lastId: 0, history: [] };
    if (id <= chat.lastId) return null;
    chat.lastId = id;
    chat.updated = now;
    conversations.set(key, chat);

    const trace = [];
    function finish(step, answer) {
      const text = clip(answer, 500);
      trace.push({ step, detail: text });
      return { name: bot, text, trace };
    }
    if (chat.active) return finish('等待', '上一条问题还在处理中，请等我答完再问一次。');
    const question = text.slice(trigger[0].length).trim();
    if (!question) return finish('提示', '请在名字后加上问题，例如“查一下观星活动在哪儿？”');
    const user = { role: 'user', content: question };
    const system = `你是${bot}。${style} 只讨论虚构的星桥校园活动。地点与时间须调用 lookup_event 核实。不了解的活动请同学确认名称。直接给出简短中文正文，程序会另加开场白。`;
    const messages = [{ role: 'system', content: system }, ...chat.history, user];
    trace.push({ step: '模型输入', detail: `${bot}，带入 ${chat.history.length / 2} 轮对话。本轮问“${clip(question, 80)}”` });
    const active = new AbortController();
    chat.active = active;
    const signal = AbortSignal.any([active.signal, AbortSignal.timeout(timeoutMs)]);
    try {
      const answer = await runTurn(complete, messages, trace, signal);
      if (active.signal.aborted) return null;
      chat.history = [...chat.history, user, { role: 'assistant', content: clip(answer, 500) }].slice(-6);
      return finish('最终回答', opening + answer);
    } catch (error) {
      if (active.signal.aborted) return null;
      if (signal.aborted) return finish('停止', '模型响应超时，请稍后重发或切回模拟模式。');
      return finish('停止', error instanceof ModelError ? error.message : '模型连接或响应异常，请讲师检查接口。');
    } finally {
      chat.active = null;
    }
  }
  return { mode, respond, clear };
}
