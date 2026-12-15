#!/usr/bin/env python3
"""Measure real token usage for a DTI run from DSH session logs.

DSH records usage on assistant/message events inside compressed session logs.
This script scans session files, selects those that mention the given run
marker, and sums input/output/cache tokens per assistant turn so the P4
"token <= 2.5x" gate can be evaluated on measured numbers instead of guesses.
"""
import argparse
import glob
import json
import os
import subprocess
import sys

from dti_paths import sessions_root

DEFAULT_BASE = sessions_root()


def decompress(path):
    try:
        proc = subprocess.run(["zstd", "-dc", path], capture_output=True, text=True, timeout=60)
        return proc.stdout if proc.returncode == 0 else ""
    except Exception:
        return ""


def iter_usage(text):
    for line in text.splitlines():
        if '"usage"' not in line:
            continue
        try:
            event = json.loads(line)
        except Exception:
            continue
        data = event.get("data") or {}
        message = data.get("message") or {}
        # DSH writes usage at data.usage; older logs may nest it under data.message.usage.
        usage = data.get("usage") or message.get("usage") or event.get("usage")
        if not isinstance(usage, dict) or not usage:
            continue
        yield {
            "type": event.get("type", ""),
            "turn": data.get("turn"),
            "step": data.get("step"),
            "input": int(usage.get("inputTokens") or 0),
            "output": int(usage.get("outputTokens") or 0),
            "cacheRead": int(usage.get("cacheReadTokens") or 0),
            "cacheWrite": int(usage.get("cacheWriteTokens") or 0),
            "total": int(usage.get("totalTokens") or 0),
        }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--marker", default="dti", help="substring that identifies the run's sessions")
    ap.add_argument("--base", default=DEFAULT_BASE)
    ap.add_argument("--out", required=True)
    ap.add_argument("--baseline", type=float, default=0.0, help="legacy single-agent token baseline")
    ap.add_argument("--ratio-limit", type=float, default=2.5)
    args = ap.parse_args()

    sessions = []
    for path in glob.glob(os.path.join(args.base, "*", "*", "session.v4.jsonl.zstd")):
        text = decompress(path)
        if not text:
            continue
        if args.marker and args.marker.lower() not in text.lower():
            continue
        records = list(iter_usage(text))
        if not records:
            continue
        sessions.append({
            "path": os.path.relpath(path, args.base),
            "usage_events": len(records),
            "input": sum(r["input"] for r in records),
            "output": sum(r["output"] for r in records),
            "cacheRead": sum(r["cacheRead"] for r in records),
            "cacheWrite": sum(r["cacheWrite"] for r in records),
            "total": sum(r["total"] for r in records),
        })

    total = sum(s["total"] for s in sessions)
    billed = sum(s["input"] + s["output"] for s in sessions)
    result = {
        "marker": args.marker,
        "sessions": len(sessions),
        "usage_events": sum(s["usage_events"] for s in sessions),
        "input_tokens": sum(s["input"] for s in sessions),
        "output_tokens": sum(s["output"] for s in sessions),
        "cache_read_tokens": sum(s["cacheRead"] for s in sessions),
        "total_tokens": total,
        "billed_tokens": billed,
        "baseline_tokens": args.baseline or None,
        "ratio": round(total / args.baseline, 3) if args.baseline else None,
        "ratio_limit": args.ratio_limit,
        "within_limit": (total / args.baseline <= args.ratio_limit) if args.baseline else None,
        "detail": sessions,
    }
    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    json.dump(result, open(args.out, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    print(json.dumps({k: result[k] for k in ("sessions", "usage_events", "total_tokens", "billed_tokens", "baseline_tokens", "ratio", "within_limit")}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
