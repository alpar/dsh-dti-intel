#!/usr/bin/env python3
"""Build a structured monitor index for tender / award reports.

The tender-cn source and collectors already carry structured fields in the
candidate packet (采购人/中标人/金额/关键日期/地区/来源平台). verify_candidates
keeps only the verification columns, so downstream writers used to re-read a
large candidate JSON and hand-assemble a narrative report. This script joins
verified keep items with their candidate records and emits:

  * monitor_index.json — grouped, sorted, typed index for the lead/analyst;
  * monitor_index.md   — a compact structured Markdown outline for the writer.

It never fetches or invents data: missing fields become 「未载明」 in the
Markdown outline. Run it after verify_candidates, for monitor tasks only.
"""
import argparse
import ast
import glob
import json
import os
import re
import sys
from datetime import date, datetime
from urllib.parse import urlparse

GROUP_LABELS = {
    "tender": "招投标 / 采购",
    "award": "中标 / 成交",
    "mixed": "综合类",
    "correction": "更正 / 澄清",
    "other": "其他公告",
}
GROUP_ORDER = ["tender", "award", "mixed", "correction", "other"]

# Tender / award monitoring is China-mainland only (user scope, 2026-12-21).
# Patent monitoring keeps its global scope and is not handled by this script.
MAINLAND_PROVINCES = (
    "北京", "天津", "上海", "重庆", "河北", "山西", "辽宁", "吉林", "黑龙江",
    "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南", "湖北", "湖南",
    "广东", "海南", "四川", "贵州", "云南", "陕西", "甘肃", "青海",
    "内蒙古", "广西", "西藏", "宁夏", "新疆",
)


def is_domestic(item):
    """True for a China-mainland procurement notice, false for overseas ones."""
    source = clean_text(item.get("origin_source")).lower()
    if "tender-cn" in source:
        return True
    url = clean_text(item.get("url"))
    host = (urlparse(url).hostname or "").lower()
    if host == "gov.cn" or host.endswith(".gov.cn"):
        return True
    platform = clean_text(item.get("source"))
    if any(term in platform for term in ("中国政府采购", "公共资源交易", "政府采购网")):
        return True
    region = clean_text(item.get("region"))
    if "中国" in region or "全国" in region:
        return True
    return any(province in region for province in MAINLAND_PROVINCES)

DOMAIN_MAP = {
    "digital_twin": "数字孪生",
    "digital twin": "数字孪生",
    # 同义 / 变体：检索引擎与人工录入常把「孪生」前面的「数字」省掉，
    # 或写成「数字建模与孪生」「孪生服务」。这些同属数字孪生领域，
    # 不归一化会让条目落到不存在的领域上，按领域统计时漏计。
    "孪生": "数字孪生",
    "数字建模与孪生": "数字孪生",
    "数字孪生体": "数字孪生",
    "数字孪生平台": "数字孪生",
    "数字孪生场景": "数字孪生",
    "数字孪生工厂": "数字孪生",
    "数字孪生校园": "数字孪生",
    "数字孪生水网": "数字孪生",
    "孪生服务": "数字孪生",
    "physical_ai": "物理AI",
    "physical ai": "物理AI",
    "physicalai": "物理AI",
    "virtual_training": "虚拟训练场",
    "virtual_training_field": "虚拟训练场",
    "virtual training": "虚拟训练场",
    "sim_to_real": "sim-to-real 模拟仿真",
    "sim-to-real": "sim-to-real 模拟仿真",
    "sim2real": "sim-to-real 模拟仿真",
    "simulation": "sim-to-real 模拟仿真",
}


def load_json(path):
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, ValueError) as error:
        raise SystemExit("cannot read JSON %s: %s" % (path, error))


def as_dict(value):
    if isinstance(value, dict):
        return value
    if isinstance(value, str):
        try:
            parsed = ast.literal_eval(value)
            return parsed if isinstance(parsed, dict) else {}
        except (ValueError, SyntaxError):
            return {}
    return {}


def first(raw, keys):
    for key in keys:
        if key not in raw:
            continue
        value = raw.get(key)
        if value is None:
            continue
        if isinstance(value, str) and not value.strip():
            continue
        if isinstance(value, (list, dict)) and not value:
            continue
        return value
    return None


def clean_text(value):
    if value is None:
        return ""
    return re.sub(r"\s+", " ", str(value)).strip()


