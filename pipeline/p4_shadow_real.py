#!/usr/bin/env python3
"""P4 shadow run over real cached news, with cumulative dedup per day.

Day N sees a dedup snapshot containing only titles/urls from days < N, which is
exactly what production does. Source grade is derived from the URL host so the
A/B/C distribution is real instead of a constant.
"""
import argparse
import json
import os
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

from dti_paths import cache_file

CST = timezone(timedelta(hours=8))
TOOLS = os.path.dirname(os.path.abspath(__file__))
CACHE = cache_file()


def host_of(url):
    try:
        host = urlparse(url).netloc.lower()
    except Exception:
        return ""
    return host[4:] if host.startswith("www.") else host


def run_step(cmd):
    started = time.time()
    proc = subprocess.run(cmd, capture_output=True, text=True)
    return {
        "ok": proc.returncode == 0,
        "elapsed": time.time() - started,
        "stderr": proc.stderr.strip()[-800:],
        "stdout": proc.stdout.strip()[-800:],
    }


def lint(path, kind):
    if not os.path.exists(path):
        return {"ok": False, "reason": "missing"}
    proc = subprocess.run([sys.executable, os.path.join(TOOLS, "lint_report.py"), "--report", path, "--kind", kind, "--json"], capture_output=True, text=True)
    try:
        return json.loads(proc.stdout)
    except Exception:
        return {"ok": False, "raw": (proc.stdout + proc.stderr)[-500:]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-root", required=True)
    ap.add_argument("--days", type=int, default=5)
    ap.add_argument("--window-days", type=int, default=4)
    ap.add_argument("--limit", type=int, default=20)
    args = ap.parse_args()

    cache = json.load(open(CACHE, encoding="utf-8"))
    items = cache.get("items") or []
    urls = cache.get("urls") or []
    dates = cache.get("dates") or {}

    url_by_title = {}
    if isinstance(urls, list):
        for index, link in enumerate(urls):
            if isinstance(link, str) and index < len(items):
                url_by_title[str(items[index]).strip()] = link

    ordered = sorted(dates.keys())[-args.days:]
    os.makedirs(args.out_root, exist_ok=True)
    published_titles, published_urls = [], []
    runs = []

    for day in ordered:
        titles = dates.get(day) or []
        run_dir = os.path.join(args.out_root, day)
        os.makedirs(run_dir, exist_ok=True)

        records = []
        for index, title in enumerate(titles):
            clean = str(title or "").strip()
            url = url_by_title.get(clean, "")
            records.append({
                "candidate_id": f"{day}-{index:04d}",
                "title": clean,
                "url": url,
                "source": host_of(url) or "unknown",
                "published_at": f"{day}T08:00:00+08:00",
                "lang": "zh",
                "snippet": clean,
            })
        json.dump({"items": records}, open(os.path.join(run_dir, "candidates_cn.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        json.dump({"items": []}, open(os.path.join(run_dir, "candidates_en.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
        json.dump({"items": published_titles, "urls": published_urls}, open(os.path.join(run_dir, "dedup_snapshot.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

        started = time.time()
        steps = {}
        steps["verify"] = run_step([sys.executable, os.path.join(TOOLS, "verify_candidates.py"),
                                    "--run-dir", run_dir,
                                    "--dedup-db", os.path.join(run_dir, "dedup_snapshot.json"),
                                    "--today", day,
                                    "--window-days", str(args.window_days)])
        if steps["verify"]["ok"]:
            steps["analyze"] = run_step([sys.executable, os.path.join(TOOLS, "build_analysis.py"),
                                         "--verified", os.path.join(run_dir, "verified_items.json"),
                                         "--out", os.path.join(run_dir, "analysis.json"),
                                         "--limit", str(args.limit)])
        if steps.get("analyze", {}).get("ok"):
            steps["daily"] = run_step([sys.executable, os.path.join(TOOLS, "render_report.py"),
                                       "--analysis", os.path.join(run_dir, "analysis.json"),
                                       "--verified", os.path.join(run_dir, "verified_items.json"),
                                       "--kind", "daily", "--date", day,
                                       "--out", os.path.join(run_dir, "daily.md")])
            steps["research"] = run_step([sys.executable, os.path.join(TOOLS, "render_report.py"),
                                          "--analysis", os.path.join(run_dir, "analysis.json"),
                                          "--verified", os.path.join(run_dir, "verified_items.json"),
                                          "--kind", "research", "--period", day,
                                          "--out", os.path.join(run_dir, "research.md")])
        elapsed = time.time() - started
        daily_lint = lint(os.path.join(run_dir, "daily.md"), "daily")
        research_lint = lint(os.path.join(run_dir, "research.md"), "research")

        stats, grades = {}, {}
        vpath = os.path.join(run_dir, "verified_items.json")
        if os.path.exists(vpath):
            verified = json.load(open(vpath, encoding="utf-8"))
            stats = verified.get("stats", {})
            for item in verified.get("items", []):
                if item.get("verdict") == "keep":
                    grade = item.get("source_grade", "C")
                    grades[grade] = grades.get(grade, 0) + 1

        empty_daily = int(daily_lint.get("item_count") or 0) == 0
        ok = all(s.get("ok") for s in steps.values()) and daily_lint.get("ok") and research_lint.get("ok") and not empty_daily
        runs.append({
            "date": day, "ok": bool(ok), "elapsed_sec": round(elapsed, 2),
            "steps": {k: {"ok": v.get("ok"), "elapsed": round(v.get("elapsed", 0), 2)} for k, v in steps.items()},
            "daily_lint": daily_lint, "research_lint": research_lint,
            "empty_daily": empty_daily, "stats": stats, "source_grades": grades,
        })
        print(json.dumps({"date": day, "ok": ok, "stats": stats, "grades": grades}, ensure_ascii=False))

        # Accumulate only what was actually published, so tomorrow dedups against it.
        published_titles.extend([r["title"] for r in records])
        published_urls.extend([r["url"] for r in records if r["url"]])

    success = sum(1 for r in runs if r["ok"])
    quality = sum(1 for r in runs if r["daily_lint"].get("ok") and r["research_lint"].get("ok") and not r["empty_daily"])
    slowest = max((r["elapsed_sec"] for r in runs), default=0)
    total_keep = sum(r["stats"].get("eligible", 0) for r in runs)
    aggregate = {
        "generated_at": datetime.now(CST).isoformat(timespec="seconds"),
        "mode": "real_cache_shadow",
        "data_source": CACHE,
        "days": args.days,
        "dates": [r["date"] for r in runs],
        "success_count": success,
        "quality_gate_pass": quality,
        "quality_gate_rate": round(quality / args.days, 4) if args.days else 0,
        "slowest_sec": round(slowest, 2),
        "total_eligible": total_keep,
        "runs": runs,
        "acceptance": {
            "success_4_of_5": success >= min(4, args.days),
            "quality_100pct": quality == args.days,
            "latency_under_20min": slowest <= 1200,
        },
    }
    out = os.path.join(args.out_root, "shadow-acceptance.json")
    json.dump(aggregate, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps({k: aggregate[k] for k in ("success_count", "quality_gate_rate", "slowest_min" if False else "slowest_sec", "total_eligible", "acceptance")}, ensure_ascii=False))
    return 0 if all(aggregate["acceptance"].values()) else 1


if __name__ == "__main__":
    raise SystemExit(main())
