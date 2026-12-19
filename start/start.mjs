import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extname, join, sep } from 'node:path';

const root = await realpath(fileURLToPath(new URL('./public', import.meta.url)));
const types = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    const name = decodeURIComponent(pathname.endsWith('/') ? pathname + 'index.html' : pathname);
    const path = await realpath(join(root, name));
    const type = types[extname(path)];
    if (!path.startsWith(root + sep) || !type) throw new Error();
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('File not found in public/');
  }
});
const port = Number(process.argv[2] ?? 4173);
server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error('网页端口 ' + port + ' 已占用。请停止自己的旧服务，或运行 node start.mjs 0 自动选端口，复制终端显示的地址。');
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  console.log('本机网页  http://127.0.0.1:' + server.address().port + '/');
});
