#!/usr/bin/env python3
"""Verify digital-twin news candidates: dedup, date window, source grade, closed stats.

Three dedup verdicts, not two:

  dup    high-confidence duplicate, dropped automatically;
  near   one shared entity or a close headline, kept but listed for review;
  keep   nothing matched.

The third bucket is the point. A run reported the script dropping seven items it
should have kept and missing eight events published earlier the same day. Both
came from the same weakness: a single crude rule producing a confident verdict.
The rules here need two independent signals before they drop anything, and the
rest is surfaced instead of guessed.

History comes from two places: report headlines dated inside the window, and the
dedup database. Reading headlines by filename order used to take
`operation-log.md` and a weekly note ahead of the day's own daily, so the newest
publish was never compared at all.
"""
import argparse
import hashlib
import html
import json
import os
import re
import sys
from datetime import datetime, timedelta

# Chinese name -> English name for entities the collectors see in both languages.
# Kept for the old behaviour of matching across scripts; the alias table below
# generalizes it.
ENTITY_MAP = {
    "至简动力": "Simplexity", "傲意": "OYMotion", "大晓": "ACE",
    "自变量": "X Square", "星动纪元": "Robot Era", "银河通用": "Galbot",
    "逐际动力": "LimX", "松延": "Noetix", "宇树": "Unitree", "智元": "AGIBOT",
}

# Concept groups: every spelling in one group names the same thing, so a
# Chinese and an English headline about one event share a concept instead of
# sharing nothing. Extend with --aliases or by editing entity_aliases.json.
DEFAULT_ALIASES = {
    "rapidus": ["rapidus"],
    "horizon-robotics": ["地平线", "horizon robotics"],
    "faraday-future": ["faraday future", "ffr", "贾跃亭"],
    "eu": ["欧盟", "european commission", "european union"],
    "digital-product-passport": ["数字产品护照", "digital product passport"],
    "hwm-0": ["hwm-0", "hwm 0"],
    "unitree": ["宇树", "unitree"],
    "agibot": ["智元", "agibot"],
    "galbot": ["银河通用", "galbot"],
    "robot-era": ["星动纪元", "robot era"],
    "limx": ["逐际动力", "limx"],
    "noetix": ["松延", "noetix"],
    "oymotion": ["傲意", "oymotion"],
    "simplexity": ["至简动力", "simplexity"],
    "x-square": ["自变量", "x square"],
    "ace-robotics": ["大晓", "ace robotics"],
    "sensenova": ["sensenova", "商汤"],
    "nvidia": ["英伟达", "nvidia"],
    "omniverse": ["omniverse"],
    "synopsys": ["synopsys", "新思科技", "新思"],
    "siemens": ["西门子", "siemens"],
    "vfan": ["维泛"],
    "ricoh": ["理光", "ricoh"],
    "noble-machines": ["noble machines", "noble"],
    "dream": ["rapidus dream", "dream 平台"],
    "kairos": ["kairos"],
    # Entities that recur in the digital-twin / physical-AI beat. A Chinese and
    # an English headline about one event usually share only one of these, so
    # the cross-language pairing below accepts one shared concept when the
    # publication dates are close.
    "zainar": ["zainar"],
    "worldrender": ["worldrender", "world render"],
    "tencent-arc": ["腾讯 arc", "tencent arc", "tencent arc lab"],
    "serve-robotics": ["serve robotics"],
    "xpeng": ["小鹏", "xpeng"],
    "nscale": ["nscale"],
    "world-labs": ["world labs", "world labs atlas"],
    "spatialrt": ["spatialrt", "spatial rt"],
    "physcoder": ["physcoder"],
    "donk": ["donk"],
    "siemens-cortex": ["cortex industrial", "corteX-industrial", "工业 copilot"],
    "nvidia-omniverse": ["omniverse", "英伟达 omniverse"],
    "physical-ai": ["物理 ai", "physical ai"],
}

