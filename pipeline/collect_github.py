#!/usr/bin/env python3
"""Collect GitHub-native releases and arXiv companion repositories as candidates.

Why this exists: a collector that only has web search sees GitHub through search
aggregators. ``site:github.com`` returns issue threads, mirrors and SEO pages,
never the release object itself, so the GitHub channel produced noise and no
entries. The REST API returns the release's own title, tag, publish time and
body — a first-hand source the report can cite.

Offline testability: ``--fixture`` replaces HTTP with a JSON map so the parser,
window filter and candidate shape are covered without network access.

Output shape matches the collectors' ``candidates_en.json`` so the file can be
merged directly: ``{run_id, lang, generated_at, window_days, candidates,
source_health, stats}``.
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone

API = "https://api.github.com"
CN_TZ = timezone(timedelta(hours=8))

def read_stdin_token(stream=None):
    """Read the token from stdin, never from argv or disk."""
    import sys as _sys
    handle = stream or _sys.stdin
    try:
        if handle is None or handle.isatty():
            return ""
        return (handle.readline() or "").strip()
    except Exception:
        return ""


def parse_day(text):
    try:
        return datetime.strptime((text or "")[:10], "%Y-%m-%d").date()
    except Exception:
        return None


def iso_cn(text):
    """GitHub returns UTC ``...Z``; the report window is Asia/Shanghai."""
    if not text:
        return ""
    try:
        dt = datetime.strptime(text, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    except ValueError:
        return ""
    return dt.astimezone(CN_TZ).isoformat()


def http_json(url, token, fixture):
    if fixture is not None:
        return fixture
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "dti-collect-github",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))

def describe_http_error(exc):
    """Classify an outbound failure so the report can say *why* it is empty."""
    code = getattr(exc, "code", None)
    reason = str(getattr(exc, "reason", None) or exc)
    body = ""
    try:
        body = exc.read().decode("utf-8", "replace") if hasattr(exc, "read") else ""
    except Exception:
        body = ""
    message = body.strip()
    try:
        message = str(json.loads(body).get("message") or message)
    except Exception:
        pass
    blob = (message + " " + reason).lower()
    if code == 403 and "rate limit" in blob:
        return "rate_limited", "HTTP 403 限流（匿名配额已用尽）：" + (message or reason)[:200]
    if code == 401:
        return "unauthorized", "HTTP 401 token 无效或已过期：" + (message or reason)[:200]
    if code == 403:
        return "forbidden", "HTTP 403 被拒绝（token 权限不足或 IP 被限）：" + (message or reason)[:200]
    return "http_error", ("HTTP " + str(code) if code else "网络错误") + "：" + (message or reason)[:200]


class Budget:
    def __init__(self, limit):
        self.limit = limit
        self.used = 0

    def take(self):
        if self.used >= self.limit:
            return False
        self.used += 1
        return True


def release_candidate(repo, release, run_id, index, query):
    tag = release.get("tag_name") or release.get("name") or ""
    name = release.get("name") or tag
    body = re.sub(r"\s+", " ", release.get("body") or "").strip()
    published = iso_cn(release.get("published_at") or release.get("created_at"))
    return {
        "candidate_id": "gh-" + str(index).zfill(4),
        "title": repo + " 发布 " + (name or tag),
        "summary": (body or name)[:400],
        "snippet": (body or name)[:400],
        "url": release.get("html_url") or ("https://github.com/" + repo + "/releases"),
        "source": "GitHub " + repo,
        "source_name": "GitHub",
        "source_tier": "official",
        "published_at": published,
        "event_date": published[:10],
        "published_at_confidence": "high" if published else "low",
        "lang": "en",
        "query": query,
        "fetched_at": datetime.now(CN_TZ).isoformat(),
        "uncertainty": "low",
        "primary_url": release.get("html_url") or ("https://github.com/" + repo + "/releases"),
    }


def repo_candidate(repo, info, run_id, index, query, why):
    published = iso_cn(info.get("pushed_at") or info.get("updated_at"))
    desc = re.sub(r"\s+", " ", info.get("description") or "").strip()
    return {
        "candidate_id": "gh-" + str(index).zfill(4),
        "title": repo + ("：" + desc if desc else "（" + why + "）"),
        "summary": (desc or why)[:400],
        "snippet": (desc or why)[:400],
        "url": info.get("html_url") or ("https://github.com/" + repo),
        "source": "GitHub " + repo,
        "source_name": "GitHub",
        "source_tier": "official",
        "published_at": published,
        "event_date": published[:10],
        "published_at_confidence": "low",
        "lang": "en",
        "query": query,
        "fetched_at": datetime.now(CN_TZ).isoformat(),
        "uncertainty": "low",
        "primary_url": info.get("html_url") or ("https://github.com/" + repo),
    }


def main():
    ap = argparse.ArgumentParser(description="Collect GitHub releases and arXiv companion repos")
    ap.add_argument("--run-id", default="")
    ap.add_argument("--repos", default="", help="comma separated owner/repo to watch")
    ap.add_argument("--topics", default="", help="comma separated topics to search")
    ap.add_argument("--paper", action="append", default=[], help="paper title to find companion code for")
    ap.add_argument("--window-days", type=int, default=2)
    ap.add_argument("--today", default="", help="override today for tests")
    ap.add_argument("--token", default="", help="GitHub token; falls back to GITHUB_TOKEN")
    ap.add_argument("--token-stdin", action="store_true",
                    help="read the token from stdin's first line; never argv, never disk")
    ap.add_argument("--max-requests", type=int, default=0)
    ap.add_argument("--out", default="")
    ap.add_argument("--fixture", default="", help="offline JSON responses for tests")
    args = ap.parse_args()

    token = args.token or os.environ.get("GITHUB_TOKEN", "")
    if args.token_stdin:
        stdin_token = read_stdin_token()
        if stdin_token:
            token = stdin_token
    budget = Budget(args.max_requests or (20 if token else 8))
    today = parse_day(args.today) if args.today else datetime.now(CN_TZ).date()
    if today is None:
        raise SystemExit("invalid --today")
    start = today - timedelta(days=args.window_days)
    start_iso = start.isoformat()

    fixture = None
    if args.fixture:
        fixture = json.load(open(args.fixture, encoding="utf-8"))

    run_id = args.run_id or "github-" + today.isoformat()
    candidates = []
    health = []

    def add(cand):
        candidates.append(cand)

    # 1) Watched repositories: the release object is the first-hand artifact.
    releases_fixture = (fixture or {}).get("releases", {})
    repo_count = 0
    for repo in [r.strip() for r in args.repos.split(",") if r.strip()]:
        if not budget.take():
            break
        try:
            data = http_json(API + "/repos/" + repo + "/releases?per_page=5", token,
                             releases_fixture.get(repo) if fixture is not None else None)
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError) as exc:
            reason, detail = describe_http_error(exc)
            health.append({"name": "GitHub " + repo, "status": "fail", "count": 0,
                           "error": detail, "reason": reason, "authenticated": bool(token)})
            continue
        seen = 0
        for release in data if isinstance(data, list) else []:
            day = parse_day(release.get("published_at") or release.get("created_at"))
            if day is None or day < start or day > today:
                continue
            add(release_candidate(repo, release, run_id, len(candidates) + 1, "releases " + repo))
            seen += 1
            if seen >= 5:
                break
        repo_count += 1
        health.append({"name": "GitHub " + repo, "status": "ok", "count": seen})

    # 2) Topic search: new repositories that started shipping in the window.
    repo_fixture = (fixture or {}).get("repositories", {})
    for topic in [t.strip() for t in args.topics.split(",") if t.strip()]:
        if not budget.take():
            break
        query = "topic:" + topic + " pushed:>" + start_iso
        url = API + "/search/repositories?q=" + urllib.parse.quote(query) + "&sort=updated&per_page=5"
        try:
            data = http_json(url, token, repo_fixture.get(topic) if fixture is not None else None)
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError) as exc:
            reason, detail = describe_http_error(exc)
            health.append({"name": "GitHub topic " + topic, "status": "fail", "count": 0,
                           "error": detail, "reason": reason, "authenticated": bool(token)})
            continue
        items = data.get("items", []) if isinstance(data, dict) else []
        seen = 0
        for info in items[:5]:
            full = info.get("full_name") or ""
            if not full:
                continue
            pushed = parse_day(info.get("pushed_at") or info.get("updated_at"))
            if pushed is not None and (pushed < start or pushed > today):
                continue
            add(repo_candidate(full, info, run_id, len(candidates) + 1, query, "topic:" + topic))
            seen += 1
        health.append({"name": "GitHub topic " + topic, "status": "ok", "count": seen})

    # 3) arXiv companion code: the paper itself is not proof of a runnable
    #    release; the repository is. Search by the paper's own title.
    paper_fixture = (fixture or {}).get("papers", {})
    for paper in args.paper:
        if not budget.take():
            break
        query = '"' + paper + '"'
        url = API + "/search/repositories?q=" + urllib.parse.quote(query) + "&per_page=3"
        try:
            data = http_json(url, token, paper_fixture.get(paper) if fixture is not None else None)
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError) as exc:
            reason, detail = describe_http_error(exc)
            health.append({"name": "GitHub paper " + paper, "status": "fail", "count": 0,
                           "error": detail, "reason": reason, "authenticated": bool(token)})
            continue
        items = data.get("items", []) if isinstance(data, dict) else []
        for info in items[:3]:
            full = info.get("full_name") or ""
            if not full:
                continue
            pushed = parse_day(info.get("pushed_at") or info.get("updated_at"))
            if pushed is not None and (pushed < start or pushed > today):
                continue
            add(repo_candidate(full, info, run_id, len(candidates) + 1, query, "paper:" + paper))
        health.append({"name": "GitHub paper " + paper, "status": "ok", "count": len(items[:3])})

    result = {
        "run_id": run_id,
        "lang": "en",
        "generated_at": datetime.now(CN_TZ).isoformat(),
        "window_days": args.window_days,
        "window_note": "GitHub release / repository 时间窗 " + start_iso + " 至 " + today.isoformat(),
        "candidates": candidates,
        "source_health": health or [{"name": "GitHub REST", "status": "skip", "count": 0,
                                     "error": "no repos/topics/papers given"}],
        "stats": {"requests": budget.used, "candidates": len(candidates), "repos": repo_count},
    }
    text = json.dumps(result, ensure_ascii=False, indent=2)
    if args.out:
        os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(text + "\n")
    print(json.dumps({"ok": True, "out": args.out, "stats": result["stats"]}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
