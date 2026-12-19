function mention(text, name) {
  // TODO 这行能找到昵称，却可能提醒错人。只修改这个函数。
  return text.includes('@' + name);
}

const cases = [
  ['@小满 看过来', '小满', true],
  ['@小满月 看过来', '小满', false],
  ['问问@小满 怎么走', '小满', false],
  ['收到　@小满　明天见', '小满', true],
  ['喊一下 @小满月', '小满月', true],
  ['小满 在吗', '小满', false],
];

for (const [text, name, expected] of cases) {
  const actual = mention(text, name);
  console.log(`“${text}” 对 ${name}　预期 ${expected}，实际 ${actual}`);
  if (actual !== expected) process.exitCode = 1;
}
if (process.exitCode) console.error('还有误判。看一看 @ 前面和昵称后面各是什么。');
else console.log('提及样例通过。请在自己的两个标签页里重放。');