A_HINTS = ["官方", "官网", "blog", "arxiv", "论文", "政府", "监管", "交易所", "university", "institute", "lab"]
B_HINTS = ["reuters", "bloomberg", "techcrunch", "forbes", "fortune", "36kr", "机器人大讲堂", "天津日报", "金融界", "智东西", "投中网", "东方财富", "新浪", "搜狐", "cnn", "yahoo", "streetinsider", "thepaper"]

CJK = r"\u4e00-\u9fff"


def norm_title(text):
    text = html.unescape(text or "").lower()
    text = re.sub(r"[\s\u3000]+", "", text)
    return re.sub(r"[^0-9a-z" + CJK + r"]+", "", text)


def norm_url(url):
    """Strip scheme, leading ``www.``, query, fragment and trailing slash.

    ``www.`` mattered: the same SCMP article stored with and without it missed
    the exact-URL check and only fell out through a cruder entity rule.
    """
    url = (url or "").strip().lower()
    url = re.sub(r"^https?://", "", url)
    url = re.sub(r"^www\.", "", url)
    url = re.sub(r"[?#].*$", "", url)
    return url.rstrip("/")


def tokenize(text):
    """ASCII words plus CJK bigrams: enough to compare headlines without a model."""
    low = html.unescape(text or "").lower()
    out = set()
    for word in re.findall(r"[a-z0-9][a-z0-9._-]*[a-z0-9]|[a-z0-9]", low):
        if len(word) >= 2:
            out.add(word)
    for run in re.findall("[" + CJK + "]+", low):
        for i in range(len(run) - 1):
            out.add(run[i:i + 2])
    return out


def numbers(text):
    """Money and percentage anchors, normalised to a base unit.

    Cross-language headlines rarely share tokens, but they do share the number:
    "7600 万欧元" and "€76M" both become ``76000000:EUR``. Bare years are
    dropped — every headline in a daily carries the same year, so keeping them
    would pair every Chinese item with every English one.
    """
    low = html.unescape(text or "").lower()
    out = set()
    unit_mult = {"亿": 1e8, "万": 1e4, "million": 1e6, "billion": 1e9, "bn": 1e9, "m": 1e6, "k": 1e3}
    currency = {"美元": "USD", "欧元": "EUR", "元": "CNY", "usd": "USD", "eur": "EUR", "cny": "CNY", "rmb": "CNY", "yuan": "CNY", "$": "USD", "€": "EUR", "¥": "CNY"}
    pattern = re.compile(
        r"([€$¥])\s*(\d+(?:\.\d+)?)\s*(亿|万|million|billion|bn|m|k)?"
        r"|(\d+(?:\.\d+)?)\s*(亿|万|million|billion|bn|m|k)?\s*(美元|欧元|元|usd|eur|cny|rmb|yuan)"
        r"|(\d+(?:\.\d+)?)\s*%"
    )
    for match in pattern.finditer(low):
        if match.group(3) is not None:  # €76M / $1.9B
            value = float(match.group(2)) * unit_mult.get(match.group(3), 1)
            out.add("%.0f:%s" % (value, currency.get(match.group(1), "")))
        elif match.group(6) is not None:  # 7600 万欧元
            value = float(match.group(4)) * unit_mult.get(match.group(5), 1)
            out.add("%.0f:%s" % (value, currency.get(match.group(6), "")))
        elif match.group(7) is not None:  # 88.5%
            out.add("%.1f:%%" % float(match.group(7)))
    return out


def concepts(text, aliases):
    """Canonical ids named by ``text``; a name in either language gives the same id."""
    low = html.unescape(text or "").lower()
    found = set()
    for cid, forms in aliases.items():
        for form in forms:
            if re.search(r"[a-z]", form):
                # An ASCII form may appear in the plural: "digital product
                # passports" is the same concept as the singular alias.
                if re.search(r"(?<![a-z0-9])" + re.escape(form) + r"(?:s|es)?(?![a-z0-9])", low):
                    found.add(cid)
                    break
            elif form in low:
                found.add(cid)
                break
    return found


