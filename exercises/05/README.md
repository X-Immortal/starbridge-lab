# 同伴拿到的包里少了什么

在作品根目录打开 [check.mjs](check.mjs)，按自己的运行方式填写两行。`files` 用相对路径和正斜杠，`commands` 每条对应 README 中的独立一行或行内代码。双终端作品可以从这个例子改起。

~~~js
const files = ['start.mjs', 'public/index.html', 'lab/start.mjs', 'lab/agent/roles.json'];
const commands = ['node start.mjs', 'node lab/start.mjs'];
~~~

把候选 ZIP 全部解压到作品旁边的新目录 `candidate`。用 Node.js 24 在自己的作品根目录运行，最后一个参数指向副本中直接放着 README 的目录。

~~~sh
node exercises/05/check.mjs ../candidate
~~~

试着把路径里的一个小写字母改成大写，观察它能不能被查出。脚本只核对文件名和 README 文本。密钥要另查，启动和联机也要实测。

**回到原作**　对照 `git ls-files` 找出漏交的文件，检查隐私信息，修订并提交。重新导出，换空目录解压，修改命令最后的路径再验。请同伴审阅脚本、独立启动、核对角色并和你互发两条消息，记录实际结果。
