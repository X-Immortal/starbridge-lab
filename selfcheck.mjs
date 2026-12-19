import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { cp, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

async function copyStarter() {
  const target = new URL('../my-chat/', import.meta.url);
  try {
    await mkdir(target);
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    throw new Error('旁边已有 my-chat，原文件保留。请确认是否为自己的作品，进入原目录继续。');
  }
  await cp(new URL('start/', import.meta.url), target, { recursive: true, force: false });
  console.log('作品起点已复制到', fileURLToPath(target));
  console.log('进入 my-chat，运行 node start.mjs。');
}

async function check() {
  const major = Number(process.versions.node.split('.')[0]);
  if (![24, 26].includes(major)) {
    throw new Error('建议安装 Node.js 24 LTS 或 26 LTS，当前为 ' + process.version);
  }
  console.log('Node.js', process.version);
  const git = spawnSync('git', ['--version'], { encoding: 'utf8', timeout: 5000 });
  console.log(git.status === 0 ? git.stdout.trim() : '未找到 Git，先做第 1 课，课前按自检页补装或与同伴共用。');
  for (const name of ['start/public/index.html', 'start/start.mjs', 'lab/server.mjs', 'protocol/API.md']) {
    try {
      await readFile(new URL(name, import.meta.url));
    } catch {
      throw new Error('缺少 ' + name + '，请完整解压学生包，再从顶层运行。');
    }
  }
  if (process.argv[2] === '--start') return copyStarter();
  const [web = 4173, api = 8787] = process.argv.slice(2).map(Number);
  if (web === api || [web, api].some(n => !Number.isInteger(n) || n < 1024 || n > 65535)) {
    throw new Error('请传入两个不同的端口号（1024 到 65535），例如 node selfcheck.mjs 4174 8788。');
  }
  for (const port of [web, api]) {
    const server = createServer((req, res) => res.end('ready'));
    try {
      server.listen(port, '127.0.0.1');
      await once(server, 'listening');
      const response = await fetch('http://127.0.0.1:' + port, { signal: AbortSignal.timeout(3000) });
      if ((await response.text()) !== 'ready') throw new Error('回环请求被拦截。');
      console.log('本机端口', port, '可用');
    } catch (error) {
      throw new Error(port + ' 检查失败。' + (error.code === 'EADDRINUSE'
        ? '端口已占用。先停掉自己的旧练习进程，或换两个端口检查，例如 node selfcheck.mjs ' +
          (web === 4174 || api === 8788 ? '4175 8789' : '4174 8788') + '。' : error.message));
    } finally {
      server.close();
      server.closeAllConnections();
    }
  }
  console.log('材料和本机网页环境可用。首次按课前自检克隆 my-chat，或运行 node selfcheck.mjs --start 离线创建。');
  console.log('在 my-chat 中启动网页：node start.mjs ' + web);
  console.log('第 3 课在 student 中启动接口：node lab/start.mjs ' + api);
}

check().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