def default_aliases_path():
    """The alias table shipped beside this script, when it exists."""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "entity_aliases.json")
    return path if os.path.isfile(path) else ""


def build_aliases(path):
    """Default groups plus ENTITY_MAP, optionally extended by a JSON file."""
    aliases = {cid: list(forms) for cid, forms in DEFAULT_ALIASES.items()}
    for cn, en in ENTITY_MAP.items():
        key = en.lower().replace(" ", "-")
        forms = aliases.setdefault(key, [])
        for form in (cn, en):
            if form not in forms:
                forms.append(form)
    if path and os.path.isfile(path):
        extra = json.load(open(path, encoding="utf-8"))
        if isinstance(extra, dict):
            for cid, forms in extra.items():
                if isinstance(forms, list) and forms:
                    aliases.setdefault(cid, [])
                    for form in forms:
                        if isinstance(form, str) and form not in aliases[cid]:
                            aliases[cid].append(form)
    return aliases


def parse_date(text):
    text = (text or "").strip()
    if not text:
        return None
    for fmt in ("%Y-%m-%d", "%Y/%m/%d", "%Y-%m-%dT%H:%M:%S", "%a, %d %b %Y %H:%M:%S %z"):
        try:
            return datetime.strptime(text[:25], fmt).date()
        except Exception:
            continue
    m = re.search(r"(\d{4})[-/](\d{2})[-/](\d{2})", text)
    if m:
        try:
            return datetime(int(m.group(1)), int(m.group(2)), int(m.group(3))).date()
        except Exception:
            return None
    return None


def day_of(text):
    """Date part of an ISO timestamp, or None."""
    try:
        return datetime.strptime((text or "")[:10], "%Y-%m-%d").date()
    except Exception:
        return None


def source_grade(source):
    low = (source or "").lower()
    if any(h in low for h in A_HINTS):
        return "A"
    if any(h in low for h in B_HINTS):
        return "B"
    return "C"


def load_items(path, lang, batch=""):
    data = json.load(open(path, encoding="utf-8"))
    # Collectors write `{run_id, lang, window, candidates: [...]}`; older runs and
    # hand-built fixtures used a bare list or an `items` key. Read all three so a
    # schema change can never make this script report a closed-but-empty result.
    if isinstance(data, dict):
        raw = data.get("candidates")
        if raw is None:
            raw = data.get("items")
        if raw is None:
            raise SystemExit(
                "no candidate array in " + path + ": expected a `candidates` or `items` list, got keys "
                + ", ".join(sorted(data.keys()))
            )
    else:
        raw = data
    items = []
    for i, item in enumerate(raw, 1):
        if not isinstance(item, dict):
            continue
        # Supplement batches used `first_publish_at`; main batches used
        # `published_at`. Accept both so a field rename cannot turn a dated
        # candidate into `missing_date`.
        published = item.get("published_at") or item.get("first_publish_at") or item.get("event_date") or ""
        items.append({
            "candidate_id": item.get("candidate_id") or (lang + "-" + str(i).zfill(4)),
            "title": item.get("title", ""),
            "url": item.get("url") or item.get("first_publish_url", ""),
            "source": item.get("source") or item.get("source_name", ""),
            "published_at": published,
            "first_publish_at": item.get("first_publish_at", ""),
            "first_publish_url": item.get("first_publish_url", ""),
            "first_publish_evidence": item.get("first_publish_evidence", ""),
            "published_at_confidence": item.get("published_at_confidence", ""),
            "lang": item.get("lang", lang),
            "snippet": item.get("snippet", ""),
            "batch": batch,
        })
    return items


