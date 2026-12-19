import { createServer } from './server.mjs';
import { buildAgent } from './assistant.mjs';

const agent = buildAgent();
const server = createServer({ agent, env: { ROOMS: 'blue:demo,green:demo' } });
const port = Number(process.argv[2] ?? 8787);
server.on('error', error => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error('接口端口 ' + port + ' 已占用。请停止自己的旧服务，或从包含 lab 的目录运行 node lab/start.mjs 0 自动选端口。网页和联调工具都用新的服务器地址。');
  process.exitCode = 1;
});
server.listen(port, '127.0.0.1', () => {
  const url = 'http://127.0.0.1:' + server.address().port;
  console.log('服务器地址  ' + url);
  console.log('健康检查  ' + url + '/healthz');
  console.log('机器人模式  ' + (agent?.mode ?? 'off'));
  console.log('另开一个终端运行你的网页。');
});
