# 把能运行的作品留在 Git 里

上课时只改 `my-chat`。旁边的 `student` 是教材。用新终端进入作品目录，保留正在跑网页的那个终端。每次只执行一组，报错先停。差异或日志占满窗口时按 `q` 返回。

## 第一课，保存两页真的能互发的版本

**看位置。** 用 `git rev-parse --show-toplevel` 查看 Git 眼里的项目根目录。

- 正好是自己的 `my-chat`，说明已经有仓库。克隆起步的同学直接继续，`git remote -v` 里应有 `course`。
- 显示 `not a git repository` 且刚从 `start` 复制到新目录，才在这里运行 `git init -b main`。再查一次根目录。
- 指到了上级目录、别人的项目或 `student`，先停。把**自己的源码**复制到用户目录下另一个干净的位置，避开已存在的仓库。重新核对，保留原目录。不要在父目录里暂存，也不要删除任何 `.git`。
- 原来有提交但突然查不到，先用文件管理器显示隐藏项，找回含 `.git` 的原目录。若只有已交付的源码 ZIP，解压到新目录重新建仓并注明起点。旧提交号要从原仓库、备份或自己的远端找回。

**看署名。** 运行 `git config user.name` 和 `git config user.email`。没有输出，或不希望在提交中留下个人资料，可以按课堂代号改以下示例。`--local` 只影响当前仓库。提交历史会保留当时的作者信息。

~~~sh
git config --local user.name "Blue-07"
git config --local user.email "blue-07@example.invalid"
~~~

**看文件。** 先把 README 改成自己的启动说明，确认两页互发成功。下面第二条若列出了文件，先核对它们是谁暂存的。

~~~sh
git status --short
git diff --cached --name-only
~~~

确认没有别的暂存内容。下面按首课起点的文件名举例，每个都应存在。已有项目只列出自己打算保存的文件。缺文件就先补齐或改路径。

~~~sh
git add -- .gitignore README.md start.mjs public/index.html
~~~

看目录和逐行差异。克隆起步时，未修改的文件不会出现。看到真实入场码、密钥、个人资料、无关文件或依赖目录就先处理。

~~~sh
git diff --cached --stat
git diff --cached
~~~

确认暂存的是这次想留下的内容，再单独提交。

~~~sh
git commit -m "让同一浏览器的两个页面互发文字"
~~~

核对最新提交确实是你写的。第一行前面的短编号是下节课的起点。若提示 `nothing to commit`，先确认编辑器已保存、文件路径正确，别用空提交凑数。

~~~sh
git log -1 --oneline
git status --short
~~~

没有 Git 时保留作品目录，另存一份只含所需源码的 `my-chat-01.zip`，记下启动方法和验证结果。下次有 Git 时先在原作补做这一节，再开始新功能。

## 第二课，看懂文件状态再恢复

`git status --short` 左列表示准备提交的内容，右列表示工作目录里还没暂存的改动。空格也占一列。

| 左列 | 右列 | 含义 | 从哪里看内容 |
|---|---|---|---|
| `?` | `?` | 新文件，还没跟踪 | 用编辑器打开。暂存后再看差异 |
| 空格 | `M` | 改过，没暂存 | `git diff` |
| `M` 或 `A` | 空格 | 修改或新增已经暂存 | `git diff --cached` |
| `M` | `M` | 暂存后又改了 | 两份差异都看。提交只会取左列 |

- 只想取消暂存且已有提交，用 `git restore --staged -- public/message.mjs`。换成自己核对过的路径，文件内容保留。第一次提交之前误加了新文件，先比对文件未再修改，再用 `git rm --cached -- 文件名` 只从暂存区移出。
- 只想撤销老师刚让你改坏的那一行，先看 `git diff -- public/message.mjs`。若还有别的改动，手动改回那一行。整份文件都能放弃且只在右列有 `M`，才用第二课的恢复命令。
- 误改已经提交，先查 `git show --stat HEAD`。在干净的个人练习仓库，确认上次只提交了这处错误，才用 `git revert --no-edit HEAD` 新建一个反向提交。混有别人的修改就一起核对并手动修复。

## 选做，按课领取练习

用 `git clone --origin course` 取过完整起点的同学，在作品根目录执行下列只读命令。`lesson-01` 是最初的空白网页。其后每一版只增加当课的 `exercises/课次`，可先看同伴说的那一版多了什么。

~~~sh
git tag --list "lesson-*"
git diff --name-status lesson-01 lesson-02
git show lesson-02:exercises/02/README.md
~~~

**只领当课的两个文件。** 先确认旁边没有同名 ZIP，再执行下例。解压到新的空目录，检查其中的 `exercises/02`，按需复制到作品同名位置。已经做过的练习不要覆盖。第三至第五课把命令中三处 `02` 换成对应课次。

~~~sh
git archive --format=zip --output=../practice-02.zip lesson-02 exercises/02
~~~

用学生包起步、从 GitHub 模板创建过新仓库、或看不到标签时，直接在 `student/exercises` 取同一份。只想试一道题，可以在作品旁边的副本里改 `check.mjs`。复制进作品时，新练习会显示为 `??`。想把它留在历史里，完成后按课次单独暂存、检查和提交。回到自己的作品再用两页验证。无需切换分支或替换网页。

## 每次下课前

第三课保存已互通的网页和断线验证，第四课保存自己的模拟角色和启动说明。重复“看状态、点名暂存、读差异、提交、记编号”。`git log -5 --oneline` 能找到这几次变化。第五课按[交换与交付](submit.md)打自己的版本标签，先在干净目录复验，再发给搭档。
