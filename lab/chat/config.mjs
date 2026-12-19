export const LOCAL_ADMIN = 'local-teacher';

export function config(env, mode) {
  const adminToken = env.ADMIN_TOKEN || LOCAL_ADMIN;
  const rooms = new Map();
  for (const entry of (env.ROOMS ?? 'blue:demo,green:demo').split(',')) {
    const pair = /^([a-zA-Z0-9_-]{1,32}):([a-zA-Z0-9_-]{1,128})$/.exec(entry.trim());
    if (!pair || rooms.has(pair[1])) {
      throw new Error('请为每间教室设置不同的房间名。示例格式为 ROOMS=blue:demo,green:demo');
    }
    rooms.set(pair[1], pair[2]);
  }
  const origins = new Set((env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean));
  for (const origin of origins) {
    if (!origin.startsWith('https://') || new URL(origin).origin !== origin) {
      throw new Error('ALLOWED_ORIGINS 填入逗号分隔的 HTTPS 来源，示例为 https://chat.example.edu');
    }
  }
  const local = ['127.0.0.1', '::1', 'localhost'].includes(env.HOST || '127.0.0.1');
  const shared = !local || origins.size > 0;
  if ((shared || mode === 'live') && [...rooms.values()].some(code => code.length < 12)) {
    throw new Error('对外接入或使用真实模型时，ROOMS 中每间房都需要至少 12 位随机入场码。');
  }
  if (shared && adminToken.length < 24) {
    throw new Error('对外接入时请设置至少 24 位的 ADMIN_TOKEN。');
  }
  return { rooms, origins, adminToken };
}
