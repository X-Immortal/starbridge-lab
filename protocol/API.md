# 星桥聊天接口 v1

适用于第 3 课的联网适配和第 4 课的机器人观察。界面、框架、目录和本地消息格式由你决定。把这份文件和自己的项目一起交给 Coding Agent 即可。

## 先把问题缩小到一个房间

1. 和同伴核对**服务器地址、房间名和入场码**。同一台电脑演练可以用 `http://127.0.0.1:8787`、`blue`、`demo`。另一个测试房是 `green`，入场码也是 `demo`。分处两台电脑时，本机地址各指向自己的电脑，请改用同一个讲师 HTTPS 地址。
2. 用网页开发服务器打开自己的项目，例如 `http://127.0.0.1:4173/`。支持任意端口的 `localhost`、`127.0.0.1`、`[::1]` 和讲师提前登记的 HTTPS 来源。直接双击 HTML 产生的 `file:` 来源会被拒绝。客户端和聊天服务可分属不同端口。
3. 在装有 Node.js 24 的电脑上打开本文件所在目录，运行下面的独立联调工具。它不读你的项目。先看到“回读通过”，再从另一个客户端发一句“我看见了”。终端收到这句话后按 Ctrl+C。

   ```sh
   node probe.mjs --watch
   ```

   若从 `protocol` 的上一级启动，改用 `node protocol/probe.mjs --watch`。默认会实际发送一条“能看见吗？”，重投一次并检查只出现一份。指定服务器、房间、身份和正文可用下列命令。加 `--broken` 会先向接口发送多余字段 `body` 并漏掉 `text`，预期出现 `400 INVALID_TEXT`，随后按正确格式重试。

   ```sh
   node probe.mjs http://127.0.0.1:8787 blue 联调员 "来自终端" --broken --watch
   ```

   跨网络时请先用讲师发来的地址代替示例域名。入场码通过当前终端的临时环境变量传入，不在截图、提示词或提交中保留。Windows PowerShell 可在新终端执行以下命令，结束后关闭终端。

   ```powershell
   $env:ROOM_CODE = Read-Host '本组入场码' -MaskInput
   node probe.mjs https://chat.example.edu blue 联调员 "收到请回复" --watch
   ```

   `-MaskInput` 需要 PowerShell 7。Windows 自带 5.1 可在停止共享屏幕后改用 `$env:ROOM_CODE = Read-Host '本组入场码'`。macOS 默认 zsh 可用以下命令。

   ```zsh
   read -s "ROOM_CODE?本组入场码 "
   export ROOM_CODE
   node probe.mjs https://chat.example.edu blue 联调员 "收到请回复" --watch
   ```

   **从班级服务切回本机**　按 Ctrl+C 停止联调，关闭临时终端，从文件夹新开终端。沿用原终端时先清除旧码，PowerShell 执行 `Remove-Item Env:ROOM_CODE -ErrorAction SilentlyContinue`，zsh 执行 `unset ROOM_CODE`。再跑本机命令。旧码会覆盖本机的 `demo`，导致 `403 BAD_CODE`。

## 一次最短的 HTTP 往返

在已经打开的本机项目页面的开发者工具控制台分段执行。以下代码只在本机演练房使用。浏览器发 JSON 时用 UTF-8 和 `Content-Type: application/json`。跨域时浏览器可能先自动发 `OPTIONS`，成功是 204。控制台中不要粘贴不理解的代码。

```js
const base = "http://127.0.0.1:8787";
const json = { "Content-Type": "application/json" };
const join = await fetch(base + "/api/join", {
  method: "POST", headers: json,
  body: JSON.stringify({ room: "blue", code: "demo", name: "小满" })
});
if (!join.ok) throw new Error((await join.json()).error.message);
const self = await join.json();
const auth = { Authorization: "Bearer " + self.token };
console.log(self.room, self.name, self.mode);
```

```js
const draft = { clientId: crypto.randomUUID(), text: "能看见吗？" };
const sent = await fetch(base + "/api/messages", {
  method: "POST", headers: { ...json, ...auth },
  body: JSON.stringify(draft)
});
const receipt = await sent.json();
if (!sent.ok) throw new Error(receipt.error.message);
console.log(receipt.message.id, receipt.duplicate);
```

```js
const read = await fetch(base + "/api/messages?after=0", { headers: auth });
const page = await read.json();
if (!read.ok) throw new Error(page.error.message);
console.log(page.cursor, page.gap, page.messages);
```

