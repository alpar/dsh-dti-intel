---
name: dti-toolchain
description: DTi 规范工具链：核验、分析、报告自检的四个现成脚本，先复制进工作区再调用；禁止用 bash 现写脚本重造去重、日期窗口、统计闭合与格式 lint。
---

# DTi 规范工具链

## 1. 为什么必须用这套脚本

采集、核验、分析、成稿四个阶段里有大量确定性计算：去重、日期窗口、来源分级、统计闭合、报告格式 lint。这些在插件包里已有实现。用 bash 现写一遍的代价是：核验员实测写了 60 条命令、11.3 分钟；分析员一次 bash 入参 44KB 现写脚本。规范脚本做完同样的事只要 0.1 秒级。

规则：**先查本 skill 的脚本，能用就直接用；只有脚本确实缺这个能力，才写补丁，并在回执里写明缺什么。**

## 2. 第一步：把脚本放进工作区

任务工作区的 `tools/` 默认只有上一轮留下的临时脚本，没有规范脚本。先做一次幂等复制：

```bash
PKG=$(ls -d "$HOME"/.dsh/profiles/*/node_modules/@alpar/dsh-dti-intel 2>/dev/null | head -1)
[ -n "$PKG" ] || { echo "PKG_NOT_FOUND"; exit 1; }
mkdir -p tools
for f in verify_candidates.py build_analysis.py lint_report.py scan_ai_flavor.py; do
  cmp -s "$PKG/pipeline/$f" "tools/$f" || cp -f "$PKG/pipeline/$f" "tools/$f"
done
ls -1 tools/
```

`PKG_NOT_FOUND` 说明 profile 布局不同：按 `dti-pipeline-roots` 第 4 节跨 profile 再找一次；找不到就如实回传，不要改写成自己的实现。

## 3. 四个脚本

### 3.1 核验：verify_candidates.py

```bash
python3 tools/verify_candidates.py \
  --run-dir "runs/<run_id>" \
  --candidates "runs/<run_id>/candidates_cn.json" \
  --candidates "runs/<run_id>/candidates_en.json" \
  --candidates "runs/<run_id>/candidates_cn_supp.json" \
  --candidates "runs/<run_id>/candidates_en_supp.json" \
  --decisions "runs/<run_id>/verification_decisions.json" \
  --dedup-db ".tmp/pipeline-mirror/cron/dedup_db_industry_intel.json" \
  --reports-dir "reports" \
  --today "<YYYY-MM-DD>"
```

`--candidates` 可重复，一次传完主批和全部补采批次；脚本按文件名分批次统计，每批分别闭合。不传 `--candidates` 时仍按旧的 `candidates_cn.json` / `candidates_en.json` 两文件运行。脚本同时接受 `published_at` 与 `first_publish_at`，补采字段不再需要手工改名。

人工只处理脚本标记的例外，不写合并脚本。把改判写进 `verification_decisions.json`：

```json
{
  "overrides": {
    "cn-003": {
      "verdict": "drop",
      "reason": "out_of_window",
      "first_published_at": "2026-12-10T17:21:00+08:00",
      "first_published_url": "https://example.com/original",
      "evidence_level": "vendor",
      "verification_note": "发布会 12-10 举办，12-12 为迟到转载"
    },
    "wm-02": {
      "verdict": "keep",
      "reason": "eligible",
      "background": true,
      "background_reason": "解释今日世界模型线索的前情"
    }
  },
  "background": ["ct-04"]
}
```

输出三个东西，都在 stdout 一行 JSON 里：
- `runs/<run_id>/verified_items.json`：每条含 `candidate_id`、`batch`、`verdict`(keep/drop)、`reason`、`source_grade`、`first_seen`、`dedup_key`；被判重复的带 `dup_against`（命中的标题与来源），保留但疑似的带 `near_against`。顶层 `batches` 给出每批的 raw/dup/out_of_window/ineligible/eligible 与闭合判断。
- `runs/<run_id>/verification_report.md`：分批次统计、总体统计、闭合判断，以及「疑似重复（保留，需复核）」清单
- stdout：`{"ok":true,"stats":{raw,dup,out_of_window,ineligible,eligible,selected,near_dup},"batches":N}`

`reason` 为 `near_duplicate` 的条目已保留，但**必须逐条复核**：脚本只对高置信重复自动剔除。复核后在 `verification_decisions.json` 里写 `drop` 与依据；不要因为脚本没判 dup 就当它新。**禁止**在 `_work/` 里写一次性合并脚本重造批次统计。

口径注意：脚本统计的是**交付后**的候选集（主批 + 补采之和）。采集侧的 upstream 统计来自 `source_health_cn.json` / `source_health_en.json`，两者要并列写进回执，不要混算。

### 3.2 分析：build_analysis.py

```bash
python3 tools/build_analysis.py \
  --verified "runs/<run_id>/verified_items.json" \
  --out "runs/<run_id>/analysis.json" \
  --limit 20
```

输出 `{ok, clusters, themes}`。它只读 `verdict == "keep"` 的条目，按 `source_grade` 与日期排序。字段契约与 `verify_candidates.py` 严格配套：不要在两者之间插入自定义 schema。

### 3.3 报告格式自检：lint_report.py

```bash
python3 tools/lint_report.py --report "reports/<stem>.md" --kind auto --json
```

`--kind` 取 `daily` / `research` / `auto`。`--json` 给出结构化命中项，便于只改被点名的行。**一轮只跑一次，改完再跑一次；不要连续跑五遍。**

### 3.4 语感自检：scan_ai_flavor.py

```bash
python3 tools/scan_ai_flavor.py --report "reports/<stem>.md" --threshold 35 --json
```

评分低于阈值算过。语感只是参考项，不进入核验的失败判定；不要为了降分改动事实、数字、日期、链接或证据等级。

## 4. 调用纪律

- 一个阶段开始前先跑第 2 节的复制，之后整轮不再重复复制。
- 脚本报错时先读错误信息：缺文件、缺参数、schema 不符，按提示修输入，不要改脚本。
- 需要脚本没有的能力时，先看能不能用两条命令组合出来；确实不行才写脚本，并控制在 50 行内、写进 `runs/<run_id>/_work/` 而不是 `tools/`，避免污染下一轮的规范脚本。
- 回执里写明用了哪些脚本、各自的 stdout 摘要。没跑脚本却声称核验过，视为未核验。

## 5. 常见错误

| 现象 | 原因 | 处理 |
|---|---|---|
| `raw: 0` 但报告写「统计闭合: 是」 | 候选文件是 `{candidates: [...]}`，旧脚本读 `items` | 本 skill 的脚本已兼容；若仍出现，检查是否用了工作区里的旧副本 |
| 补采批次整批 `missing_date` | 旧脚本只读 `published_at`，补采写的是 `first_publish_at` | 用本 skill 的脚本并把补采文件加进 `--candidates`；不要手工改字段 |
| `PKG_NOT_FOUND` | profile 目录布局不同 | 按 `dti-pipeline-roots` 跨 profile 查找 |
| `no candidate array` | 传错文件或采集未产出 | 先修采集，不要手写替代 |
| build_analysis 的 clusters 为 0 | verified_items 不是本工具链产出的 schema | 重跑 `verify_candidates.py`，不要手工拼 JSON |
