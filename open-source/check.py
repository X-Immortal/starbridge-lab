"""独立检查两个固定版本的消息处理组件，下载和执行分开。"""

import argparse
import hashlib
import runpy
import sys
from pathlib import Path
from unittest.mock import patch
from urllib.request import urlopen

SOURCES = {
    "astrbot": (
        "AstrBotDevs/AstrBot/153d3f119fbb090e3967e372856e661e30c23bc0/"
        "astrbot/core/platform/sources/webchat/request_flags.py",
        "3bce7c7ec1187138da28f3608d5f3f4874dbdbc98e05188e8c9012d4d3f30e91",
        "c0fd73886b2cc77931b3a62d211fec6a015df84feffc8e889f90e9e686e7856d",
    ),
    "maibot": (
        "Mai-with-u/MaiBot/efa9bdfd15db291ffd4d1b861fa9b8bcd3f65b9c/"
        "src/platform_io/dedupe.py",
        "14119b6b101b7535be799c99060f041b8a0a2a91dc79246844d21ee9addc7211",
        "8cf4dfd0bd0f9521ec9e0e66b9fc0c5f909be597f9112c8f025398472c0ea88a",
    ),
}


def check_flags(module: dict, edited: bool) -> None:
    resolve = module["resolve_webchat_request_flags"]
    key = "enable_streaming"
    cases = [
        ("缺省", {}, not edited),
        ("顶层关", {key: False}, False),
        ("嵌套开，顶层关", {"flags": {key: True}, key: False}, True),
        ("嵌套关，顶层开", {"flags": {key: False}, key: True}, False),
        ("嵌套为字符串，顶层开", {"flags": {key: "false"}, key: True}, True),
    ]
    for label, data, expected in cases:
        result = resolve(data)[key]
        print(f"{label}    {result}")
        if result is not expected:
            raise SystemExit(f"{label}的结果与预期 {expected} 不符")


def check_dedupe(module: dict, edited: bool) -> None:
    memory = module["MessageDeduplicator"]()
    times = [0, 1, 60, 61, 300]
    key = "radio:message-17"
    observed = []
    # 只替换时钟，过期判断和记录更新均由原模块执行。
    with patch.object(module["time"], "monotonic") as clock:
        for seconds in times:
            clock.return_value = seconds
            result = memory.mark_seen(key)
            print(f"第 {seconds:3d} 秒    {result}")
            observed.append(result)
    if observed != [True, False, edited, False, True]:
        raise SystemExit("同一个编号在有效期内和过期后的结果不符合预期")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", choices=SOURCES)
    parser.add_argument("--fetch", action="store_true", help="只下载并校验源码，不执行")
    args = parser.parse_args()
    if sys.version_info < (3, 12):
        raise SystemExit("请选择 Python 3.12 或更新版本")
    resource, original, changed = SOURCES[args.project]
    path = Path(resource).name
    file = Path(path)
    if args.fetch:
        if file.exists():
            raise SystemExit(f"已存在 {path}，保留原文件。去掉 --fetch 可以检查它。")
        url = "https://raw.githubusercontent.com/" + resource
        try:
            with urlopen(url, timeout=20) as response:
                data = response.read(65536)
        except OSError as error:
            raise SystemExit(f"下载失败。请按任务说明从固定版本取得 {path}。{error}") from error
        if hashlib.sha256(data).hexdigest() != original:
            raise SystemExit("下载内容与固定版本不符，未保存。请核对网络和来源。")
        with file.open("xb") as output:
            output.write(data)
        print(f"已核对并保存 {path}。请先阅读，再去掉 --fetch 运行。")
        return

    if not file.is_file():
        raise SystemExit(f"当前目录缺少 {path}。请先用 --fetch 下载，或复制固定版本的同名文件。")
    source = file.read_text(encoding="utf-8-sig").encode()
    digest = hashlib.sha256(source).hexdigest()
    if digest not in {original, changed}:
        raise SystemExit("本次练习只加载指定版本和约定的一行改动。请检查是否多改了其他字符。")
    edited = digest == changed
    print(path, "修改版" if edited else "原版")
    module = runpy.run_path(str(file))
    if args.project == "astrbot":
        check_flags(module, edited)
    else:
        check_dedupe(module, edited)
    print("行为检查通过")


if __name__ == "__main__":
    main()
