#!/usr/bin/env python3
"""Lint a digital-twin daily or research report for template and format compliance."""
import argparse
import json
import os
import re
import sys
from pathlib import Path

# The format rules that this linter and the TypeScript report contract must agree
# on live in ONE file, `config/report-contract.json`. They had already drifted:
# the TS side listed five research section labels while this file required four,
# and the 15/25 daily bounds existed only on the TS side. Reading the same file
# makes a change to either side a change to both.
_CONTRACT_ENV = "DTI_REPORT_CONTRACT"

# Embedded defaults, used when the JSON cannot be found. This is not decoration:
# `dti-toolchain` copies these scripts into a task workspace's `tools/`, where the
# package root is not reachable, and a linter that silently lost its rules would
# pass every report. Keep in sync with config/report-contract.json.
_FALLBACK = {
    "title": {
        "lineRe": r"^## 📰 .+? \d{4}-(?:\d{2}-\d{2}|W\d{2}|\d{2})$",
        "dailyMetaRe": r"^> .* \| 共 (\d+) 条 \| 数据源：.+",
        "researchMetaRe": r"^> .* \| 共 (\d+) 个主题 \| 数据源：.+",
    },
    "items": {"dailyMin": 15, "dailyMax": 25, "researchMin": 3, "researchMax": 5},
    "lead": {"prefixes": ["今日判断", "核心判断", "结论先行", "一句话结论"]},
    "sections": {"researchRequired": ["事件链", "影响判断", "反例与不确定性", "下周观察指标"]},
    "source": {
        "linkRe": r"\[[^\]]+\]\(https?://[^)]+\)",
        "standaloneRe": r"^\s*[-*+]\s*\*\*来源：\*\*",
    },
    "emoji": {"classRe": r"([🏭🤖🌍🔗])(?:\ufe0f)?"},
}

# Contract keys this linter deliberately does NOT embed, and why. Declared here
# rather than left implicit: the fallback is a partial copy of the JSON by
# design (it must run inside a task workspace where the package root is
# unreachable), and an undeclared gap is indistinguishable from a field that
# was added to the JSON and forgotten here. The guard test
# `test/report-contract-parity.test.mjs` fails when a JSON key is in neither
# `_FALLBACK` nor this list, so adding a contract field forces a decision.
_FALLBACK_ABSENT = {
    "$comment": "prose for humans reading the JSON",
    "version": "schema version, not a lint rule",
    "title.emoji": "rendered by the report pipeline, not linted here",
    "title.allowedLeadingEmoji": "writer guidance, enforced by the report gate",
    "sections.labels": "writer guidance for section naming",
    "secondary.影响": "writer guidance, not a lint rule",
    "secondary.旁注": "writer guidance, not a lint rule",
}

def _contract_candidates():
    """Where the shared contract may live, most explicit first."""
    explicit = os.environ.get(_CONTRACT_ENV)
    if explicit:
        yield Path(explicit)
    here = Path(__file__).resolve()
    for base in here.parents:
        yield base / "config" / "report-contract.json"
        yield base / "pipeline" / "config" / "report-contract.json"


def load_contract():
    for candidate in _contract_candidates():
        try:
            if candidate.is_file():
                data = json.loads(candidate.read_text(encoding="utf-8"))
                # Merge over the defaults so a partially-written contract cannot
                # silently drop a rule; the fallback stays the floor.
                merged = {}
                for key, value in _FALLBACK.items():
                    merged[key] = {**value, **data.get(key, {})} if isinstance(value, dict) else data.get(key, value)
                return merged
        except (OSError, ValueError):
            # A contract that cannot be parsed must not turn the linter green.
            continue
    return _FALLBACK


CONTRACT = load_contract()
TITLE_RE = CONTRACT["title"]["lineRe"]
DAILY_META_RE = CONTRACT["title"]["dailyMetaRe"]
RESEARCH_META_RE = CONTRACT["title"]["researchMetaRe"]
EMOJI_RE = CONTRACT["emoji"]["classRe"]
LINK_RE = CONTRACT["source"]["linkRe"]
LEAD_PREFIX_RE = (
    r"^\s*>?\s*(?:"
    + "|".join(re.escape(str(prefix)) for prefix in CONTRACT["lead"]["prefixes"])
    + r")\s*[:：]"
)
STANDALONE_SOURCE_RE = CONTRACT["source"]["standaloneRe"]
RESEARCH_SECTIONS = ["#### " + label for label in CONTRACT["sections"]["researchRequired"]]


