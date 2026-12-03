#!/usr/bin/env python3
"""案例集(cases/)上线前检查 —— 只用 Python 标准库,不过就不合并。

为什么有它:案例页是"可信度"页面,错一个数字、漏一个待确认、混进一句营销腔,
比没有案例页更伤。所以把 cases/README.md 里写的规矩变成机器能判的五条:

1. 不残留 [[待确认 …]]:草稿里没定的信息用它标出,定下来之前页面不能上线。
   扫 cases/ 下全部页面,以及首页、llms.txt、sitemap.xml。
2. 不出现夸张表述:行业领先、颠覆、首创……(词表见 BANNED)。
3. 每个案例详情页六个区块齐全:一句话摘要(#summary)、背景与问题(#background)、
   我做了什么(#approach)、结果与证据(#results)、可验证性(#verify)、
   与服务的关系(#service);另有证据等级标签和指标卡。
4. 一句话摘要不超过 40 字(不算空格;自动计数的天数按 3 位数算)。
5. 指标卡:3–5 个数字,每个都带口径(.src);数字必须出现在 cases/README.md
   「指标卡数字」表里同一个案例的行中 —— 改数字先改那张表,两处对不上就拦下。

用法:
    python3 scripts/check_cases.py                  # 严格模式:有 [[待确认]] 就失败
    python3 scripts/check_cases.py --allow-pending  # 草稿模式:待确认只报数,不算失败
退出码:0 通过;1 有问题;2 前提缺失(找不到 cases/ 或 README 表)—— 缺前提不放行。
"""
from __future__ import annotations

import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CASES = ROOT / "cases"
README = CASES / "README.md"
DETAIL_SLUGS = ("ontology-data-agent", "allyos", "ai-native-delivery")
SECTIONS = ("summary", "background", "approach", "results", "verify", "service")
EVIDENCE = ("可公开验证", "客户保密，可口头介绍", "自述，可提供 reference")
BANNED = ("行业领先", "业界领先", "遥遥领先", "颠覆", "首创", "最强", "顶级", "革命性",
          "极致", "赋能", "无与伦比", "全网最", "史上", "领跑")
PENDING = "[[待确认"
EXTRA_PENDING_SCAN = ("index.html", "llms.txt", "sitemap.xml")


def text_of(fragment: str) -> str:
    fragment = re.sub(r'<span data-days>\s*\d+\s*</span>', "138", fragment)
    return html.unescape(re.sub(r"<[^>]+>", "", fragment)).strip()


def facts_from_readme() -> dict[str, set[str]]:
    """读 README 里「指标卡数字」表:| slug | 数字 | 口径 |。"""
    if not README.exists():
        raise FileNotFoundError(README)
    body = README.read_text(encoding="utf-8")
    m = re.search(r"<!-- facts:start -->(.*?)<!-- facts:end -->", body, flags=re.S)
    if not m:
        raise ValueError("cases/README.md 缺少 <!-- facts:start --> … <!-- facts:end --> 表")
    facts: dict[str, set[str]] = {}
    for line in m.group(1).splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 3 or cells[0] in ("案例", "") or set(cells[0]) <= set("-: "):
            continue
        facts.setdefault(cells[0], set()).add(cells[1].strip("` "))
    if not facts:
        raise ValueError("cases/README.md 的指标卡数字表是空的")
    return facts


def check_detail(slug: str, facts: dict[str, set[str]]) -> list[str]:
    path = CASES / slug / "index.html"
    if not path.exists():
        return [f"{path.relative_to(ROOT)}: 页面不存在"]
    s = path.read_text(encoding="utf-8")
    rel = path.relative_to(ROOT)
    errs = []
    for sid in SECTIONS:
        if f'id="{sid}"' not in s:
            errs.append(f"{rel}: 缺少区块 #{sid}")
    m = re.search(r'id="summary".*?<p class="answer-label">.*?</p>\s*<p>(.*?)</p>', s, flags=re.S)
    if not m:
        errs.append(f"{rel}: 找不到一句话摘要正文")
    else:
        n = len(re.sub(r"\s", "", text_of(m.group(1))))
        if n > 40:
            errs.append(f"{rel}: 一句话摘要 {n} 字,超过 40 字")
    ev = re.search(r'class="evidence"[^>]*>.*?证据等级：(.*?)</a>', s, flags=re.S)
    if not ev or text_of(ev.group(1)) not in EVIDENCE:
        errs.append(f"{rel}: 证据等级标签缺失或不是三档之一 {EVIDENCE}")
    dl = re.search(r'<dl class="metrics"[^>]*>(.*?)</dl>', s, flags=re.S)
    if not dl:
        errs.append(f"{rel}: 缺少指标卡 <dl class=\"metrics\">")
        return errs
    items = re.findall(r"<div><dt>(.*?)</dt><dd>(.*?)</dd></div>", dl.group(1), flags=re.S)
    if not 3 <= len(items) <= 5:
        errs.append(f"{rel}: 指标卡应为 3–5 个数字,现在 {len(items)} 个")
    known = facts.get(slug, set())
    for dt, dd in items:
        num = text_of(dt)
        if 'class="src"' not in dd:
            errs.append(f"{rel}: 指标「{num}」没有口径(.src)")
        if num not in known:
            errs.append(f"{rel}: 指标「{num}」不在 cases/README.md 的「{slug}」行里 —— 先改表,再改页面")
    return errs


def main(argv: list[str]) -> int:
    allow_pending = "--allow-pending" in argv
    if not CASES.is_dir():
        print("check_cases: 找不到 cases/ 目录,前提缺失", file=sys.stderr)
        return 2
    try:
        facts = facts_from_readme()
    except (FileNotFoundError, ValueError) as e:
        print(f"check_cases: 前提缺失,{type(e).__name__}: {e}", file=sys.stderr)
        return 2

    errs: list[str] = []
    pending: list[str] = []
    pages = sorted(CASES.rglob("*.html"))
    pages = [p for p in pages if "src" not in p.relative_to(CASES).parts]
    scan = pages + [ROOT / f for f in EXTRA_PENDING_SCAN]
    for p in scan:
        for i, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1):
            if PENDING in line:
                for m in re.finditer(r"\[\[待确认[:：]?\s*(.*?)\]\]", line):
                    pending.append(f"{p.relative_to(ROOT)}:{i}: {m.group(1)[:80]}")
    for p in pages + [ROOT / "index.html"]:
        body = text_of(p.read_text(encoding="utf-8"))
        for w in BANNED:
            if w in body:
                errs.append(f"{p.relative_to(ROOT)}: 出现夸张表述「{w}」,换成具体事实")
    for slug in DETAIL_SLUGS:
        errs += check_detail(slug, facts)

    for e in errs:
        print("✗", e)
    if pending:
        print(f"{'!' if allow_pending else '✗'} 还有 {len(pending)} 处 [[待确认]]:")
        for p in pending:
            print("   ", p)
    checked = f"{len(pages)} 个案例页、{len(DETAIL_SLUGS)} 个详情页"
    if errs or (pending and not allow_pending):
        print(f"check_cases: 未通过({checked})")
        return 1
    print(f"check_cases: 通过({checked}{',草稿模式' if pending else ''})")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
