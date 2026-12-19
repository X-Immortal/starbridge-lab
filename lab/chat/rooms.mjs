import { randomBytes, randomUUID } from 'node:crypto';
import { checkCursor, messageInput, nickname, RequestError } from './validation.mjs';

const HISTORY = 100;
const SESSION_MS = 4 * 60 * 60 * 1000;

// 限制一次意外循环能发送的请求数。每个窗口独立计数。
function limiter(max) {
  let start = 0;
  let count = 0;
  return () => {
    const now = Date.now();
    if (now - start >= 1000) {
      start = now;
      count = 0;
    }
    if (++count > max) throw new RequestError(429, 'RATE_LIMITED', '请求过快，请等待一秒再试。');
  };
}

function append(room, fields) {
  const message = { id: ++room.latest, createdAt: new Date().toISOString(), ...fields };
  room.messages.push(message);
  if (room.messages.length > HISTORY) room.messages.shift();
  return message;
}

export function createRooms(codes, agent) {
  const rooms = new Map();
  for (const [name, code] of codes) {
    rooms.set(name, { name, code, open: true, latest: 0, messages: [], generation: 0 });
  }
  const sessions = new Map();
  const joinLimit = limiter(80);

  function session(token) {
    const current = sessions.get(token);
    if (!current || current.expires <= Date.now()) {
      sessions.delete(token);
      throw new RequestError(401, 'SESSION_EXPIRED', '凭证缺失或会话已失效，请重新加入房间。');
    }
    return current;
  }

  function countSessions(room) {
    let total = 0;
    const now = Date.now();
    for (const [token, item] of sessions) {
      if (item.expires <= now) sessions.delete(token);
      else if (item.room === room) total++;
    }
    return total;
  }

  function join({ room: roomName, code, name: rawName }) {
    joinLimit();
    const room = rooms.get(roomName);
    if (!room || code !== room.code) {
      throw new RequestError(403, 'BAD_CODE', '房间名或入场码有误，请与组员核对。');
    }
    if (!room.open) throw new RequestError(403, 'ROOM_CLOSED', '房间已关闭，请联系讲师。');
    const name = nickname(rawName);
    if (countSessions(room) >= 256) {
      throw new RequestError(429, 'ROOM_FULL', '房间会话已满，请联系讲师。');
    }
    const token = randomBytes(32).toString('base64url');
    const userId = randomUUID();
    sessions.set(token, {
      room, userId, name, expires: Date.now() + SESSION_MS, sent: new Set(),
      pollLimit: limiter(10), sendLimit: limiter(6),
    });
    return { token, userId, room: roomName, name, mode: agent?.mode ?? 'off' };
  }

  // 等待模型期间房间仍可接收消息。旧课次的回复不得进入新会话。
  async function respond(room, { userId, name, text, id }) {
    const generation = room.generation;
    let reply;
    try {
      reply = await agent.respond({ room: room.name, sessionId: userId, name, text, id });
    } catch {
      reply = {
        name: text.startsWith('@小星') ? '小星' : '阿舟',
        text: '这次调用未完成，请稍后重试。',
        trace: [{ step: '调用失败', detail: '请讲师检查模型服务。' }],
      };
    }
    if (!reply || room.generation !== generation) return;
    append(room, {
      clientId: randomUUID(), role: 'bot', userId: 'bot:' + reply.name, name: reply.name,
      text: reply.text, replyTo: id, trace: reply.trace,
    });
  }

  function send(token, body) {
    const { room, userId, name, sent, sendLimit } = session(token);
    sendLimit();
    const input = messageInput(body);
    const { clientId, replyTo, text, image } = input;
    if (sent.has(clientId)) {
      const prior = room.messages.find(m => m.userId === userId && m.clientId === clientId);
      if (!prior) throw new RequestError(409, 'MESSAGE_EXPIRED', '这条消息已投递并移出历史。');
      if (prior.text !== text || prior.replyTo !== replyTo || prior.image !== image) {
        throw new RequestError(409, 'CLIENT_ID_CONFLICT', '该 clientId 已用于另一条消息，请为新消息另取编号。');
      }
      return { message: prior, duplicate: true };
    }
    if (replyTo !== undefined && !room.messages.some(m => m.id === replyTo)) {
      throw new RequestError(409, 'REPLY_EXPIRED', '本房间历史中找不到原消息，请取消引用再发。');
    }
    if (sent.size >= 2048) throw new RequestError(429, 'SESSION_FULL', '发送量已达本次会话上限，请重新加入。');
    const message = append(room, { userId, name, role: 'user', ...input });
    sent.add(clientId);
    if (agent && /^@(小星|阿舟)(?:\s|$)/u.test(text)) void respond(room, message);
    return { message, duplicate: false };
  }

  function read(token, value) {
    const { room, pollLimit } = session(token);
    pollLimit();
    const after = checkCursor(value, room.latest);
    const gap = after < room.latest - room.messages.length;
    return { messages: room.messages.filter(m => m.id > after), cursor: room.latest, gap };
  }

  function manage({ action, room: roomName }) {
    if (action !== 'list') {
      const room = rooms.get(roomName);
      if (!room || !['close', 'open', 'reset'].includes(action)) {
        throw new RequestError(400, 'INVALID_ACTION', '请检查管理动作和房间名。');
      }
      if (action === 'open') room.open = true;
      else {
        if (action === 'close') room.open = false;
        if (action === 'reset') {
          room.messages = [];
          room.latest = 0;
        }
        room.generation++;
        for (const [token, item] of sessions) {
          if (item.room === room) sessions.delete(token);
        }
        agent?.clear(room.name);
      }
    }
    return {
      rooms: [...rooms.values()].map(room => ({
        room: room.name, open: room.open, sessions: countSessions(room), messages: room.messages.length,
      })),
    };
  }

  return { join, send, read, manage };
}