def date_only(value):
    text = clean_text(value)
    match = re.search(r"(\d{4})-(\d{2})-(\d{2})", text)
    return "%s-%s-%s" % match.groups() if match else text


def date_time(value):
    text = clean_text(value)
    match = re.search(r"(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?", text)
    if not match:
        return text
    day = "%s-%s-%s" % match.group(1, 2, 3)
    if match.group(4) is not None:
        return day + " %02d:%s" % (int(match.group(4)), match.group(5))
    return day


def parse_datetime(value):
    text = date_time(value)
    for fmt in ("%Y-%m-%d %H:%M", "%Y-%m-%d"):
        try:
            return datetime.strptime(text, fmt)
        except ValueError:
            continue
    return None


def classify_group(kind, title, notice_type=""):
    hay = " ".join([clean_text(kind), clean_text(notice_type), clean_text(title)])
    if re.search(r"更正|澄清|答疑|延期|变更|corrigend|amendment|extension", hay, re.I):
        return "correction"
    if "综合" in hay:
        return "mixed"
    kind_low = clean_text(kind).lower()
    if kind_low in ("award", "contract", "awarded") or re.search(r"中标|成交|候选人|合同|award|contract", hay, re.I):
        return "award"
    if kind_low in ("tender", "solicitation", "procurement", "rfq", "rfi") or re.search(r"招标|采购|磋商|谈判|询比|意向|tender|solicitation", hay, re.I):
        return "tender"
    return "other"


def extract_code(title, raw):
    for key in ("solicitation_number", "招标编号", "项目编号", "采购编号"):
        value = clean_text(raw.get(key))
        if value:
            return value
    text = clean_text(title)
    best = ""
    for candidate in re.findall(r"[（(]([^()（）]{4,48})[）)]", text):
        token = candidate.strip()
        if not re.search(r"[0-9]", token) or not re.search(r"[A-Za-z]", token):
            continue
        if re.fullmatch(r"(?:19|20)\d{2}[-/年].*", token):
            continue
        if len(token) > len(best):
            best = token
    return best


def pick_date(dates, keys):
    for key in keys:
        if key in dates and dates[key]:
            return date_only(dates[key])
    return ""


def pick_deadline(dates):
    for key, value in dates.items():
        if value and ("截止" in str(key) or "deadline" in str(key).lower() or "closing" in str(key).lower()):
            return date_time(value)
    return ""


def amount_info(raw):
    """Return (text, cny numeric or None) from a candidate value field."""
    value = first(raw, ["金额", "value", "amount_text"])
    if value is None:
        return "", None
    if isinstance(value, str) and value.strip().startswith("{"):
        value = as_dict(value)
    if isinstance(value, dict):
        numeric = value.get("amount")
        currency = clean_text(value.get("currency")).upper()
        text = clean_text(value.get("text")) or (("%s %s" % (numeric, currency)) if numeric is not None else "")
        if isinstance(numeric, (int, float)) and currency in ("", "CNY", "RMB"):
            return text, float(numeric)
        return text, None
    text = clean_text(value)
    match = re.search(r"([0-9][0-9,]*(?:\.[0-9]+)?)\s*(亿元|万元|元)", text)
    if not match:
        return text, None
    try:
        number = float(match.group(1).replace(",", ""))
    except ValueError:
        return text, None
    factor = {"亿元": 100000000, "万元": 10000, "元": 1}[match.group(2)]
    return text, number * factor


def load_candidates(paths):
    items = {}
    for path in paths:
        data = load_json(path)
        raw_items = data.get("items")
        if raw_items is None:
            raw_items = data.get("candidates")
        if not isinstance(raw_items, list):
            continue
        for raw in raw_items:
            if isinstance(raw, dict) and raw.get("candidate_id"):
                items[str(raw["candidate_id"])] = raw
    return items


def discover_candidates(run_dir, explicit):
    if explicit:
        return explicit
    found = []
    for pattern in ("candidates_cn*.json", "candidates_en*.json"):
        found.extend(sorted(glob.glob(os.path.join(run_dir, pattern))))
    return found


