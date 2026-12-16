#!/usr/bin/env python3
"""Render a daily or research report skeleton from analysis.json and verified_items.json."""
import argparse
import json
import os
import re
import sys

LINK_RE = r"\[[^\]]+\]\(https?://[^)]+\)"


def load_items(path):
    data = json.load(open(path, encoding="utf-8"))
    return {item["candidate_id"]: item for item in data.get("items", []) if item.get("verdict") == "keep"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--analysis", required=True)
    ap.add_argument("--verified", required=True)
    ap.add_argument("--kind", choices=["daily", "research"], required=True)
    ap.add_argument("--date", default="")
    ap.add_argument("--period", default="")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    analysis = json.load(open(args.analysis, encoding="utf-8"))
    items = load_items(args.verified)
    date = args.date or analysis.get("date", "")
    period = args.period or analysis.get("period", date)
    source_stats = analysis.get("source_stats", "候选验收包")
    report_name = str(analysis.get("task_name") or ("情报研究" if args.kind == "research" else "情报日报"))
    lines = []

    if args.kind == "daily":
        clusters = analysis.get("clusters", [])
        lines.append("## 📰 " + report_name + " " + date)
        lines.append("")
        lines.append("> " + date + " | 共 " + str(len(clusters)) + " 条 | 数据源：" + source_stats)
        lines.append("")
        for i, cluster in enumerate(clusters, 1):
            ref = items.get((cluster.get("item_ids") or [""])[0], {})
            lines.append("### " + str(i) + ". " + cluster.get("emoji", "🏭") + " " + cluster.get("title", "未命名"))
            summary = cluster.get("summary", "")
            url = ref.get("url", "")
            if url and url != "#" and not re.search(LINK_RE, summary):
                source = ref.get("source") or "来源"
                published = ref.get("published_at") or date
                summary = summary.rstrip() + "（[" + source + "](" + url + ")，" + published + "）"
            lines.append(summary)
            lines.append("")
    else:
        # `research_themes` is the only key the analysis packet carries now; the
        # old `themes` alias was removed together with this read (see
        # build_analysis.py). Reading the alias here would return [] and ship a
        # theme-less report that still lints as malformed rather than obviously.
        themes = analysis.get("research_themes", [])
        lines.append("## 📰 " + report_name + " " + period)
        lines.append("")
        lines.append("> " + period + " | 共 " + str(len(themes)) + " 个主题 | 数据源：" + source_stats)
        lines.append("")
        for i, theme in enumerate(themes, 1):
            lines.append("### " + str(i) + ". " + (theme.get("emoji") or "🔗") + " " + (theme.get("title") or theme.get("theme") or "未命名"))
            lines.append("")
            lines.append("#### 事件链")
            lines.append(theme.get("event_chain", ""))
            lines.append("")
            lines.append("#### 影响判断")
            lines.append(theme.get("impact", ""))
            lines.append("")
            lines.append("#### 反例与不确定性")
            lines.append(theme.get("counterpoints", ""))
            lines.append("")
            lines.append("#### 下周观察指标")
            lines.append(theme.get("watch_next", ""))
            lines.append("")

    out = "\n".join(lines).rstrip() + "\n"
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    open(args.out, "w", encoding="utf-8").write(out)
    print(json.dumps({"ok": True, "out": args.out, "kind": args.kind, "bytes": len(out.encode("utf-8"))}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
