#!/usr/bin/env python3
"""Build per-day candidate files from the real news cache.

The cache maps date -> list of titles. The pipeline expects candidates_cn.json
with item records, so this script joins each title with the first matching
cache record that carries a URL, and emits one run directory per day.
"""
import argparse
import json
import os
import re

from dti_paths import cache_file

CACHE = cache_file()


def norm(text):
    return re.sub(r"\s+", " ", str(text or "")).strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-root", required=True)
    ap.add_argument("--days", type=int, default=5)
    args = ap.parse_args()

    cache = json.load(open(CACHE, encoding="utf-8"))
    items = cache.get("items") or []
    urls = cache.get("urls") or []
    dates = cache.get("dates") or {}

    # Build a title -> url map by index alignment when lengths allow, else by prefix.
    url_by_title = {}
    if isinstance(urls, list):
        for entry in urls:
            if isinstance(entry, dict):
                title = norm(entry.get("title") or entry.get("name"))
                link = entry.get("url") or entry.get("link")
                if title and link:
                    url_by_title[title] = link
    if not url_by_title and isinstance(urls, list):
        for index, link in enumerate(urls):
            if index < len(items):
                url_by_title[norm(items[index])] = link

    ordered_days = sorted(dates.keys())
    chosen = ordered_days[-args.days:] if len(ordered_days) >= args.days else ordered_days
    os.makedirs(args.out_root, exist_ok=True)
    built = []

    for day in chosen:
        titles = dates.get(day) or []
        records = []
        for index, title in enumerate(titles):
            clean = norm(title)
            link = url_by_title.get(clean, "")
            records.append({
                "id": f"{day}-{index}",
                "title": clean,
                "url": link,
                "source": "cache",
                "published_at": f"{day}T08:00:00+08:00",
                "summary": clean,
                "lang": "zh",
            })
        run_dir = os.path.join(args.out_root, day)
        os.makedirs(run_dir, exist_ok=True)
        payload = {"items": records, "generated_at": day, "source": "real-cache"}
        json.dump(payload, open(os.path.join(run_dir, "candidates_cn.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        json.dump({"items": []}, open(os.path.join(run_dir, "candidates_en.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        built.append({"date": day, "count": len(records), "with_url": sum(1 for r in records if r["url"])})

    print(json.dumps({"days": built}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