def build_items(verified, candidates):
    items = []
    for record in verified.get("items", []):
        if record.get("verdict") != "keep":
            continue
        cid = str(record.get("candidate_id", ""))
        raw = candidates.get(cid, {})
        title = clean_text(record.get("title")) or clean_text(raw.get("title"))
        kind = first(raw, ["类型", "type"])
        kind = clean_text(kind) if kind is not None else clean_text(record.get("type"))
        notice_type = clean_text(first(raw, ["notice_type", "公告类型"]))
        domain_raw = clean_text(first(raw, ["领域", "domain"]) or record.get("domain"))
        domain = DOMAIN_MAP.get(domain_raw.lower(), DOMAIN_MAP.get(domain_raw, domain_raw))
        dates = as_dict(first(raw, ["关键日期", "key_dates"]))
        published = pick_date(dates, [
            "发布日期", "公告发布日期", "发布时间", "公告日期",
            "中标结果公告日", "中标公告日", "成交公告日", "结果公告日",
            "publication_date", "posted_date", "release_date", "notice_date", "published_at",
        ]) or date_only(record.get("published_at"))
        deadline = pick_deadline(dates)
        amount_text, amount_cny = amount_info(raw)
        if not amount_text:
            amount_text = clean_text(record.get("金额"))
            match = re.search(r"([0-9][0-9,]*(?:\.[0-9]+)?)\s*(亿元|万元|元)", amount_text)
            if match:
                amount_cny = float(match.group(1).replace(",", "")) * {"亿元": 100000000, "万元": 10000, "元": 1}[match.group(2)]
        buyer = clean_text(first(raw, ["采购人/招标人", "采购人", "招标人", "buyer", "contracting_authority"]) or record.get("采购人"))
        winner = clean_text(first(raw, ["中标人/成交供应商", "中标人", "成交供应商", "awardee"]) or record.get("中标人"))
        if winner.lower() == "none":
            winner = ""
        region = clean_text(first(raw, ["地区", "region"]) or record.get("地区"))
        summary = clean_text(first(raw, ["关联点", "relevance_note"]) or raw.get("snippet") or record.get("notes"))
        platform = clean_text(first(raw, ["来源平台名", "source_platform", "source"]) or record.get("source"))
        url = clean_text(record.get("url") or raw.get("来源链接") or raw.get("url") or raw.get("primary_url"))
        project_title = clean_text(first(raw, ["项目名称", "project_title"])) or title
        code = extract_code(title, raw)
        group = classify_group(kind, title, notice_type)
        items.append({
            "id": cid,
            "title": title,
            "project": project_title,
            "code": code,
            "group": group,
            "stage": clean_text(kind),
            "notice_type": notice_type,
            "domain": domain,
            "buyer": buyer,
            "winner": winner,
            "region": region,
            "amount": amount_text,
            "amount_cny": amount_cny,
            "published": published,
            "deadline": deadline,
            "summary": summary,
            "source": platform,
            "url": url,
            "source_grade": record.get("source_grade") or "",
            "uncertainty": raw.get("uncertainty", record.get("confidence", "")),
            "window_basis": record.get("window_basis") or raw.get("window_basis") or "",
            "notes": clean_text(record.get("notes")),
            "origin_source": clean_text(record.get("source") or raw.get("source")),
        })
    return items


def build_index(verified, candidates, today):
    all_items = build_items(verified, candidates)
    items = [item for item in all_items if is_domestic(item)]
    excluded = [
        {"id": item["id"], "title": item["title"], "reason": "non_domestic"}
        for item in all_items if not is_domestic(item)
    ]
    groups = {}
    for group in GROUP_ORDER:
        bucket = [item for item in items if item["group"] == group]
        if not bucket:
            continue
        if group in ("tender", "award", "mixed"):
            bucket = sorted(bucket, key=lambda item: (
                item.get("amount_cny") is None,
                -(item.get("amount_cny") or 0),
                # later dates first on ties via a negated date string sort below
            ))
            # Stable second pass: same amount → newer publication first.
            bucket = sorted(bucket, key=lambda item: item.get("published") or "", reverse=True)
            bucket = sorted(bucket, key=lambda item: (item.get("amount_cny") is None, -(item.get("amount_cny") or 0)))
        else:
            bucket = sorted(bucket, key=lambda item: item.get("published") or "", reverse=True)
        groups[group] = bucket

    deadlines = []
    for item in items:
        moment = parse_datetime(item.get("deadline", ""))
        if moment is None:
            continue
        days = (moment.date() - today).days
        if days < 0 or days > 30:
            continue
        deadlines.append({
            "id": item["id"],
            "deadline": item["deadline"],
            "days_left": days,
            "title": item["title"],
            "project": item["project"],
            "buyer": item["buyer"],
            "region": item["region"],
            "amount": item["amount"],
            "url": item["url"],
        })
    deadlines.sort(key=lambda item: (item["days_left"], item["deadline"]))

    domains = {}
    for item in items:
        if item["domain"]:
            domains[item["domain"]] = domains.get(item["domain"], 0) + 1
    return {
        "run_id": verified.get("run_id") or "",
        "window": verified.get("window") or {},
        "generated_for": today.isoformat(),
        "counts": {
            "total": len(items),
            "by_group": {group: len(bucket) for group, bucket in groups.items()},
            "by_domain": domains,
            "deadlines_30d": len(deadlines),
            "excluded_non_domestic": len(excluded),
        },
        "excluded": excluded,
        "groups": [
            {"key": group, "label": GROUP_LABELS[group], "items": items_}
            for group, items_ in groups.items()
        ],
        "deadlines": deadlines,
        "items": items,
    }


