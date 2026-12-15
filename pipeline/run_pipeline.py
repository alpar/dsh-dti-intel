#!/usr/bin/env python3
"""Run the deterministic P3 pipeline: verify -> analyze -> render -> lint."""
import argparse
import json
import os
import subprocess
import sys
from datetime import datetime


def run(cmd):
    p = subprocess.run(cmd, capture_output=True, text=True)
    print("$", " ".join(cmd))
    if p.stdout.strip():
        print(p.stdout.strip())
    if p.returncode != 0:
        print(p.stderr.strip(), file=sys.stderr)
        raise SystemExit("step failed: " + cmd[1] + " exit=" + str(p.returncode))
    return p.stdout.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run-dir", required=True)
    ap.add_argument("--candidates", action="append", default=[])
    ap.add_argument("--decisions", default="")
    ap.add_argument("--dedup-db", required=True)
    ap.add_argument("--reports-dir", default="")
    ap.add_argument("--today", required=True)
    ap.add_argument("--window-days", type=int, default=4)
    ap.add_argument("--limit", type=int, default=20)
    args = ap.parse_args()

    tools = os.path.dirname(os.path.abspath(__file__))
    python = sys.executable
    verify_cmd = [python, os.path.join(tools, "verify_candidates.py"), "--run-dir", args.run_dir,
                  "--dedup-db", args.dedup_db, "--reports-dir", args.reports_dir, "--today", args.today,
                  "--window-days", str(args.window_days)]
    for path in args.candidates:
        verify_cmd.extend(["--candidates", path])
    if args.decisions:
        verify_cmd.extend(["--decisions", args.decisions])
    run(verify_cmd)
    analysis = os.path.join(args.run_dir, "analysis.json")
    run([python, os.path.join(tools, "build_analysis.py"), "--verified", os.path.join(args.run_dir, "verified_items.json"), "--out", analysis, "--limit", str(args.limit)])
    daily = os.path.join(args.run_dir, "daily.md")
    research = os.path.join(args.run_dir, "research.md")
    run([python, os.path.join(tools, "render_report.py"), "--analysis", analysis, "--verified", os.path.join(args.run_dir, "verified_items.json"), "--kind", "daily", "--date", args.today, "--out", daily])
    run([python, os.path.join(tools, "render_report.py"), "--analysis", analysis, "--verified", os.path.join(args.run_dir, "verified_items.json"), "--kind", "research", "--period", args.today, "--out", research])
    run([python, os.path.join(tools, "lint_report.py"), "--report", daily, "--kind", "daily", "--json"])
    run([python, os.path.join(tools, "lint_report.py"), "--report", research, "--kind", "research", "--json"])
    manifest = {
        "run_id": os.path.basename(os.path.abspath(args.run_dir)),
        "started_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "finished_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "status": "passed",
        "mode": "deterministic_pipeline",
        "artifacts": ["verified_items.json", "verification_report.md", "analysis.json", "daily.md", "research.md"],
    }
    json.dump(manifest, open(os.path.join(args.run_dir, "run_manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps(manifest, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
