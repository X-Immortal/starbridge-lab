# 第五课选做实验　改一行，再看一条消息

先选一个问题。想知道“我没传这个字段，谁替我做决定”，做 AstrBot。想知道“断网重发会不会让机器人答两遍”，做 MaiBot。个人作业交一条预测、一次实测和一句解释。

## 先找到项目和版本

在 GitHub 搜索表里的完整仓库名，点进 Releases 找到版本，再核对短提交号。页面上默认分支的行号会变化，下表链接都固定到一次提交。阅读 README，找一个项目已经有、你也想要的功能，再打开许可证。

| 项目 | 先看这里 | 本次关注的能力 |
|---|---|---|
| [AstrBotDevs/AstrBot](https://github.com/AstrBotDevs/AstrBot/releases/tag/v4.30.5) v4.30.5，`153d3f1` | [中文 README](https://github.com/AstrBotDevs/AstrBot/blob/153d3f119fbb090e3967e372856e661e30c23bc0/README_zh.md#L41-L54) 和 [AGPL-3.0-or-later 声明](https://github.com/AstrBotDevs/AstrBot/blob/153d3f119fbb090e3967e372856e661e30c23bc0/pyproject.toml#L3-L7)、[许可证](https://github.com/AstrBotDevs/AstrBot/blob/153d3f119fbb090e3967e372856e661e30c23bc0/LICENSE) | 网页聊天如何决定模型是否逐段输出 |
| [Mai-with-u/MaiBot](https://github.com/Mai-with-u/MaiBot/releases/tag/v1.4.11) v1.4.11，`efa9bdf` | [README](https://github.com/Mai-with-u/MaiBot/blob/efa9bdfd15db291ffd4d1b861fa9b8bcd3f65b9c/README.md#L53-L66) 和 [主项目 GPL-3.0 许可证](https://github.com/Mai-with-u/MaiBot/blob/efa9bdfd15db291ffd4d1b861fa9b8bcd3f65b9c/LICENSE) | 同一条消息的两次投递如何共用一个编号 |

选一条文字“观星活动在哪儿？”往前找入口，往后找去向。只读下列几个位置就能开始讨论。

- AstrBot 的 [聊天服务](https://github.com/AstrBotDevs/AstrBot/blob/153d3f119fbb090e3967e372856e661e30c23bc0/astrbot/dashboard/services/chat_service.py#L1368-L1395) 读取请求，[开关解析器](https://github.com/AstrBotDevs/AstrBot/blob/153d3f119fbb090e3967e372856e661e30c23bc0/astrbot/core/platform/sources/webchat/request_flags.py#L3-L31) 决定 `enable_streaming` 的值，[内部智能体](https://github.com/AstrBotDevs/AstrBot/blob/153d3f119fbb090e3967e372856e661e30c23bc0/astrbot/core/pipeline/process_stage/method/agent_sub_stages/internal.py#L130-L148) 读取这个开关。如果页面明确传了布尔值，程序还会选默认值吗？
- MaiBot 的 [Telegram 插件](https://github.com/Mai-with-u/MaiBot/blob/efa9bdfd15db291ffd4d1b861fa9b8bcd3f65b9c/src/plugins/built_in/telegram_adapter/plugin.py#L316-L332) 交出消息编号，[入站管理器](https://github.com/Mai-with-u/MaiBot/blob/efa9bdfd15db291ffd4d1b861fa9b8bcd3f65b9c/src/platform_io/manager.py#L655-L685) 检查正在处理和已完成的投递，[去重器](https://github.com/Mai-with-u/MaiBot/blob/efa9bdfd15db291ffd4d1b861fa9b8bcd3f65b9c/src/platform_io/dedupe.py#L81-L116) 记录有效期。收到两句一样的话，怎样区分重发和新问题？

## 在本机复现

在一个新的练习目录里放入 [check.py](check.py)，在该目录打开终端。任选一组命令。用 [Python 3.12 或更高版本](https://www.python.org/downloads/)，无需安装第三方库。下载只取表中对应仓库的一份固定版本源码，校验后保存在当前目录。先用编辑器读这份文件，再运行下一条命令。

**Windows PowerShell**

```powershell
py --version
py -I check.py astrbot --fetch
py -I check.py astrbot
```

**macOS 终端**

```sh
python3 --version
python3 -I check.py astrbot --fetch
python3 -I check.py astrbot
```

如果选 MaiBot，把命令中的 `astrbot` 换为 `maibot`。Windows 已安装 Python 但找不到 `py` 的同学，可以先用 `python --version` 确认版本，再把 `py` 换成 `python`。命令里的 `-I` 是大写字母 i。

- **AstrBot** 打开 `request_flags.py`，找出默认配置。需求是“客户端没填时，模型默认一次给出完整回答。客户端明确要逐段输出时，保持原请求”。写下五种输入里你预计会改变的那几项。只改一个布尔值，再运行去掉 `--fetch` 的检查命令。
- **MaiBot** 打开 `dedupe.py`，查找 `MessageDeduplicator`。测试用虚拟时钟把同一编号先后送到第 0、1、60、61、300 秒。`True` 表示当前可当作新投递，`False` 表示已见过。把默认保留时长缩短到 60 秒，仍用带一位小数的秒数。先预测第 60、61 秒的区别，再运行去掉 `--fetch` 的检查命令。

看到“原版”和“修改版”各自打印“行为检查通过”后，比较两次输出。向同学指出一处改变和一处保持不变的结果。撤销刚改的那一行，复测应回到“原版”。

## 遇到问题时

- 已有同名文件时，下载命令会停下。把原有文件留在原处，另建空目录只复制 `check.py`。
- 下载失败但能打开 GitHub 时，从上方“开关解析器”或“去重器”进入文件，在页面选择 **Download raw file**，把对应的 `.py` 源文件放到练习目录，直接执行不带 `--fetch` 的命令。
- 检查程序只加载原文件或这次约定的一行改动，允许 Windows 和 macOS 不同的换行。内容不符时检查是否复制了整张网页、改了缩进或让编辑器自动格式化文件。保留校验，重新取得指定版本。
- 没有 Python 或网络时，两人轮流扮演程序与测试者。AstrBot 的规则是先看 `flags.enable_streaming`，再看顶层同名字段，只接受布尔值，两处都缺有效值才看默认值。试演“两个字段都没有”“内层真、外层假”“内层是字符串、外层真”。MaiBot 的规则是初次接受时记下到期秒，重复到达不会延期，恰好到期按新消息处理。将默认时长从 300 秒改成 60 秒，在纸上填写五个时间点的结果。提交时标注“纸面推演”。

只提交自己的改动说明、观察到的输出和固定版本链接。两份源码分别按上表的上游许可证管理，练习时保存在课程项目之外。