def md_line(label, value):
    text = clean_text(value)
    return "- %s：%s" % (label, text if text else "未载明")


def markdown_of(index):
    lines = []
    groups = index.get("groups", [])
    labels = {group["key"]: group["label"] for group in groups}
    for group in groups:
        key = group["key"]
        heading = labels.get(key, GROUP_LABELS.get(key, key))
        lines.append("## " + heading)
        lines.append("")
        for position, item in enumerate(group["items"], 1):
            lines.append("### %d. %s" % (position, item.get("project") or item.get("title")))
            lines.append("")
            if item.get("code") and key != "award":
                lines.append(md_line("项目编号", item.get("code")))
            if key in ("tender", "award", "mixed", "correction"):
                lines.append(md_line("采购人 / 招标人", item.get("buyer")))
            if key in ("award", "mixed"):
                lines.append(md_line("中标人", item.get("winner")))
            lines.append(md_line("所在地", item.get("region")))
            if key == "tender":
                lines.append(md_line("预算 / 控制价", item.get("amount")))
                lines.append(md_line("发布日期", item.get("published")))
                lines.append(md_line("截止时间", item.get("deadline")))
            elif key in ("award", "mixed"):
                lines.append(md_line("中标金额", item.get("amount")))
                lines.append(md_line("公告日期", item.get("published")))
            elif key == "correction":
                lines.append(md_line("更正 / 延期内容", item.get("summary")))
                lines.append(md_line("更正日期", item.get("published")))
            if key not in ("correction",):
                lines.append(md_line("摘要", item.get("summary")))
            label = item.get("source") or "原文"
            link = ("[%s](%s)" % (label, item.get("url"))) if item.get("url") else ""
            lines.append(md_line("原文", link))
            lines.append("")
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--run-dir", default=".")
    parser.add_argument("--verified", default="")
    parser.add_argument("--candidates", action="append", default=[])
    parser.add_argument("--out", default="")
    parser.add_argument("--md-out", default="")
    parser.add_argument("--today", default="")
    args = parser.parse_args()

    run_dir = os.path.abspath(args.run_dir)
    verified_path = args.verified or os.path.join(run_dir, "verified_items.json")
    verified = load_json(verified_path)
    candidate_paths = discover_candidates(run_dir, args.candidates)
    candidates = load_candidates(candidate_paths)
    out = args.out or os.path.join(run_dir, "monitor_index.json")
    md_out = args.md_out or os.path.splitext(out)[0] + ".md"
    today_raw = args.today or (verified.get("window") or {}).get("to")
    if today_raw:
        today = datetime.strptime(date_only(today_raw), "%Y-%m-%d").date()
    else:
        today = date.today()
    index = build_index(verified, candidates, today)
    index["run_id"] = index.get("run_id") or verified.get("run_id") or os.path.basename(run_dir)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, "w", encoding="utf-8") as handle:
        json.dump(index, handle, ensure_ascii=False, indent=2)
        handle.write("\n")
    with open(md_out, "w", encoding="utf-8") as handle:
        handle.write(markdown_of(index))
    print(json.dumps({
        "ok": True,
        "out": out,
        "md_out": md_out,
        "counts": index["counts"],
        "candidates": len(candidate_paths),
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