def infer_lang(path):
    """Language of a candidate file, from its name, for ids and cross-lang pairs."""
    low = os.path.basename(path).lower()
    if "candidates_en" in low or low.endswith("_en.json"):
        return "en"
    return "cn"


def batch_label(path, data):
    if isinstance(data, dict) and data.get("batch_id"):
        return str(data["batch_id"])
    stem = os.path.splitext(os.path.basename(path))[0]
    return stem[len("candidates_"):] if stem.startswith("candidates_") else stem


def load_batches(paths):
    """Load every candidate file, preserving batch order and closure units."""
    items = []
    batches = []
    seen = set()
    for path in paths:
        data = json.load(open(path, encoding="utf-8"))
        label = batch_label(path, data)
        loaded = load_items(path, infer_lang(path), label)
        for item in loaded:
            key = item["candidate_id"]
            if key in seen:
                raise SystemExit("duplicate candidate_id across batches: " + key)
            seen.add(key)
        items.extend(loaded)
        batches.append({"batch": label, "file": path, "raw": len(loaded)})
    return items, batches


def load_decisions(path):
    if not path or not os.path.isfile(path):
        return {"overrides": {}, "background": []}
    data = json.load(open(path, encoding="utf-8"))
    if not isinstance(data, dict):
        raise SystemExit("decisions must be a JSON object")
    overrides = data.get("overrides") or {}
    if not isinstance(overrides, dict):
        raise SystemExit("decisions.overrides must be an object keyed by candidate_id")
    background = data.get("background") or []
    return {"overrides": overrides, "background": background if isinstance(background, list) else []}


def recompute_stats(items):
    """Derive stats from final verdicts so overrides cannot break closure."""
    stats = {"raw": len(items), "dup": 0, "out_of_window": 0, "ineligible": 0,
             "eligible": 0, "selected": 0, "near_dup": 0, "cross_lang": 0}
    for item in items:
        reason = item.get("reason", "")
        if item.get("verdict") == "keep":
            stats["eligible"] += 1
            stats["selected"] += 1
        elif reason.startswith("dup"):
            stats["dup"] += 1
        elif reason == "out_of_window":
            stats["out_of_window"] += 1
        else:
            stats["ineligible"] += 1
        if item.get("verdict") == "keep" and reason.startswith("near"):
            stats["near_dup"] += 1
    return stats


def apply_decisions(item, decision, background):
    """Apply one reviewer decision without recomputing dedup or window rules."""
    decision = decision if isinstance(decision, dict) else {}
    if decision.get("first_published_at"):
        item["first_published_at"] = decision["first_published_at"]
        item["published_at"] = decision["first_published_at"]
        item["first_seen"] = decision["first_published_at"][:10]
    if decision.get("first_published_url"):
        item["first_published_url"] = decision["first_published_url"]
    for field in ("source_grade", "evidence_level", "verification_note", "dedup_against", "category"):
        if decision.get(field) is not None:
            item[field] = decision[field]
    if decision.get("background") or item.get("candidate_id") in background:
        item["background"] = True
        if decision.get("background_reason"):
            item["background_reason"] = decision["background_reason"]
    reason = decision.get("reason")
    verdict = decision.get("verdict")
    if reason:
        item["reason"] = reason
        if not verdict:
            verdict = "drop" if reason.startswith(("dup", "out_of_window", "missing_", "ineligible")) else "keep"
    if verdict in ("keep", "drop"):
        item["verdict"] = verdict
    if item.get("verdict") == "keep" and item.get("reason", "").startswith(("dup", "out_of_window", "missing_", "ineligible")):
        item["reason"] = "eligible"
    if item.get("verdict") == "drop" and item.get("reason") in ("eligible", "near_duplicate"):
        item["reason"] = "manual_drop"
    return item


def entry_of(raw, origin, aliases):
    return {
        "title": raw,
        "origin": origin,
        "norm": norm_title(raw),
        "tokens": tokenize(raw),
        "concepts": concepts(raw, aliases),
    }


