#!/usr/bin/env python3
"""Build analysis.json from verified_items.json using deterministic, auditable rules."""
import argparse
import json
import os
import re
import sys

EMOJI_RULES = [
    ("🏭", ["数字孪生", "digital twin", "twin", "仿真", "BIM", "城市"]),
    ("🤖", ["机器人", "具身", "physical ai", "embodied", "humanoid", "robot", "机械臂"]),
    ("🌍", ["世界模型", "world model", "空间智能", "spatial intelligence", "仿真环境"]),
]


def pick_emoji(text):
    low = (text or "").lower()
    for emoji, words in EMOJI_RULES:
        if any(w.lower() in low for w in words):
            return emoji
    return "🔗"


def short(text, limit=180):
    text = re.sub(r"\s+", " ", (text or "").strip())
    return text[:limit]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--verified", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--limit", type=int, default=20)
    args = ap.parse_args()

    data = json.load(open(args.verified, encoding="utf-8"))
    keep = [x for x in data.get("items", []) if x.get("verdict") == "keep"]
    grade_rank = {"A": 0, "B": 1, "C": 2}
    keep.sort(key=lambda x: (grade_rank.get(x.get("source_grade"), 3), x.get("published_at", "")), reverse=False)
    chosen = keep[:args.limit]

    clusters = []
    for i, item in enumerate(chosen, 1):
        emoji = pick_emoji(item.get("title", "") + " " + item.get("snippet", ""))
        summary = short(item.get("snippet") or item.get("title") or "")
        clusters.append({
            "cluster_id": "cl-" + str(i).zfill(2),
            "title": item.get("title", ""),
            "emoji": emoji,
            "item_ids": [item.get("candidate_id")],
            "why_it_matters": summary,
            "summary": summary,
            "evidence_level": "reported",
            "risk": "来源为检索聚合，具体参数以原文为准",
        })

    groups = {}
    for item in chosen:
        emoji = pick_emoji(item.get("title", "") + " " + item.get("snippet", ""))
        groups.setdefault(emoji, []).append(item)
    names = {"🏭": "数字孪生", "🤖": "物理AI/具身智能", "🌍": "世界模型", "🔗": "跨主题"}
    themes = []
    for emoji, items in groups.items():
        themes.append({
            "theme": names.get(emoji, "跨主题") + "：本轮关键进展",
            "emoji": emoji,
            "item_ids": [x.get("candidate_id") for x in items],
            "event_chain": "；".join(x.get("title", "") for x in items[:5]),
            "evidence": "见候选包对应条目，来源与日期已逐条记录。",
            "impact": "反映该方向的近期进展，具体影响以原文与后续数据为准。",
            "counterpoints": "样本来自检索聚合，可能缺少原始公告或论文全文；不排除旧闻回灌。",
            "watch_next": "关注下一轮产品发布、融资披露或论文更新。",
        })
    for extra in ["跨主题：待补充", "研究视角：待补充"]:
        if len(themes) >= 3:
            break
        themes.append({"theme": extra, "emoji": "🔗", "item_ids": [], "event_chain": "样本不足", "evidence": "样本不足", "impact": "不判断", "counterpoints": "样本不足", "watch_next": "补充采集"})

    result = {
        "run_id": data.get("run_id", os.path.basename(os.path.dirname(os.path.abspath(args.verified)))),
        "date": data.get("window", {}).get("to", ""),
        "source_stats": "候选验收包",
        "clusters": clusters,
        "selected_order": [c["cluster_id"] for c in clusters],
        # One key only. `themes` used to be written alongside this as a second
        # spelling; the renderer read *that* one, so removing it without touching
        # the renderer would have silently produced theme-less research reports.
        # See render_report.py — both sides moved together.
        "research_themes": themes[:5],
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    json.dump(result, open(args.out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps({"ok": True, "out": args.out, "clusters": len(clusters), "research_themes": len(themes[:5])}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