在本机可信来源或 HTTPS 页面中可使用 `crypto.randomUUID()`。上面是单次调用。轮询时让上一次请求完成后再等约 1 秒，使用刚刚成功处理的 `page.cursor`。服务在内存中保存数据，首次进入从 0 开始。

## 端点与返回值

所有路径相对服务器根目录。除健康检查和入场外，均在请求头附 `Authorization: Bearer <token>`，Bearer 后是一个空格。不要把凭证放在地址栏、日志、截图或仓库里。浏览器中用内存变量持有会话，离开时清除。

| 操作 | 请求 | 成功时 |
|---|---|---|
| 检查服务 | `GET /healthz` | 200，如 `{"ok":true,"mode":"mock"}`。只检查聊天进程能否响应 |
| 入场 | `POST /api/join` | 200，返回本次会话的 `token`、`userId`、`room`、`name`、`mode` |
| 发一条消息 | `POST /api/messages` | 201，`{"message":{…},"duplicate":false}`。原样重试为 200 和 `duplicate:true` |
| 读取增量 | `GET /api/messages?after=7` | 200，`{"messages":[],"cursor":7,"gap":false}` 表示截至第 7 条还没有更新 |

### 入场与身份

```json
{"room":"blue","code":"demo","name":"小满"}
```

- 房间名、码均为区分大小写的字符串。每个会话只能访问加入的房间。更换房间或昵称时重新入场，重置游标、消息列表、引用和待发状态。
- 昵称去掉首尾空白后为 1 到 16 个 Unicode 码点，不含控制和格式字符。保留机器人名“小星”和“阿舟”。同名用户可以同时在线，判断“我的消息”用 `message.userId === self.userId`。每次入场都产生新身份。房间码用于分组，不证明真实身份。
- 令牌自入场起有效 4 小时。刷新页面、会话失效、讲师重置房间或重启服务后重新入场。最多每房 256 个未到期的会话。关闭页面不会立刻释放会话。
- `mode` 取 `off`（未接机器人）、`mock`（本地模拟）、`live`（真实模型）。真实模式可能消耗老师的模型额度，只用获准的虚构课堂信息。

### 发消息

```json
{"clientId":"msg_0002","text":"@小满 我也去！","replyTo":1}
```

| 字段 | 约定 |
|---|---|
| `clientId` 必填 | 新消息生成一次，8 至 64 位，限英文字母、数字、下划线、短横线。它标记这一次发送意图，与服务端的消息编号分开 |
| `text` 必填 | 字符串，最多 500 个 Unicode 码点。只发图填空字符串。没有图片时至少有一个非空白字符 |
| `replyTo` 可选 | 本房间仍在历史内的正整数消息编号。原文从消息列表按 `id` 查，找不到时显示“原消息已过期”。不传本地 UUID |
| `image` 可选 | 原图最多 128 KiB（131072 字节），完整的 `data:image/png;base64,...` 或 `data:image/jpeg;base64,...`。服务检查编码、文件头和字节数。浏览器解码失败时显示占位文字。整个 JSON 请求体最多 192 KiB |

可选字段没有值时省略，保留 `null` 会引起校验错误。客户端提交的额外字段会被忽略，包括 `role`、`name`、`room`、`trace` 和 `createdAt`。普通 @ 在文字中传递，由各自界面决定高亮。把消息作为文本展示，例如使用 `textContent`。

断线时可能已经送达。保留原 `clientId`、同一会话和整个请求体，原样重试。同会话同编号只接收一次，不会重复触发机器人。改过内容需要新编号。重新入场后先拉取历史、让人检查，再决定是否重发。

### 收消息

下面是一个模拟的返回样本。第 2 条引用第 1 条。返回字段可能增加，请只读取自己需要的部分。

```json
{
  "messages": [
    {
      "id": 1, "clientId": "msg_0001", "role": "user",
      "userId": "2f8057cd-a754-4d23-a825-89cc313db113", "name": "小满",
      "text": "今晚观星吗？", "createdAt": "2026-12-19T10:00:00.000Z"
    },
    {
      "id": 2, "clientId": "msg_0002", "role": "user",
      "userId": "75b109ee-9a37-4593-9747-cae39f1c21ee", "name": "阿澈",
      "text": "@小满 我也去！", "createdAt": "2026-12-19T10:00:04.300Z",
      "replyTo": 1
    }
  ],
  "cursor": 2,
  "gap": false
}
```

每房间的 `id` 从 1 开始，逐条加一。不同房间可能有相同编号。`createdAt` 为 UTC 的 ISO 时间字符串。人类与机器人消息都包含 `id`、`clientId`、`userId`、`name`、`role`、`text`、`createdAt`，也可能有 `image`、`replyTo` 或工具记录 `trace`。

