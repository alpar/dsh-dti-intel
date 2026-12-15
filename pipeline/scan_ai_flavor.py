#!/usr/bin/env python3
"""Score a DTI report for AI-flavored prose and print the offending spans.

Deterministic, read-only, no network. It reports; it never rewrites — a report
sentence carries facts and citations that a regex must not touch.

Three things it measures:

1. Hits — stock phrases, service closers, hedging frames, flip constructions,
   macro openers, fake significance, translationese shells. Each hit has a
   weight; the score is the weighted count, capped at 100.
2. Structure — sentence-length burstiness (coefficient of variation), paragraph
   length spread, dash density, bold-as-layout density. Flat rhythm is what
   makes prose read as machine-written even when every sentence is clean.
3. Protected spans — fenced code, inline code, links and URLs are blanked out
   before analysis, so a URL full of dashes never counts as an em dash.

Exit codes: 0 by default, whatever the score — this tool reports, it does not
gate. A report that reads a bit machine-like is a finding, not a broken command.

That default matters because the DSH run recorder treats any `[exit code: 1]`
as COMMAND_FAILED (see `inferToolFailure` in session-runner-support.ts). A
writer is told to run this, fix the prose, and run it again; if an over-threshold
score exited non-zero, every honest intermediate pass would be recorded as a
tool failure and pollute run health. Pass --strict to get the gating behaviour
(0 under threshold, 1 over) where a real CI gate is wanted.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

# ── Rule tables ───────────────────────────────────────────────────────────────
# Each entry: (id, label, pattern, weight). Weight is per hit, not per rule.
# Keep this table in sync with preset/dsh-dti-intel/skills/ddi-deslop/SKILL.md.

ZH_RULES: list[tuple[str, str, str, int]] = [
    # Frames that announce the sentence instead of saying it.
    ("zh-opener", "引导词/总结壳",
     r"(?:说白了|说穿了|简单来说|简单说|先说结论|说到底|归根结底|总的来说|总体而言|综上所述|由此可见|一言以蔽之)\s*[，,：:]", 6),
    ("zh-note", "套话路标",
     r"(?:值得注意的是|需要指出的是|不难看出|毋庸置疑|毫无疑问|众所周知)\s*[，,：:]", 6),
    ("zh-hedge", "空泛对冲",
     r"(?:从某种程度上(?:来说|来讲)?|在某种意义上(?:来说|来讲)?|不得不说|事实上|实际上|其实)\s*[，,]", 4),
    # Closers and assistant voice: the two clearest tells.
    ("zh-service", "客服腔/免责垫话",
     r"(?:好问题|感谢(?:你的)?提问|希望(?:这)?对你有(?:所)?帮助|欢迎(?:随时)?提问|如有(?:其他|任何)问题|作为一个(?:AI|人工智能)?(?:语言模型|助手)|根据我的训练数据|我的知识截止)", 8),
    # Meta narration about the document itself.
    ("zh-meta", "元叙述（本文/本报告/接下来）",
     r"(?:本文|本报告|本篇|我们|让我们|可以看出|接下来(?:我们|将)|下面(?:我们|将)|本章将)", 5),
    # The corporate-abstraction vocabulary that carries no information.
    # 底座 and 闭环 are left out on purpose: "物联底座" / "运行底座" / "闭环控制"
    # are ordinary industry terms in this beat, and penalizing them flags real
    # reporting. The list keeps the words that carry no object at all.
    ("zh-buzz", "抽象名词堆叠",
     r"(?:赋能|抓手|生态闭环|底层逻辑|范式|矩阵|全方位|深度赋能|打法)", 5),
    ("zh-empty-verb", "无动作的动词",
     r"(?:进一步(?:提升|加强|优化|完善)|持续(?:优化|赋能|发力)|有效(?:保障|提升)|切实加强|不断提升)", 5),
    # Rhetorical structures.
    ("zh-flip", "翻案腔（不是A而是B）",
     r"(?:并不是|不是)[^，。；！？\n]{2,16}[，,]\s*(?:而|只|纯)?是[^。！？\n]{2,60}", 7),
    ("zh-escalate", "拔高升华",
     r"(?:这不仅是[^。！？\n]{0,30}更是|不仅是[^。！？\n]{0,20}更是|堪称典范|具有深远意义|里程碑式|标志性意义)", 7),
    ("zh-echo", "「这意味着/这表明」机械复述",
     r"(?:这意味着|这表明|这说明了|由此可见其)", 5),
    ("zh-macro", "宏观开场（在当今/随着…不断发展）",
     r"(?:^|[。！？\n])\s*(?:在当今[^，。！？\n]{0,14}(?:时代|社会|背景|环境下)|随着[^，。！？\n]{0,26}的不断发展|在[^，。！？\n]{0,10}的今天)", 6),
    # Attribution without a source is worse than no attribution in a report.
    ("zh-vague-source", "模糊归因",
     r"(?:有研究表明|研究显示|业内(?:普遍)?认为|专家(?:指出|认为)|不少用户反馈|据(?:了解|悉)|有关数据显示|据统计)", 7),
    ("zh-translate", "翻译腔结构",
     r"(?:对于[^，。]{1,14}来说|当[^，。]{1,30}时[，,])", 4),
    ("zh-parallel", "三连排比/递进套话",
     r"(?:不仅[^。！？\n]{1,20}而且[^。！？\n]{1,20}更|既[^。！？\n]{1,16}又[^。！？\n]{1,16}还)", 6),
]

EN_RULES: list[tuple[str, str, str, int]] = [
    ("en-sycophancy", "谄媚开场",
     r"(?:great question|certainly[!.]|absolutely[!.]|i'?d be happy to|happy to help|no problem[!.]|you'?re welcome)", 8),
    ("en-hedge", "英文对冲套话",
     r"(?:it(?:'s| is) important to note|it should be noted|it(?:'s| is) worth noting|generally speaking|in essence|at its core|needless to say)", 5),
    ("en-stock", "英文 AI 套词",
     r"\b(?:delve|tapestry|testament|pivotal|crucial|robust|seamless|holistic|leverage|utilize|myriad|plethora|realm|landscape|cutting-edge|state-of-the-art|game-changing|underscore)\b", 6),
    ("en-fake-significance", "伪重要性",
     r"\b(?:stands as|serves as a testament|marks a pivotal moment|leaves an indelible mark|setting the stage for|evolving landscape|reflects a broader)\b", 6),
    ("en-negative-parallel", "否定义平行（not just X but Y）",
     r"\b(?:not just|not only|more than just)\b[^.!?\n]{0,60}\bbut\b", 6),
    ("en-reveal", "戏剧化揭晓",
     r"\b(?:here'?s the thing|the result\?|the catch\?|plot twist)\b", 7),
    ("en-participle", "句末 -ing 尾巴",
     r",\s*(?:highlighting|emphasizing|reflecting|underscoring|showcasing|illustrating)\b", 4),
]

# Kept apart from the rules above: these are only counted, never located, so a
# report that legitimately quotes a source's title does not get flagged.
STRUCTURE_WEIGHTS = {
    "emdash": 4,   # per block over the per-block cap
    "bold": 2,     # per block over the bold cap
}

# Bold is a density question, not a count: the report contract *asks* writers to
# bold key numbers, so a 15-entry daily legitimately carries dozens of `**` and a
# fixed cap of 6 would penalize every valid report. What actually reads as
# machine-made is bold everywhere — a bold span in most sentences. The cap is
# therefore bold spans per 1000 characters.
BOLD_PER_1000_CAP = 12.0
EMDASH_PER_1000_CAP = 6

# Content that must survive analysis untouched.
PROTECT_PATTERNS = [
    re.compile(r"```[\s\S]*?```"),
    re.compile(r"`[^`\n]{1,200}`"),
    re.compile(r"!?\[[^\]\n]{0,200}\]\([^)\n]{0,400}\)"),
    re.compile(r"\bhttps?://[^\s)>\]]+"),
    re.compile(r"^---\r?\n[\s\S]*?\r?\n---\r?\n", re.M),
]

EMOJI_RE = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF]")
CJK_RE = re.compile(r"[\u4e00-\u9fff]")
LATIN_WORD_RE = re.compile(r"[A-Za-z][A-Za-z'’-]*")
SENTENCE_SPLIT = re.compile(r"(?<=[。！？!?；;])|(?<=[.!?])\s+|\n+")

# A protected slot is a placeholder that rule regexes can match across; keeping
# it a single opaque token means no rule can see inside a URL or a code span.
SLOT = "\u0000P{}\u0000"
SLOT_RE = re.compile("\u0000P(\\d+)\u0000")


def protect(text: str) -> tuple[str, list[str]]:
    store: list[str] = []

    def stash(match: re.Match[str]) -> str:
        store.append(match.group(0))
        return SLOT.format(len(store) - 1)

    for pattern in PROTECT_PATTERNS:
        text = pattern.sub(stash, text)
    return text, store


def restore(text: str, store: list[str]) -> str:
    return SLOT_RE.sub(lambda m: store[int(m.group(1))], text)


def detect_lang(text: str) -> str:
    cjk = len(CJK_RE.findall(text))
    latin = len(re.findall(r"[A-Za-z]", text))
    if cjk == 0 and latin == 0:
        return "unknown"
    if latin == 0:
        return "zh"
    if cjk == 0:
        return "en"
    return "zh" if cjk / (cjk + latin) > 0.25 else "en"


def units(sentence: str) -> int:
    """Information units: a CJK character or a Latin word counts once."""
    return len(CJK_RE.findall(sentence)) + len(LATIN_WORD_RE.findall(sentence))


def split_sentences(text: str) -> list[str]:
    return [s.strip() for s in SENTENCE_SPLIT.split(text) if s.strip() and units(s.strip()) > 0]


def stats(values: list[float]) -> dict:
    if not values:
        return {"n": 0, "mean": 0.0, "stdev": 0.0, "cv": 0.0, "min": 0, "max": 0}
    n = len(values)
    mean = sum(values) / n
    stdev = (sum((v - mean) ** 2 for v in values) / n) ** 0.5
    return {
        "n": n,
        "mean": round(mean, 2),
        "stdev": round(stdev, 2),
        "cv": round(stdev / mean, 3) if mean else 0.0,
        "min": min(values),
        "max": max(values),
    }


def find_hits(text: str, rules: list[tuple[str, str, str, int]]) -> list[dict]:
    hits = []
    for rule_id, label, pattern, weight in rules:
        matches = list(re.finditer(pattern, text))
        if not matches:
            continue
        samples = []
        for m in matches[:2]:
            start = max(0, m.start() - 12)
            samples.append(text[start:m.end() + 12].replace("\n", " ").strip())
        hits.append({
            "id": rule_id,
            "label": label,
            "count": len(matches),
            "weight": weight,
            "samples": samples,
        })
    return hits


def structure_report(text: str, lang: str) -> dict:
    """Rhythm and density. Returns penalties plus human-readable notes."""
    body = text
    sentences = split_sentences(body)
    lengths = [units(s) for s in sentences]
    sent_stats = stats(lengths)

    paragraphs = [p.strip() for p in re.split(r"\n{2,}", body) if p.strip()]
    para_stats = stats([units(p) for p in paragraphs])

    dashes = len(re.findall(r"——|—|–", body))
    chars = len(CJK_RE.findall(body)) + len(LATIN_WORD_RE.findall(body))
    per_1000 = round(dashes / chars * 1000, 2) if chars else 0.0
    bold = len(re.findall(r"\*\*", body)) // 2

    # Emoji are NOT scored. This plugin's report contract requires a category
    # emoji on every entry heading and one on the document title (see
    # `report-contract.ts`), so an emoji count says nothing about whether the
    # prose reads machine-written. Counting them only punished valid reports.
    emoji = len(EMOJI_RE.findall(body))

    penalty = 0
    notes: list[str] = []

    # Flat rhythm is the strongest structural tell: machine prose clusters
    # around one sentence length, human prose spreads out.
    #
    # The coefficient of variation is unstable on short samples — four sentences
    # of 15–28 units are perfectly ordinary prose yet score 0.21. So the penalty
    # is scaled by sample size: a handful of sentences can suggest flat rhythm,
    # only a real paragraph can establish it.
    if sent_stats["n"] >= 4:
        scale = 1.0 if sent_stats["n"] >= 8 else 0.5 if sent_stats["n"] >= 6 else 0.25
        # Severity ramps with how flat it is: CV 0.29 is "a bit even", CV 0.03
        # is nine sentences of identical length, which is the unmistakable shape.
        if sent_stats["cv"] < 0.3:
            severity = 2.0 if sent_stats["cv"] < 0.15 else 1.4
            penalty += int(18 * severity * scale)
            notes.append(f"句长变异系数 {sent_stats['cv']}（<0.30 平铺，人写通常 0.45+；样本 {sent_stats['n']} 句）")
        elif sent_stats["cv"] < 0.45:
            penalty += int(8 * scale)
            notes.append(f"句长变异系数 {sent_stats['cv']}，偏整齐（样本 {sent_stats['n']} 句）")
    if para_stats["n"] >= 3 and para_stats["stdev"] < 20:
        penalty += 6
        notes.append(f"段长标准差 {para_stats['stdev']}，段落过于等长")
    if per_1000 > EMDASH_PER_1000_CAP:
        penalty += STRUCTURE_WEIGHTS["emdash"] * (int(per_1000) // EMDASH_PER_1000_CAP)
        notes.append(f"破折号每千字 {per_1000}，超出 {EMDASH_PER_1000_CAP} 的限额")
    if bold > BOLD_PER_1000_CAP:
        penalty += STRUCTURE_WEIGHTS["bold"] * ((bold - BOLD_PER_1000_CAP) // BOLD_PER_1000_CAP + 1)
        notes.append(f"加粗 {bold} 处（超过 {BOLD_PER_1000_CAP}），加粗当排版用")

    return {
        "sentences": sent_stats,
        "paragraphs": para_stats,
        "em_dash": {"total": dashes, "per_1000": per_1000},
        "bold": bold,
        "emoji": emoji,
        "penalty": penalty,
        "notes": notes,
    }


def scan(text: str, lang: str | None = None) -> dict:
    lang = lang or detect_lang(text)
    masked, store = protect(text)

    rules: list[tuple[str, str, str, int]] = []
    if lang != "en":
        rules.extend(ZH_RULES)
    if lang != "zh":
        rules.extend(EN_RULES)
    if not rules:  # unknown language: run both, nothing to lose
        rules = ZH_RULES + EN_RULES

    hits = find_hits(masked, rules)
    structure = structure_report(masked, lang)

    # Raw weight is an absolute count, which punishes a 200-sentence report and
    # a 14-sentence one alike: four stock phrases are damning in a short brief
    # and negligible in a long one. Density (hits per 100 sentences) is what
    # actually tracks how AI-flavored the prose *reads*, so the two are combined
    # — the absolute count still counts, but concentration raises the score.
    weighted = sum(h["count"] * h["weight"] for h in hits)
    sentence_count = max(1, structure["sentences"]["n"])
    per_100 = weighted / sentence_count * 100
    density_bonus = 0
    if per_100 >= 120:
        density_bonus = 25
    elif per_100 >= 80:
        density_bonus = 18
    elif per_100 >= 50:
        density_bonus = 10
    elif per_100 >= 30:
        density_bonus = 5

    score = min(100, int(round(weighted + density_bonus + structure["penalty"])))
    verdict = (
        "人味足" if score < 15
        else "轻微 AI 味" if score < 35
        else "明显 AI 味" if score < 60
        else "浓重 AI 味"
    )

    # Restore protected spans so the samples a human reads are the real text.
    for hit in hits:
        hit["samples"] = [restore(s, store) for s in hit["samples"]]

    return {
        "lang": lang,
        "score": score,
        "verdict": verdict,
        "hits": sorted(hits, key=lambda h: h["count"] * h["weight"], reverse=True),
        "structure": structure,
        "protected_spans": len(store),
    }


def format_report(result: dict) -> str:
    lines = [
        f"AI 味评分 {result['score']}/100 —— {result['verdict']}"
        f"（语言 {result['lang']}，保护片段 {result['protected_spans']} 处）",
    ]
    s = result["structure"]
    lines.append(
        f"句长：n={s['sentences']['n']} 均值 {s['sentences']['mean']} "
        f"σ={s['sentences']['stdev']} CV={s['sentences']['cv']} "
        f"范围 {s['sentences']['min']}–{s['sentences']['max']}"
    )
    lines.append(
        f"破折号 {s['em_dash']['total']}（每千字 {s['em_dash']['per_1000']}）"
        f"｜加粗 {s['bold']}｜emoji {s['emoji']}"
    )
    if result["hits"]:
        lines.append("命中：")
        for hit in result["hits"][:14]:
            sample = "　例：" + " ／ ".join(hit["samples"]) if hit["samples"] else ""
            lines.append(f"- [{hit['id']}] {hit['label']} ×{hit['count']}{sample}")
    else:
        lines.append("命中：无")
    if s["notes"]:
        lines.append("结构：" + "；".join(s["notes"]))
    return "\n".join(lines)


def main() -> int:
    ap = argparse.ArgumentParser(description="扫描 DTI 报告的 AI 味，只报不改")
    ap.add_argument("--report", help="待扫描的 markdown 文件")
    ap.add_argument("--text", help="直接给一段文本（与 --report 二选一）")
    ap.add_argument("--lang", choices=["auto", "zh", "en"], default="auto")
    ap.add_argument("--threshold", type=int, default=35, help="评分阈值（默认 35）")
    ap.add_argument("--strict", action="store_true",
                    help="超阈值时以退出码 1 结束；默认恒为 0，避免被记成工具失败")
    ap.add_argument("--json", action="store_true", help="输出 JSON")
    args = ap.parse_args()

    if bool(args.report) == bool(args.text):
        ap.error("必须且只能给 --report 或 --text 之一")

    if args.report:
        path = Path(args.report)
        if not path.is_file():
            print(f"ERROR: 找不到文件 {path}", file=sys.stderr)
            return 2
        text = path.read_text(encoding="utf-8")
    else:
        text = args.text

    lang = None if args.lang == "auto" else args.lang
    result = scan(text, lang)

    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        print(format_report(result))

    # Reporting mode never fails: see the exit-code note in the module docstring.
    if not args.strict:
        return 0
    return 0 if result["score"] < args.threshold else 1


if __name__ == "__main__":
    sys.exit(main())