def load_dedup(path, aliases):
    data = json.load(open(path, encoding="utf-8"))
    entries = []
    urls = set(norm_url(u) for u in data.get("urls", []) if isinstance(u, str))
    def add(title):
        if not isinstance(title, str):
            return
        entry = entry_of(title, "dedup-db", aliases)
        # A one-token title is a section label or SEO page, not an event
        # headline. "Digital이란..." and Thai travel pages matched every
        # candidate that shared that single token.
        if len(entry["tokens"]) < 2:
            return
        entries.append(entry)

    for title in data.get("items", []):
        add(title)
    for values in data.get("dates", {}).values():
        if isinstance(values, list):
            for title in values:
                add(title)
    return entries, urls


def report_date(name, path):
    """Date a report file belongs to: from its name, else its mtime."""
    m = re.search(r"(\d{4})-(\d{2})-(\d{2})", name)
    if m:
        try:
            return datetime(int(m.group(1)), int(m.group(2)), int(m.group(3))).date()
        except Exception:
            pass
    m = re.search(r"(\d{4})-W(\d{2})", name)
    if m:
        try:
            return datetime.fromisocalendar(int(m.group(1)), int(m.group(2)), 1).date()
        except Exception:
            pass
    try:
        return datetime.fromtimestamp(os.path.getmtime(path)).date()
    except Exception:
        return None


def load_report_entries(reports_dir, start, today, aliases):
    """Every headline from every report dated inside the window.

    Selection used to be "three newest filenames", which is not newsrecency:
    `operation-log.md` and `policy-daily-2026-W50.md` sort ahead of the date
    prefix, so the day's own daily was skipped. Date comes from the filename and
    the window decides membership, so widening the window widens the history.
    """
    entries = []
    if not reports_dir or not os.path.isdir(reports_dir):
        return entries
    for name in sorted(os.listdir(reports_dir)):
        if not name.endswith(".md"):
            continue
        path = os.path.join(reports_dir, name)
        day = report_date(name, path)
        if day is None or day < start or day > today:
            continue
        try:
            lines = open(path, encoding="utf-8", errors="ignore").read().splitlines()
        except Exception:
            continue
        for line in lines:
            if line.startswith("### "):
                raw = re.sub(r"^###\s*\d+\.\s*", "", line.strip())
                entries.append(entry_of(raw, name, aliases))
    return entries


def similarity(cand_tokens, entry_tokens):
    """Return (overlap, jaccard, containment) for two token sets."""
    overlap = len(cand_tokens & entry_tokens)
    if overlap == 0:
        return 0, 0.0, 0.0
    union = len(cand_tokens | entry_tokens)
    smallest = min(len(cand_tokens), len(entry_tokens)) or 1
    return overlap, overlap / union, overlap / smallest


def judge(cand, entries):
    """Classify one candidate: (verdict, reason, evidence) against the corpus.

    Dropping needs a second signal. One shared entity is not enough — that rule
    used to drop a fresh announcement because the same company appeared in an
    older headline, and a substring match on "ace" fired on "space" and "race".
    """
    best = None
    for entry in entries:
        shared = cand["concepts"] & entry["concepts"]
        overlap, jaccard, containment = similarity(cand["tokens"], entry["tokens"])
        # A cross-language pair shares no tokens at all; concepts are the only
        # signal there, so skipping zero-overlap entries would blind the rule.
        if overlap == 0 and not shared:
            continue
        score = 2.0 * len(shared) + 1.5 * jaccard + containment
        if best is None or score > best["score"]:
            best = {
                "score": score, "overlap": overlap, "jaccard": jaccard,
                "containment": containment, "shared": shared, "entry": entry,
            }
    if best is None:
        return "keep", "", None
    evidence = {"title": best["entry"]["title"], "origin": best["entry"]["origin"]}
    if best["entry"]["norm"] == cand["norm"]:
        return "dup", "dup_title", evidence
    if len(best["shared"]) >= 2:
        return "dup", "dup_entity_pair", evidence
    if best["overlap"] >= 4 and best["jaccard"] >= 0.55:
        return "dup", "dup_title_similar", evidence
    if len(best["shared"]) >= 1 and best["containment"] >= 0.55:
        return "dup", "dup_entity_similar", evidence
    # Not confident enough to drop: hand it to the reviewer with the evidence.
    # A single shared token used to be enough; on a 9k-title dedup DB that
    # produced dozens of Korean/Thai SEO false positives per run. Shared
    # entities still surface, but token-only matches now need two anchors.
    if len(best["shared"]) >= 1:
        return "near", "near_duplicate", evidence
    if best["overlap"] >= 3 and best["containment"] >= 0.70:
        return "near", "near_duplicate", evidence
    if best["overlap"] >= 2 and best["jaccard"] >= 0.45:
        return "near", "near_duplicate", evidence
    return "keep", "", None


