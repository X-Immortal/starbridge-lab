import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

// TODO 用自己实际需要的文件和启动命令填写清单。每项写成一个字符串。
const files = [];
const commands = [];

function stop(message) {
  console.error(message);
  process.exit(1);
}

const folder = process.argv[2];
if (!folder || !lstatSync(folder, { throwIfNoEntry: false })?.isDirectory()) {
  stop('请指定全新解压的文件夹，例如 node exercises/05/check.mjs ../candidate');
}
if (resolve(folder) === process.cwd() || existsSync(join(folder, '.git'))) {
  stop('请检查解压出来的副本。当前工作目录或 Git 仓库不能代替发给同伴的包。');
}
function filled(list) {
  return Array.isArray(list) && list.length && list.every(item => typeof item === 'string' && item.trim());
}
if (!filled(files) || !filled(commands)) {
  stop('请先在 check.mjs 的 files 和 commands 里各填至少一项。');
}

// 逐级核对文件名的大小写，只查看清单涉及的目录，不跟随符号链接。
function hasFile(path) {
  let dir = folder;
  const parts = path.split('/');
  for (const [index, part] of parts.entries()) {
    const item = readdirSync(dir, { withFileTypes: true }).find(entry => entry.name === part);
    if (index === parts.length - 1) return item?.isFile();
    if (!item?.isDirectory()) return false;
    dir = join(dir, part);
  }
}
if (!hasFile('README.md')) stop('根目录缺少 README.md。先看是否多解压了一层目录。');
const readme = readFileSync(join(folder, 'README.md'), 'utf8');
const lines = readme.split(/[\r\n`]/).map(line => line.trim());

for (const path of files) {
  if (hasFile(path)) continue;
  console.error('缺少文件', path);
  process.exitCode = 1;
}
for (const command of commands) {
  if (lines.includes(command)) continue;
  console.error('README 未列出完整命令', command);
  process.exitCode = 1;
}
if (!process.exitCode) console.log('清单中的文件和命令已找到。请同伴读过脚本后实际启动并联机。');
