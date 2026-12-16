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


def validate(step_cmd, warn_only):
    """Run the schema validator; block or warn per DTI_SCHEMA_MODE.

    Blocking is the default because `analysis.json` is the only input the
    reports are rendered from: a structurally invalid packet produces a report
    that lint does not catch (lint checks layout, not fields), so the damage
    reaches publication looking normal. Blocking before render costs an empty
    run and prevents a half-valid deliverable.

    `warn` exists as the rollout path, not as a soft default: the shipped
    schemas had drifted from reality for years, so the first wired-up run must
    be observed before it is allowed to fail a pipeline.
    """
    mode = os.environ.get("DTI_SCHEMA_MODE", "block").strip().lower()
    warn = warn_only or mode == "warn"
    p = subprocess.run(step_cmd, capture_output=True, text=True)
    print("$", " ".join(step_cmd))
    if p.stdout.strip():
        print(p.stdout.strip())
    if p.returncode == 2:
        # A schema using an unsupported keyword is a broken CHECK, not bad data.
        # Never downgrade this to a warning: it would mean "validated" wrongly.
        print(p.stderr.strip() or p.stdout.strip(), file=sys.stderr)
        raise SystemExit("schema check is unusable (exit=2); fix pipeline/schemas/ or validate_packets.py")
    if p.returncode != 0:
        if warn:
            print("SCHEMA_WARN (DTI_SCHEMA_MODE=warn): packet did not conform", file=sys.stderr)
            print(p.stdout.strip() or p.stderr.strip(), file=sys.stderr)
            return p.stdout.strip()
        print(p.stderr.strip() or p.stdout.strip(), file=sys.stderr)
        raise SystemExit("packet failed schema validation (exit=" + str(p.returncode) + ")")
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
    ap.add_argument("--warn-only", action="store_true",
                    help="log schema problems instead of failing (also: DTI_SCHEMA_MODE=warn)")
    ap.add_argument("--no-bounds", action="store_true",
                    help="skip the shared item-count policy (daily 15-25, research 3-5); for small fixtures")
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
    # Validate before rendering: the reports derive from this packet alone.
    # All four schemas are checked, not just the two the reports read. The other
    # two were the whole point of the exercise: they described packets nothing
    # validated. A schema nobody checks is documentation that reads as verified.
    packets = [
        "--packet", "verified=" + os.path.join(args.run_dir, "verified_items.json"),
        "--packet", "analysis=" + analysis,
    ]
    for candidate_path in args.candidates:
        packets += ["--packet", "candidates=" + candidate_path]
    validation = validate([python, os.path.join(tools, "validate_packets.py"), *packets, "--json"], args.warn_only)
    daily = os.path.join(args.run_dir, "daily.md")
    research = os.path.join(args.run_dir, "research.md")
    run([python, os.path.join(tools, "render_report.py"), "--analysis", analysis, "--verified", os.path.join(args.run_dir, "verified_items.json"), "--kind", "daily", "--date", args.today, "--out", daily])
    run([python, os.path.join(tools, "render_report.py"), "--analysis", analysis, "--verified", os.path.join(args.run_dir, "verified_items.json"), "--kind", "research", "--period", args.today, "--out", research])
    # --bounds: the pipeline is the surface that must not ship a thin report, so
    # it asks for the shared item-count policy. The linter keeps it opt-in so a
    # hand-written report or a small test fixture still validates as well-formed.
    bounds = [] if args.no_bounds else ["--bounds"]
    run([python, os.path.join(tools, "lint_report.py"), "--report", daily, "--kind", "daily", *bounds, "--json"])
    run([python, os.path.join(tools, "lint_report.py"), "--report", research, "--kind", "research", *bounds, "--json"])
    manifest = {
        "run_id": os.path.basename(os.path.abspath(args.run_dir)),
        "started_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "finished_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "status": "passed",
        "mode": "deterministic_pipeline",
        "artifacts": ["verified_items.json", "verification_report.md", "analysis.json", "daily.md", "research.md"],
        # The validator's own report, so a `warn` rollout leaves evidence behind
        # instead of a line on a console nobody kept.
        "validation": validation,
    }
    manifest_path = os.path.join(args.run_dir, "run_manifest.json")
    json.dump(manifest, open(manifest_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    # The manifest is checked against its own schema AFTER writing, because the
    # thing being validated is the file this run just produced. Validating the
    # in-memory dict would pass even if the write dropped a field.
    validate([python, os.path.join(tools, "validate_packets.py"),
              "--packet", "run-manifest=" + manifest_path, "--json"], args.warn_only)
    print(json.dumps(manifest, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
