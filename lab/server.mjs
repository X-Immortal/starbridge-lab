import { createServer as httpServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './chat/config.mjs';
import { createRooms } from './chat/rooms.mjs';
import { RequestError } from './chat/validation.mjs';

const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

async function body(req) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
    throw new RequestError(415, 'JSON_REQUIRED', '请求头需包含 Content-Type: application/json。');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 192 * 1024) {
      req.resume();
      throw new RequestError(413, 'BODY_TOO_LARGE', '整个 JSON 请求体最多 192 KiB。');
    }
    chunks.push(chunk);
  }
  let data;
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw new RequestError(400, 'INVALID_JSON', '请检查 JSON 格式与 UTF-8 编码。');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new RequestError(400, 'INVALID_JSON', '请求体应为一个 JSON 对象。');
  }
  return data;
}

function cors(req, res, origins) {
  const origin = req.headers.origin;
  if (!origin) return;
  if (!origins.has(origin) && !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(origin)) {
    throw new RequestError(403, 'ORIGIN_DENIED', '请从本机开发服务器或讲师允许的 HTTPS 来源打开页面。');
  }
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '600');
}

async function serveFile(root, pathname, res) {
  const file = pathname.endsWith('/') ? pathname + 'index.html' : pathname;
  const mime = types[extname(file)];
  if (mime && /^\/[a-zA-Z0-9_/.-]+$/.test(file) && !file.includes('/.')) {
    try {
      const dir = await realpath(root);
      const path = await realpath(join(dir, file));
      if (path.startsWith(dir + sep)) {
        const data = await readFile(path);
        res.writeHead(200, { 'Content-Type': mime });
        res.end(data);
        return;
      }
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR', 'EISDIR'].includes(error.code)) throw error;
    }
  }
  throw new RequestError(404, 'NOT_FOUND', '找不到该页面或接口，请核对路径。');
}

const publicRoot = fileURLToPath(new URL('./public', import.meta.url));

export function createServer({ agent = null, publicDir = publicRoot, env = process.env } = {}) {
  const { rooms, origins, adminToken } = config(env, agent?.mode);
  const chat = createRooms(rooms, agent);
  return httpServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
    try {
      const { method } = req;
      if (!URL.canParse(req.url, 'http://localhost')) throw new RequestError(400, 'INVALID_URL', '请检查请求路径。');
      const { pathname, searchParams } = new URL(req.url, 'http://localhost');
      const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
      if (pathname === '/admin/rooms') {
        const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
        if (!local || req.headers.origin || token !== adminToken || method !== 'POST') {
          throw new RequestError(403, 'ADMIN_DENIED', '请在服务器本机运行管理命令并检查管理令牌。');
        }
        return json(res, 200, chat.manage(await body(req)));
      }
      cors(req, res, origins);
      if (method === 'OPTIONS') return res.writeHead(204).end();
      if (method === 'GET' && pathname === '/healthz') {
        return json(res, 200, { ok: true, mode: agent?.mode ?? 'off' });
      }
      if (method === 'POST' && pathname === '/api/join') return json(res, 200, chat.join(await body(req)));
      if (pathname === '/api/messages') {
        if (method === 'GET') return json(res, 200, chat.read(token, searchParams.get('after') ?? '0'));
        if (method === 'POST') {
          const result = chat.send(token, await body(req));
          return json(res, result.duplicate ? 200 : 201, result);
        }
      }
      if (method === 'GET') return await serveFile(publicDir, pathname, res);
      throw new RequestError(404, 'NOT_FOUND', '找不到该操作，请核对路径和 HTTP 方法。');
    } catch (error) {
      if (error instanceof RequestError) {
        if (error.code === 'RATE_LIMITED') res.setHeader('Retry-After', '1');
        if (error.status === 413) res.setHeader('Connection', 'close');
        return json(res, error.status, { error: { code: error.code, message: error.message } });
      }
      console.error('处理请求失败', error.name);
      json(res, 500, { error: { code: 'SERVER_ERROR', message: '服务暂时无法处理请求，请联系讲师。' } });
    }
  });
}