- `after` 为不带符号的十进制整数，首次请求用 0。一次返回历史中所有编号大于它的消息，按编号从小到大排列，包含自己发出的消息。处理成功后再推进游标。不要用发送回执的 `message.id` 推进读游标，这会漏掉别人夹在中间的消息。
- 每房只保留最近 100 条，含机器人回复。更早的消息不再提供。`gap:true` 表示你想读的部分历史已被移除。提示历史不完整，按返回顺序补上可见部分，再更新游标。关闭房间保留历史，重置或重启清空。
- 把发送回执和轮询结果都用于显示时，同一次入场按 `id` 去重并按编号排序。也可以只显示轮询结果。不要根据昵称或内容去重。
- 网络临时中断时保留游标，等 2 秒再试。避免多个轮询重叠。401 或 403 应停止轮询并提示重入。切换会话时取消旧请求或忽略迟到结果。

### 机器人事件

向已启用机器人的房间发送 `@小星 观星在哪儿？`。只有人类新消息以 `@小星` 或 `@阿舟` 开头、后面跟空白或结尾时才触发。先确认人类消息，随后从轮询中接收 `role:"bot"`、`replyTo` 指向提问编号的独立回复。机器人回复不触发下一次调用。

回复的 `trace` 为 `[{"step":"工具请求","detail":"lookup_event(...)"}]` 这样的有序记录，可逐步展示。真实模式的模型可能作不同决定。程序只把触发问题、对应角色与同一会话对该机器人的近期对话及必要的工具信息发给模型。原图、引用原文、旁人的聊天不随请求转发。房内其他人能读到提问、工具记录和回答。

## 常见故障与下一步

示例错误体为 `{"error":{"code":"INVALID_TEXT","message":"请填写 text 字符串，最多 500 个字符。单独发图片时填空字符串。"}}`。先读状态码，再看 `error.code`。浏览器的 `fetch` 收到 HTTP 错误也会完成，记得检查 `response.ok`。若代理返回 HTML 或完全无响应，先用浏览器打开同一地址的 `/healthz`。

| 状态 | 错误码 | 先做哪一步 |
|---|---|---|
| 400 | `INVALID_NAME`、`INVALID_CLIENT_ID`、`INVALID_TEXT`、`INVALID_IMAGE`、`INVALID_REPLY` | 对照字段表检查拼写、类型、长度和是否误传空值 |
| 400 / 415 | `INVALID_JSON`、`JSON_REQUIRED` | 请求体用 `JSON.stringify`，请求头声明 JSON |
| 400 | `INVALID_CURSOR` | 检查游标是否属于当前房间，清空旧视图后从 0 拉取 |
| 401 | `SESSION_EXPIRED` | 检查 Bearer 和空格。停止旧轮询，重新入场 |
| 403 | `BAD_CODE`、`ROOM_CLOSED` | 前者核对地址、房间和入场码，后者联系讲师开房 |
| 403 | `ORIGIN_DENIED` | 网页来源未获允许。浏览器可能只报 CORS 错误。改用本机开发端口或联系讲师 |
| 404 | `NOT_FOUND` | 核对 HTTP 方法和路径，有且仅有一个 `/api` 前缀 |
| 409 | `REPLY_EXPIRED` | 取消已失效的引用，经本人确认后再发 |
| 409 | `CLIENT_ID_CONFLICT`、`MESSAGE_EXPIRED` | 前者为编号冲突，后者为已投递但已移出历史。先核对原消息，停止自动重发 |
| 413 | `BODY_TOO_LARGE` | 缩小图片或删除附带的大字段 |
| 429 | `RATE_LIMITED` | 等一秒再试。每会话每秒最多 6 次发送、10 次读取。全班每秒最多 80 次入场 |
| 429 | `SESSION_FULL`、`ROOM_FULL` | 每会话最多发送 2048 条新消息。前者重新入场，后者联系老师 |
| 500 | `SERVER_ERROR` | 保留脱敏的时间、路径、状态码，请讲师检查服务 |

## 给 Coding Agent 的任务

> 先只读我的项目和这份 API.md。找出点击发送、收到消息和更新界面的实际位置，列出本地字段与接口字段的对应关系。保留原界面和交互，先让我确认改动范围。用终端工具证明能入场，再做文本双向收发。只改必要的通信边界，不改服务器。提供验证步骤，至少检查同名不同人、断线后补收和同一个 clientId 重试。不要打印令牌，不要向模型发送入场码。最后指出新增依赖和仍未验证的行为。
