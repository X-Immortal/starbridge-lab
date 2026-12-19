function nextAfter(after, event) {
  // TODO 哪一种事件能证明前面的消息都处理过了？
  if (event.kind === 'receipt') return event.message.id;
  return after;
}

let after = 7;
function step(label, event, expected) {
  after = nextAfter(after, event);
  console.log(`${label} → 下次 after=${after}，预期 ${expected}`);
  if (after !== expected) process.exitCode = 1;
}

// 模拟服务器最近 100 条记录。这里只保留消息编号。
function read(latest) {
  const first = Math.max(1, latest - 99);
  const messages = [];
  for (let id = first; id <= latest; id++) {
    if (id > after) messages.push({ id });
  }
  const gap = after < first - 1;
  if (gap) console.log(`历史不完整，只能从 #${first} 开始补收。`);
  const ids = messages.map(m => m.id);
  console.log(`GET after=${after} 读到`, ids.length > 5 ? `${ids[0]}…${ids.at(-1)}` : ids);
  step('处理完读取结果', { kind: 'read', messages, cursor: latest, gap }, latest);
}

step('我发的消息拿到 #9', { kind: 'receipt', message: { id: 9 } }, 7);
step('读取时断网', { kind: 'offline' }, 7);
read(9);
read(11);
step('迟到的 #10 回执', { kind: 'receipt', message: { id: 10 } }, 11);
read(112);

if (process.exitCode) console.error('读游标有误。先找同伴的 #8 去了哪里。');
else console.log('离线演算通过。请在自己的聊天室做一次真实补收。');
