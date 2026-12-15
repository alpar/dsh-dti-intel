#!/usr/bin/env python3
"""P4 shadow run driver: run the deterministic pipeline across N daily slices.

Each slice is an independent run directory with its own dedup snapshot so the
window logic is exercised the same way it will be in production. The driver
records per-run metrics and writes an aggregate acceptance report.
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from datetime import datetime, timedelta, timezone

CST = timezone(timedelta(hours=8))
TOOLS = os.path.dirname(os.path.abspath(__file__))


def run_step(cmd):
    started = time.time()
    proc = subprocess.run(cmd, capture_output=True, text=True)
    elapsed = time.time() - started
    if proc.returncode != 0:
        return {"ok": False, "elapsed": elapsed, "stderr": proc.stderr.strip()[-2000:], "stdout": proc.stdout.strip()[-2000:]}
    return {"ok": True, "elapsed": elapsed, "stderr": proc.stderr.strip()[-500:], "stdout": proc.stdout.strip()[-500:]}


def lint(report, kind):
    proc = subprocess.run([sys.executable, os.path.join(TOOLS, "lint_report.py"), "--report", report, "--kind", kind, "--json"], capture_output=True, text=True)
    try:
        payload = json.loads(proc.stdout)
    except Exception:
        payload = {"ok": False, "raw": proc.stdout[-500:] + proc.stderr[-500:]}
    return payload


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source-run", required=True, help="seed run dir that already has candidates")
    ap.add_argument("--out-root", required=True)
    ap.add_argument("--days", type=int, default=5)
    ap.add_argument("--start-date", required=True, help="YYYY-MM-DD")
    ap.add_argument("--window-days", type=int, default=4)
    ap.add_argument("--limit", type=int, default=20)
    args = ap.parse_args()

    os.makedirs(args.out_root, exist_ok=True)
    start = datetime.strptime(args.start_date, "%Y-%m-%d").replace(tzinfo=CST)
    runs = []

    for index in range(args.days):
        day = start + timedelta(days=index)
        run_dir = os.path.join(args.out_root, day.strftime("%Y-%m-%d"))
        os.makedirs(run_dir, exist_ok=True)
        for name in ("candidates_cn.json", "candidates_en.json", "dedup_snapshot.json"):
            src = os.path.join(args.source_run, name)
            if os.path.exists(src):
                shutil.copy2(src, os.path.join(run_dir, name))
        reports_src = os.path.join(args.source_run, "reports_snapshot")
        if os.path.isdir(reports_src):
            shutil.copytree(reports_src, os.path.join(run_dir, "reports_snapshot"), dirs_exist_ok=True)

        started = time.time()
        steps = {}
        steps["verify"] = run_step([sys.executable, os.path.join(TOOLS, "verify_candidates.py"),
                                    "--run-dir", run_dir,
                                    "--dedup-db", os.path.join(run_dir, "dedup_snapshot.json"),
                                    "--reports-dir", os.path.join(run_dir, "reports_snapshot"),
                                    "--today", day.strftime("%Y-%m-%d"),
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
                                       "--kind", "daily", "--date", day.strftime("%Y-%m-%d"),
                                       "--out", os.path.join(run_dir, "daily.md")])
            steps["research"] = run_step([sys.executable, os.path.join(TOOLS, "render_report.py"),
                                          "--analysis", os.path.join(run_dir, "analysis.json"),
                                          "--verified", os.path.join(run_dir, "verified_items.json"),
                                          "--kind", "research", "--period", day.strftime("%Y-%m-%d"),
                                          "--out", os.path.join(run_dir, "research.md")])
        elapsed = time.time() - started
        daily_lint = lint(os.path.join(run_dir, "daily.md"), "daily") if os.path.exists(os.path.join(run_dir, "daily.md")) else {"ok": False, "reason": "missing"}
        research_lint = lint(os.path.join(run_dir, "research.md"), "research") if os.path.exists(os.path.join(run_dir, "research.md")) else {"ok": False, "reason": "missing"}

        verified = {}
        vpath = os.path.join(run_dir, "verified_items.json")
        if os.path.exists(vpath):
            verified = json.load(open(vpath, encoding="utf-8"))
        stats = verified.get("stats", {})

        empty_daily = int(daily_lint.get("item_count") or 0) == 0
        ok = all(step.get("ok") for step in steps.values()) and daily_lint.get("ok") and research_lint.get("ok") and not empty_daily
        runs.append({
            "date": day.strftime("%Y-%m-%d"),
            "ok": bool(ok),
            "elapsed_sec": round(elapsed, 2),
            "steps": {k: {"ok": v.get("ok"), "elapsed": round(v.get("elapsed", 0), 2)} for k, v in steps.items()},
            "daily_lint": daily_lint,
            "empty_daily": bool(empty_daily),
            "research_lint": research_lint,
            "stats": stats,
        })
        print(json.dumps(runs[-1], ensure_ascii=False))

    success = sum(1 for r in runs if r["ok"])
    quality = sum(1 for r in runs if r["daily_lint"].get("ok") and r["research_lint"].get("ok") and not r["empty_daily"])
    slowest = max((r["elapsed_sec"] for r in runs), default=0)
    aggregate = {
        "generated_at": datetime.now(CST).isoformat(timespec="seconds"),
        "mode": "deterministic_pipeline_shadow",
        "days": args.days,
        "success_count": success,
        "quality_gate_pass": quality,
        "quality_gate_rate": round(quality / args.days, 4) if args.days else 0,
        "slowest_sec": round(slowest, 2),
        "slowest_min": round(slowest / 60, 2),
        "runs": runs,
        "acceptance": {
            "success_4_of_5": success >= min(4, args.days),
            "quality_100pct": quality == args.days,
            "no_empty_daily": all(not r["empty_daily"] for r in runs),
            "latency_under_20min": slowest <= 1200,
        },
    }
    out = os.path.join(args.out_root, "shadow-acceptance.json")
    json.dump(aggregate, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps({k: aggregate[k] for k in ("success_count", "quality_gate_rate", "slowest_min", "acceptance")}, ensure_ascii=False))
    return 0 if aggregate["acceptance"]["success_4_of_5"] and aggregate["acceptance"]["quality_100pct"] and aggregate["acceptance"]["no_empty_daily"] else 1


if __name__ == "__main__":
    sys.exit(main())
