#!/usr/bin/env python3
"""P5 switch / rollback drill for the digital-twin intel pipeline.

This script performs everything that does not message a real chat: it snapshots
the current production state, validates the new pipeline artifacts, exercises the
rollback path, and writes an audit manifest. Sending a Feishu message is a
separate, explicitly authorised step.
"""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime, timedelta, timezone

from dti_paths import default_pipeline_root, feishu_state

CST = timezone(timedelta(hours=8))
# Two different roots, deliberately. `PIPELINE` is the DATA root (cache and run
# snapshots); `TOOLS` is where this script's sibling scripts live inside the
# package. The package's script directory is `pipeline/`, and it has been since
# 1.4.14 — the old `tools/` here pointed at a directory that no longer exists, so
# the lint step never ran and every drill was judged failed.
PIPELINE = default_pipeline_root()
TOOLS = os.path.dirname(os.path.abspath(__file__))


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def snapshot(root, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    records = []
    for name in ("task-definition.json", "task-prompt.md", "RUNBOOK.md", "VERIFICATION.md", "README.md"):
        path = os.path.join(root, name)
        if os.path.exists(path):
            target = os.path.join(out_dir, name)
            shutil.copy2(path, target)
            records.append({"name": name, "bytes": os.path.getsize(path), "sha256": sha256_file(path)})
    for sub in ("scripts", "bin"):
        src = os.path.join(root, sub)
        if not os.path.isdir(src):
            continue
        dest_dir = os.path.join(out_dir, sub)
        os.makedirs(dest_dir, exist_ok=True)
        for name in sorted(os.listdir(src)):
            path = os.path.join(src, name)
            if not os.path.isfile(path):
                continue
            # Copy, do not only hash: a backup that records a hash but not the bytes cannot restore.
            shutil.copy2(path, os.path.join(dest_dir, name))
            records.append({"name": f"{sub}/{name}", "bytes": os.path.getsize(path), "sha256": sha256_file(path)})
    return records


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out-root", required=True)
    ap.add_argument("--run-dir", required=True, help="P4 run dir used as the switch candidate")
    args = ap.parse_args()

    os.makedirs(args.out_root, exist_ok=True)
    started = datetime.now(CST)
    backup_dir = os.path.join(args.out_root, "backup-" + started.strftime("%Y%m%d-%H%M%S"))

    checks = {}

    # 1. Snapshot the current production state so rollback is a restore, not a guess.
    checks["backup"] = {"ok": False}
    try:
        records = snapshot(PIPELINE, backup_dir)
        checks["backup"] = {"ok": len(records) > 0, "dir": backup_dir, "files": records}
    except Exception as error:
        checks["backup"] = {"ok": False, "error": str(error)}

    # 2. Validate the candidate artifacts before touching production.
    candidate = {
        "daily": os.path.join(args.run_dir, "daily.md"),
        "research": os.path.join(args.run_dir, "research.md"),
        "verified": os.path.join(args.run_dir, "verified_items.json"),
    }
    present = {name: os.path.exists(path) for name, path in candidate.items()}
    checks["candidate"] = {"ok": all(present.values()), "files": present}

    # 3. Lint both reports from the candidate run.
    lint_results = {}
    for kind, path in (("daily", candidate["daily"]), ("research", candidate["research"])):
        if os.path.exists(path):
            proc = subprocess.run([sys.executable, os.path.join(TOOLS, "lint_report.py"),
                                   "--report", path, "--kind", kind, "--json"],
                                  capture_output=True, text=True)
            try:
                lint_results[kind] = json.loads(proc.stdout)
            except Exception:
                lint_results[kind] = {"ok": False, "raw": (proc.stdout + proc.stderr)[-400:]}
    # `ran` names the reports lint actually saw. Without it a path failure and a
    # real lint failure look identical in the manifest — which is exactly how the
    # broken `tools/` path went unnoticed.
    checks["lint"] = {
        "ok": bool(lint_results) and len(lint_results) == 2 and all(v.get("ok") for v in lint_results.values()),
        "ran": sorted(lint_results.keys()),
        "detail": lint_results,
    }

    # 4. Rollback drill: restore from the snapshot into a scratch dir and compare hashes.
    rollback_dir = os.path.join(args.out_root, "rollback-drill")
    checks["rollback"] = {"ok": False}
    try:
        shutil.rmtree(rollback_dir, ignore_errors=True)
        shutil.copytree(backup_dir, rollback_dir)
        mismatched = []
        for record in checks["backup"].get("files", []):
            name = record["name"]
            restored = os.path.join(rollback_dir, name)
            if not os.path.exists(restored):
                mismatched.append({"name": name, "reason": "missing"})
                continue
            if sha256_file(restored) != record["sha256"]:
                mismatched.append({"name": name, "reason": "hash_mismatch"})
        checks["rollback"] = {"ok": not mismatched, "mismatched": mismatched, "dir": rollback_dir}
    except Exception as error:
        checks["rollback"] = {"ok": False, "error": str(error)}

    # 5. Dedup baseline must be readable before the first production run.
    dedup_path = os.path.join(PIPELINE, "data/news-pipeline/cache.json")
    checks["dedup"] = {"ok": False}
    if os.path.exists(dedup_path):
        try:
            cache = json.load(open(dedup_path, encoding="utf-8"))
            dates = cache.get("dates") or {}
            checks["dedup"] = {
                "ok": len(dates) > 0,
                "path": dedup_path,
                "dates": len(dates),
                "items": len(cache.get("items") or []),
                "latest": max(dates.keys()) if dates else None,
            }
        except Exception as error:
            checks["dedup"] = {"ok": False, "error": str(error)}

    # 6. Feishu delivery is a real side effect: report readiness only, never send here.
    state_path = feishu_state()
    checks["feishu"] = {"ok": False, "sent": False}
    if os.path.exists(state_path):
        try:
            state = json.load(open(state_path, encoding="utf-8"))
            home = state.get("homeChatId") or (state.get("chatSessions") or [{}])[0].get("chatId")
            checks["feishu"] = {
                "ok": bool(state.get("appId") and state.get("appSecret") and home),
                "sent": False,
                "homeChatMasked": (home[:6] + "..." ) if home else None,
                "note": "delivery requires explicit user authorisation; nothing was sent",
            }
        except Exception as error:
            checks["feishu"] = {"ok": False, "error": str(error)}

    elapsed = (datetime.now(CST) - started).total_seconds()
    blocking = [name for name, value in checks.items() if not value.get("ok")]
    manifest = {
        "generated_at": datetime.now(CST).isoformat(timespec="seconds"),
        "mode": "p5_switch_rollback_drill",
        "run_dir": args.run_dir,
        "elapsed_sec": round(elapsed, 2),
        "checks": checks,
        "blocking": blocking,
        "switch_ready": not blocking,
        "feishu_sent": False,
    }
    out = os.path.join(args.out_root, "p5-manifest.json")
    json.dump(manifest, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps({k: manifest[k] for k in ("switch_ready", "blocking", "elapsed_sec", "feishu_sent")}, ensure_ascii=False))
    return 0 if manifest["switch_ready"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
