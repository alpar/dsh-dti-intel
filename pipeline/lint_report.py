#!/usr/bin/env python3
"""Lint a digital-twin daily or research report for template and format compliance."""
import argparse
import json
import re
import sys

TITLE_RE = r"^## 📰 .+? \d{4}-(?:\d{2}-\d{2}|W\d{2}|\d{2})$"
EMOJI_RE = r"([🏭🤖🌍🔗])(?:\ufe0f)?"
LINK_RE = r"\[[^\]]+\]\(https?://[^)]+\)"
LEAD_PREFIX_RE = r"^\s*>?\s*(?:今日判断|核心判断|结论先行|一句话结论)\s*[:：]"
STANDALONE_SOURCE_RE = r"^\s*[-*+]\s*\*\*来源：\*\*"
RESEARCH_SECTIONS = ["#### 事件链", "#### 影响判断", "#### 反例与不确定性", "#### 下周观察指标"]


def numbered_headings(lines, errors):
    """Parse H3 entries: '### N. <emoji> <title>' is the only accepted shape."""
    headings = []
    for i, line in enumerate(lines):
        if not line.startswith("### "):
            continue
        m = re.match(r"^### (\d+)\. " + EMOJI_RE + r" (.+)$", line)
        if not m:
            errors.append("heading_format_invalid:" + str(i + 1))
        else:
            headings.append((i, m.group(1), m.group(3), m.group(2)))
    return headings


def block_for(lines, idx):
    block = []
    for line in lines[idx + 1:]:
        if line.startswith("### "):
            break
        block.append(line)
    return block


def check_block(block, num, errors, require_source=True):
    """Shared entry checks: inline citation, prose, no banned prefix or source row."""
    block_text = "\n".join(block)
    if require_source and not re.search(LINK_RE, block_text):
        errors.append("missing_source:" + num)
    if re.search(STANDALONE_SOURCE_RE, block_text, re.M):
        errors.append("standalone_source_line:" + num)
    if re.search(LEAD_PREFIX_RE, block_text, re.M):
        errors.append("lead_prefix_not_allowed:" + num)
    paragraphs = [l.strip() for l in block if l.strip() and not l.strip().startswith(("-", ">"))]
    if not paragraphs:
        errors.append("missing_summary:" + num)


def lint_daily(lines):
    errors = []
    title = next((line for line in lines if line.startswith("## ")), "")
    if not re.match(TITLE_RE, title):
        errors.append("title_format_invalid")
    meta = next((line for line in lines if line.startswith("> ")), "")
    meta_match = re.match(r"^> .* \| 共 (\d+) 条 \| 数据源：.+", meta)
    expected = int(meta_match.group(1)) if meta_match else None
    if not meta_match:
        errors.append("meta_line_invalid")
    headings = numbered_headings(lines, errors)
    if expected is not None and expected != len(headings):
        errors.append("count_mismatch:meta=" + str(expected) + ",headings=" + str(len(headings)))
    for idx, num, title_text, emoji in headings:
        check_block(block_for(lines, idx), num, errors)
    return errors, len(headings)


def lint_research(lines):
    errors = []
    title = next((line for line in lines if line.startswith("## ")), "")
    if not re.match(TITLE_RE, title):
        errors.append("title_format_invalid")
    meta = next((line for line in lines if line.startswith("> ")), "")
    meta_match = re.match(r"^> .* \| 共 (\d+) 个主题 \| 数据源：.+", meta)
    expected = int(meta_match.group(1)) if meta_match else None
    if not meta_match:
        errors.append("meta_line_invalid")
    headings = numbered_headings(lines, errors)
    if expected is not None and expected != len(headings):
        errors.append("count_mismatch:meta=" + str(expected) + ",headings=" + str(len(headings)))
    for idx, num, title_text, emoji in headings:
        block = block_for(lines, idx)
        check_block(block, num, errors, require_source=False)
        block_text = "\n".join(block)
        for section in RESEARCH_SECTIONS:
            if section not in block_text:
                errors.append("missing_section:" + num + ":" + section.replace("#### ", ""))
    return errors, len(headings)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--report", required=True)
    ap.add_argument("--kind", choices=["auto", "daily", "research"], default="auto")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()

    text = open(args.report, encoding="utf-8").read()
    lines = text.splitlines()
    errors = []
    if any(line.strip().startswith("|") for line in lines):
        errors.append("markdown_table_not_allowed")
    if any(line.strip() == "---" for line in lines):
        errors.append("horizontal_rule_not_allowed")

    title = next((line for line in lines if line.startswith("## ")), "")
    kind = args.kind
    if kind == "auto":
        kind = "research" if "研究" in title else "daily"
    if kind == "research":
        more, count = lint_research(lines)
    else:
        more, count = lint_daily(lines)
    errors.extend(more)
    result = {"ok": len(errors) == 0, "errors": errors, "item_count": count, "kind": kind}
    if args.json:
        print(json.dumps(result, ensure_ascii=False))
    elif errors:
        print("LINT_FAIL " + ",".join(errors))
    else:
        print("LINT_OK kind=" + kind + " count=" + str(count))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