def intra_run(reviewed, analysis):
    """Pair same-run items that report one event in two languages.

    Returns the pairs and marks the later item for review. The old rule needed
    two shared concepts, which a Chinese and an English headline about one event
    almost never have — the company is named once, in its own script, and
    nothing else overlaps. One shared concept is now enough when the two
    publication dates are within two days; two shared concepts, or a shared
    money/percentage anchor, pair them anywhere inside the window.
    """
    pairs = []
    for i, left in enumerate(reviewed):
        lana = analysis[left["candidate_id"]]
        for right in reviewed[i + 1:]:
            if left["lang"] == right["lang"]:
                continue
            rana = analysis[right["candidate_id"]]
            shared = sorted(lana["concepts"] & rana["concepts"])
            anchors = sorted(lana["numbers"] & rana["numbers"])
            lday, rday = day_of(lana["date"]), day_of(rana["date"])
            gap = abs((lday - rday).days) if lday is not None and rday is not None else None
            close = gap is not None and gap <= 2
            if not (len(shared) >= 2 or anchors or (shared and close)):
                continue
            left_is_en = left["lang"] == "en"
            pairs.append({
                "cn": right["candidate_id"] if left_is_en else left["candidate_id"],
                "en": left["candidate_id"] if left_is_en else right["candidate_id"],
                "shared": shared,
                "numbers": anchors,
                "date_gap_days": gap,
            })
            target = right if (rana["date"] or "") >= (lana["date"] or "") else left
            other = left if target is right else right
            if not target.get("near_against"):
                target["near_against"] = {"title": other["title"], "origin": "same-run-cross-lang"}
                target["near_reason"] = "near_in_run"
                target["cross_lang_of"] = other["candidate_id"]
    return pairs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run-dir", required=True)
    ap.add_argument("--candidates", action="append", default=[],
                    help="candidate JSON path; repeat for every batch")
    ap.add_argument("--dedup-db", required=True)
    ap.add_argument("--reports-dir", default="")
    ap.add_argument("--window-days", type=int, default=4)
    ap.add_argument("--today", default="")
    ap.add_argument("--out", default="")
    ap.add_argument("--aliases", default="")
    ap.add_argument("--decisions", default="", help="reviewer overrides JSON")
    args = ap.parse_args()

    today = parse_date(args.today) if args.today else datetime.now().date()
    if today is None:
        raise SystemExit("invalid --today")
    window_start = today - timedelta(days=args.window_days)

    aliases = build_aliases(args.aliases or default_aliases_path())
    paths = args.candidates or [
        os.path.join(args.run_dir, "candidates_cn.json"),
        os.path.join(args.run_dir, "candidates_en.json"),
    ]
    candidates, batch_meta = load_batches(paths)
    db_entries, known_urls = load_dedup(args.dedup_db, aliases)
    known_titles = set(entry["norm"] for entry in db_entries)
    report_entries = load_report_entries(args.reports_dir, window_start, today, aliases)
    known_titles |= set(entry["norm"] for entry in report_entries)
    corpus = db_entries + report_entries

    analysis = {}
    items = []
    for item in candidates:
        title = item["title"].strip()
        url = item["url"].strip()
        published = parse_date(item["published_at"])
        cand = {
            "title": title,
            "norm": norm_title(title),
            "tokens": tokenize(title),
            "concepts": concepts(title, aliases),
            "numbers": numbers(title),
            "date": published.isoformat() if published else "",
            "lang": item["lang"],
        }
        reason = ""
        evidence = None
        # Freshness decides first: an item outside the window is stale whatever
        # else it matches, and letting a "near duplicate" label win here would
        # count it as eligible and break the closure identity.
        if not title or not url or not item["source"]:
            reason = "missing_required_field"
        elif published is None:
            reason = "missing_date"
        elif published < window_start or published > today:
            reason = "out_of_window"
        elif cand["norm"] in known_titles:
            reason = "dup_title"
            evidence = {"title": "", "origin": "history"}
        elif norm_url(url) in known_urls:
            reason = "dup_url"
            evidence = {"title": "", "origin": "dedup-db"}
        else:
            verdict, reason, evidence = judge(cand, corpus)
            if verdict == "keep":
                reason = ""
            elif verdict == "near":
                reason = "near_duplicate"

        if reason in ("dup_title", "dup_url", "dup_entity_pair", "dup_title_similar", "dup_entity_similar"):
            verdict = "drop"
        elif reason == "out_of_window":
            verdict = "drop"
        elif reason and reason != "near_duplicate":
            verdict = "drop"
        else:
            verdict = "keep"

        record = {
            "candidate_id": item["candidate_id"],
            "title": title,
            "url": url,
            "source": item["source"],
            "published_at": item["published_at"],
            "first_publish_at": item["first_publish_at"],
            "first_publish_url": item["first_publish_url"],
            "first_publish_evidence": item["first_publish_evidence"],
            "published_at_confidence": item["published_at_confidence"],
            "lang": item["lang"],
            "batch": item["batch"],
            "verdict": verdict,
            "reason": reason or "eligible",
            "source_grade": source_grade(item["source"]),
            "first_seen": published.isoformat() if published else "",
            "dedup_key": hashlib.sha1((norm_title(title) + "|" + norm_url(url)).encode("utf-8")).hexdigest(),
        }
        analysis[item["candidate_id"]] = cand
        if evidence:
            key = "dup_against" if verdict == "drop" else "near_against"
            record[key] = evidence
        items.append(record)

    decisions = load_decisions(args.decisions)
    background = set(decisions["background"])
    for record in items:
        apply_decisions(record, decisions["overrides"].get(record["candidate_id"]), background)

    kept = [record for record in items if record["verdict"] == "keep"]
    cross_lang_pairs = intra_run(kept, analysis)
    for record in items:
        if record["verdict"] == "keep" and record.get("near_against") and record["reason"] == "eligible":
            record["reason"] = record.get("near_reason", "near_in_run")

    stats = recompute_stats(items)
    stats["cross_lang"] = len(cross_lang_pairs)
    batch_stats = []
    for meta in batch_meta:
        subset = [record for record in items if record["batch"] == meta["batch"]]
        stats_for_batch = recompute_stats(subset)
        ids = {record["candidate_id"] for record in subset}
        stats_for_batch["cross_lang"] = sum(
            1 for pair in cross_lang_pairs if pair["cn"] in ids and pair["en"] in ids
        )
        batch_stats.append({
            "batch": meta["batch"],
            "file": meta["file"],
            "raw": meta["raw"],
            "stats": stats_for_batch,
        })

    result = {
        "run_id": os.path.basename(os.path.abspath(args.run_dir)),
        "window": {"from": window_start.isoformat(), "to": today.isoformat()},
        "stats": stats,
        "batches": batch_stats,
        "cross_lang_pairs": cross_lang_pairs,
        "items": items,
    }
    out_path = args.out or os.path.join(args.run_dir, "verified_items.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=2)
        f.write("\n")

    # The companion report follows --out so a dry run into another directory
    # cannot overwrite the run's real verification_report.md.
    report_path = os.path.join(os.path.dirname(os.path.abspath(out_path)), "verification_report.md")
    with open(report_path, "w", encoding="utf-8") as f:
        f.write("# 候选验收报告\n\n")
        f.write("- run_id: " + result["run_id"] + "\n")
        f.write("- 窗口: " + result["window"]["from"] + " 至 " + result["window"]["to"] + "\n")
        f.write("- 历史语料: 去重库 " + str(len(db_entries)) + " 条 + 窗口内报告 " + str(len(report_entries)) + " 条\n")
        f.write("- 人工覆盖: " + str(len(decisions["overrides"])) + " 条\n\n")
        if batch_stats:
            f.write("## 分批次统计\n\n")
            f.write("| 批次 | 文件 | raw | dup | out_of_window | ineligible | eligible | 闭合 |\n|---|---|---|---|---|---|---|---|\n")
            for row in batch_stats:
                bs = row["stats"]
                closed = bs["raw"] == bs["dup"] + bs["out_of_window"] + bs["ineligible"] + bs["eligible"]
                f.write("| " + row["batch"] + " | " + os.path.basename(row["file"]) + " | "
                        + str(bs["raw"]) + " | " + str(bs["dup"]) + " | " + str(bs["out_of_window"]) + " | "
                        + str(bs["ineligible"]) + " | " + str(bs["eligible"]) + " | "
                        + ("是" if closed else "否") + " |\n")
            f.write("\n")
        f.write("| 指标 | 数量 |\n|---|---|\n")
        for key in ("raw", "dup", "out_of_window", "ineligible", "eligible", "selected", "near_dup", "cross_lang"):
            f.write("| " + key + " | " + str(stats[key]) + " |\n")
        f.write("\n统计闭合: " + ("是" if stats["raw"] == stats["dup"] + stats["out_of_window"] + stats["ineligible"] + stats["eligible"] else "否") + "\n")
        f.write("\n`near_dup` 是 eligible 的子集，不参与闭合：这些条目已保留，但请逐条复核。\n")
        if cross_lang_pairs:
            f.write("\n## 跨语言同事件配对（同一事件的中英双稿）\n\n")
            f.write("两条都在本轮保留；请用双语交叉核对数字与首发日期，报告里合并成一条或互为佐证。\n\n")
            f.write("| 中文候选 | 英文候选 | 共同实体 | 共同数字 | 日期差 |\n|---|---|---|---|---|\n")
            for pair in cross_lang_pairs:
                f.write("| " + pair["cn"] + " | " + pair["en"] + " | "
                        + ", ".join(pair["shared"]) + " | " + ", ".join(pair["numbers"]) + " | "
                        + (str(pair["date_gap_days"]) + " 天" if pair["date_gap_days"] is not None else "未知") + " |\n")
        near = [record for record in items if record["verdict"] == "keep" and record["reason"].startswith("near")]
        if near:
            f.write("\n## 疑似重复（保留，需复核）\n\n")
            f.write("| 候选 | 命中 | 来源 |\n|---|---|---|\n")
            for record in near:
                against = record.get("near_against") or {}
                hit = (against.get("title") or "")[:60].replace("|", "/")
                origin = against.get("origin") or ""
                f.write("| " + record["candidate_id"] + " " + record["title"][:50].replace("|", "/") + " | " + hit + " | " + origin + " |\n")
    print(json.dumps({"ok": True, "out": out_path, "report": report_path, "stats": stats, "batches": len(batch_stats)}, ensure_ascii=False))
    return 0

if __name__ == "__main__":
    sys.exit(main())