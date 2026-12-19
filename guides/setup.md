# 课前自检

预留 15 分钟。需要一台能编辑文件、能用浏览器的电脑。自检时先关掉以前启动的练习进程。默认用 Windows 11 的 PowerShell 或 macOS 的“终端”。下面的 `$HOME` 表示当前用户目录。

## 先确认能用哪些工具

| 工具 | Windows 主路径 | macOS 对照 | 正常现象 |
|---|---|---|---|
| 浏览器 | 当前稳定版 Edge 或 Chrome | 当前稳定版 Chrome 或 Safari | 能打开两个普通标签页和一个隐私窗口 |
| Node.js | 从 [Node.js 下载页](https://nodejs.org/zh-cn/download)选 24 LTS，按处理器选 x64 或 ARM64 的 .msi。安装后重开终端 | 选 24 LTS 的 macOS 安装包。已有 26 LTS 可以沿用 | `node -v` 显示 v24.x 或 v26.x |
| Git | [Git for Windows](https://git-scm.com/install/windows)，保留可在命令行中使用的选项 | 先试 `git --version`。缺少时按[官方说明](https://git-scm.com/install/mac)装命令行工具 | `git --version` 显示 git version 2.x，建议 2.30 以上 |
| 编辑器与 AI | 用已有的编辑器和学校允许的 Coding Agent。能切到只读问答、授权读写当前文件夹就够用 | 同左，安装时分清 Apple 芯片和 Intel | 打开作品文件夹，询问“只列出这里的文件，不修改”，核对结果 |

同一份网页在浏览器执行 JavaScript，`node` 在终端运行静态服务和练习接口。两者都用 JavaScript，能接触的资源不同。课程主线不需要 `npm install`、Python、GitHub 账号或付费密钥。请在开课前装好可用工具。系统提示需要管理员权限时，先转到下方的结对方案。

## 一本手册，一份作品

在用户目录里新建 `class` 文件夹。在这个文件夹打开终端。Windows 可以在资源管理器地址栏输入 `powershell` 后回车，macOS 用终端执行 `cd "$HOME/class"`。最后这两个目录要并排放。

~~~text
class/
  student/    手册、实验服务、联调工具。保留原样。
  my-chat/    你的网页、README 和 Git 历史。下节课还用它。
~~~

### 1　领手册

**有 Git 且能连 GitHub**，从 [学生仓库](https://github.com/X-Immortal/starbridge-lab)克隆。`student` 已存在就跳过。

~~~sh
git clone https://github.com/X-Immortal/starbridge-lab.git student
~~~

**拿到老师的 ZIP**，在 Windows 选择“全部解压缩”到 `class\student`，macOS 双击解压再改名为 `student`。应能直接看到 `student/selfcheck.mjs` 和 `student/index.html`。若用 GitHub 的 Download ZIP，先将解压出的 `starbridge-lab-main` 改名为 `student`。只选一种方式。

### 2　查环境

双击 `student/index.html`，以后断网也能读手册。进入 `student` 后执行检查。Windows 用 `Set-Location "$HOME\class\student"`，macOS 用 `cd "$HOME/class/student"`。

~~~sh
node -v
git --version
node selfcheck.mjs
~~~

### 3　领作品起点，只做一次

**已有 `my-chat` 就从原目录重启。** 新同学先在 `student` 里选一条路线。两种起点的网页和启动文件相同。

有 Git 且 GitHub 可用，克隆[空白作品](https://github.com/X-Immortal/starbridge-starter)。这里把课程仓库命名为 `course`，以后 `origin` 留给你自己的仓库。下载公开材料不需要账号。

~~~sh
git clone --origin course https://github.com/X-Immortal/starbridge-starter.git ../my-chat
~~~

断网、没安装 Git 或无法访问 GitHub，运行下面的离线命令。它只在旁边新建 `my-chat`。如果提示已存在，请先确认那是不是你的作品。

~~~sh
node selfcheck.mjs --start
~~~

### 4　启动自己的网页

看到新目录里有 `README.md`、`public` 和 `start.mjs` 后进入它。Windows 用 `Set-Location ..\my-chat`，macOS 用 `cd ../my-chat`。

~~~sh
node start.mjs
~~~

自检会读材料、临时监听本机 4173 和 8787 后释放。终端应停在 `本机网页  http://127.0.0.1:4173/`。保持它开着，浏览器打开[本机网页](http://127.0.0.1:4173/)，看见“我的聊天室”。此时按钮没有收发逻辑，这就是第一节的任务。关闭服务用 Ctrl+C。以后从 `my-chat` 重启即可。打开[第一课](../lessons/01.md)，在课尾按[Git 速查](git.md)保存自己的版本。

如果自检时换了端口，后面各课都用你选的那一对。前一个给网页，后一个给接口。请从终端复制实际地址，两个页面要一起换。

若连续遇到占用，网页用 `node start.mjs 0`，接口用 `node lab/start.mjs 0`。系统会分别挑空闲端口，重启时可能改变。网页打开“本机网页”一行，客户端的服务器设置和联调工具使用“服务器地址”一行，末尾不带 `/healthz`。

## 哪一步卡住了

| 现象 | 先检查 | 可继续做的事 |
|---|---|---|
| “无法识别 node”或 command not found | 关闭终端重新开。Windows 查 `Get-Command node`，macOS 查 `command -v node` | 没有安装权限就用同伴共享窗口，自己写输入和预期，再负责验收 |
| 找不到 start.mjs 或 selfcheck.mjs | Windows 看 `Get-Location` 和 `Get-ChildItem`，macOS 看 `pwd` 和 `ls` | 确认已完整解压。前者在 `my-chat`，后者在 `student` |
| 端口已占用 | 找到自己上次开的终端按 Ctrl+C。不要停止不认识的程序 | 用 `node selfcheck.mjs 4174 8788` 检查备用端口。网页改 `node start.mjs 4174`，所有标签页一起换成 4174。服务改 `node lab/start.mjs 8788`，客户端和联调命令也要一起换 |
| 网页全白或模块加载失败 | 地址应以 http 开头，不能是 file 或压缩包预览 | 从终端复制完整地址。开发者工具 Console 里先读第一条红字 |
| 点了 AI 只有文字回答 | 检查是否只开了问答、打开了单个文件或选错目录 | 用编辑器打开 `my-chat` 整个目录，确认它只在这个目录操作。无账号则手工输入一小段，双页实测 |
| Git 未安装 | 第一节先保留作品文件夹，第二节与有 Git 的同伴结对 | 在他的独立练习目录共同检查差异，记录自己负责的验收 |
| 没有模型密钥 | 无需申请 | 第四节用本地模拟，或直接双击 [manual.html](../manual.html) |

**进群报到**　只发“系统 / Node 版本 / Git 是否可用 / 页面能否打开 / 想结对的角色”。有报错时摘出第一行，遮住用户名和路径中的个人信息。