def effective_contract():
    """Rules this linter actually uses, for parity probes and fallback audits."""
    return {
        "title": {
            "lineRe": TITLE_RE,
            "dailyMetaRe": DAILY_META_RE,
            "researchMetaRe": RESEARCH_META_RE,
        },
        "items": CONTRACT["items"],
        "lead": {"prefixes": CONTRACT["lead"]["prefixes"], "lineRe": LEAD_PREFIX_RE},
        "sections": {"researchRequired": CONTRACT["sections"]["researchRequired"]},
        "source": CONTRACT["source"],
        "emoji": CONTRACT["emoji"],
    }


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


def lint_daily(lines, bounds=False):
    errors = []
    title = next((line for line in lines if line.startswith("## ")), "")
    if not re.match(TITLE_RE, title):
        errors.append("title_format_invalid")
    meta = next((line for line in lines if line.startswith("> ")), "")
    meta_match = re.match(DAILY_META_RE, meta)
    expected = int(meta_match.group(1)) if meta_match else None
    if not meta_match:
        errors.append("meta_line_invalid")
    headings = numbered_headings(lines, errors)
    if expected is not None and expected != len(headings):
        errors.append("count_mismatch:meta=" + str(expected) + ",headings=" + str(len(headings)))
    # The 15/25 bound lives in the shared contract and used to exist only on the
    # TypeScript side, so a report with three entries passed lint here and failed
    # the acceptance gate there. Off by default because `--bounds` is a policy
    # check, not a format check: a hand-written report or a small test fixture is
    # still well-formed, and failing it would make the linter unusable for them.
    # The pipeline passes --bounds so a real run cannot ship a thin report.
    if bounds:
        if len(headings) < CONTRACT["items"]["dailyMin"]:
            errors.append("too_few_items:" + str(len(headings)) + "<" + str(CONTRACT["items"]["dailyMin"]))
        if len(headings) > CONTRACT["items"]["dailyMax"]:
            errors.append("too_many_items:" + str(len(headings)) + ">" + str(CONTRACT["items"]["dailyMax"]))
    for idx, num, title_text, emoji in headings:
        check_block(block_for(lines, idx), num, errors)
    return errors, len(headings)


def lint_research(lines, bounds=False):
    errors = []
    title = next((line for line in lines if line.startswith("## ")), "")
    if not re.match(TITLE_RE, title):
        errors.append("title_format_invalid")
    meta = next((line for line in lines if line.startswith("> ")), "")
    meta_match = re.match(RESEARCH_META_RE, meta)
    expected = int(meta_match.group(1)) if meta_match else None
    if not meta_match:
        errors.append("meta_line_invalid")
    headings = numbered_headings(lines, errors)
    if expected is not None and expected != len(headings):
        errors.append("count_mismatch:meta=" + str(expected) + ",headings=" + str(len(headings)))
    # See lint_daily: the 3/5 theme bound is shared with the TypeScript contract
    # and only enforced when the caller asks for the policy check.
    if bounds:
        if len(headings) < CONTRACT["items"]["researchMin"]:
            errors.append("too_few_themes:" + str(len(headings)) + "<" + str(CONTRACT["items"]["researchMin"]))
        if len(headings) > CONTRACT["items"]["researchMax"]:
            errors.append("too_many_themes:" + str(len(headings)) + ">" + str(CONTRACT["items"]["researchMax"]))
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
    ap.add_argument("--report")
    ap.add_argument("--kind", choices=["auto", "daily", "research"], default="auto")
    ap.add_argument("--bounds", action="store_true",
                    help="also enforce the shared item-count policy (daily 15-25, research 3-5)")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--dump-contract", action="store_true",
                    help="print the effective rules after contract/fallback loading and exit")
    args = ap.parse_args()
    if args.dump_contract:
        print(json.dumps(effective_contract(), ensure_ascii=False, sort_keys=True))
        return 0
    if not args.report:
        ap.error("--report is required unless --dump-contract is used")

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
        more, count = lint_research(lines, bounds=args.bounds)
    else:
        more, count = lint_daily(lines, bounds=args.bounds)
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
