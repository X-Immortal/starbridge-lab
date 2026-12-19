const places = new Map([
  ['观星', '理科楼天台'],
  ['观影', '学生活动中心'],
]);

function allow(name, args) {
  // TODO 只放行符合规则的查表请求。args 是 JSON 解码后的参数。
  return false;
}

const cases = [
  ['lookup_event', { event: '观星' }, true],
  ['lookup_event', { event: '观影' }, true],
  ['lookup_event', { event: '游泳' }, false],
  ['lookup_event', { activity: '观星' }, false],
  ['lookup_event', { event: '观星', extra: true }, false],
  ['lookup_event', { event: ['观星'] }, false],
  ['lookup_event', null, false],
  ['change_event', { event: '观星' }, false],
];

for (const [name, args, expected] of cases) {
  const actual = allow(name, args);
  console.log(name, JSON.stringify(args), `预期 ${expected}，实际 ${actual}`);
  if (actual !== expected) process.exitCode = 1;
  if (actual === true) console.log('模拟查表结果', places.get(args?.event));
  else console.log('已停止，未查表。');
}
if (process.exitCode) console.error('请逐项核对工具名、参数和活动范围。');
else console.log('本地判断通过。请再核对自己助手的工具记录。');
