---
name: dti-toolchain
description: DTi 规范工具链：核验、分析、监测索引、报告自检的五个现成脚本，经宿主工具 dti_script_run 调用；禁止用 bash 现写脚本重造去重、日期窗口、统计闭合与格式 lint。
---

# DTi 规范工具链

## 1. 为什么必须用这套脚本

采集、核验、分析、成稿四个阶段里有大量确定性计算：去重、日期窗口、来源分级、统计闭合、报告格式 lint。这些在插件包里已有实现。用 bash 现写一遍的代价是：核验员实测写了 60 条命令、11.3 分钟；分析员一次 bash 入参 44KB 现写脚本。规范脚本做完同样的事只要 0.1 秒级。

规则：**先查本 skill 的脚本，能用就直接用；只有脚本确实缺这个能力，才写补丁，并在回执里写明缺什么。**

## 2. 第一步：用宿主工具跑规范脚本

子角色没有 bash，规范脚本经宿主工具 `dti_script_run` 调用：脚本住在插件包 `pipeline/` 内，由宿主在调用者工作区里执行，返回 `stdout`/`stderr`/`artifacts`。**不要复制脚本到工作区 `tools/`，也不要自己用 bash 调 python**：

```text
dti_script_run({ script: "verify_candidates", args: ["--run-dir","runs/<run_id>", ...] })
```

下面的参数列表都按这个形状传给 `dti_script_run` 的 `args`（不要写 `python3`、不要写脚本路径）。

## 3. 五个脚本

### 3.1 核验：verify_candidates.py

```text
dti_script_run({
  script: "verify_candidates",
  args: [
    "--run-dir", "runs/<run_id>",
    "--candidates", "runs/<run_id>/candidates_cn.json",
    "--candidates", "runs/<run_id>/candidates_en.json",
    "--candidates", "runs/<run_id>/candidates_cn_supp.json",
    "--candidates", "runs/<run_id>/candidates_en_supp.json",
    "--decisions", "runs/<run_id>/verification_decisions.json",
    "--dedup-db", ".tmp/pipeline-mirror/cron/dedup_db_industry_intel.json",
    "--reports-dir", "reports",
    "--today", "<YYYY-MM-DD>"
  ]
})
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

```text
dti_script_run({
  script: "build_analysis",
  args: ["--verified", "runs/<run_id>/verified_items.json", "--out", "runs/<run_id>/analysis.json", "--limit", "20"]
})
```

输出 `{ok, clusters, themes}`。它只读 `verdict == "keep"` 的条目，按 `source_grade` 与日期排序。字段契约与 `verify_candidates.py` 严格配套：不要在两者之间插入自定义 schema。

### 3.3 监测索引：build_monitor_index.py

仅用于分类为 `monitor` 的招投标 / 中标监测报告（专利报告不走这一步）。核验通过后、写作之前运行：

```text
dti_script_run({
  script: "build_monitor_index",
  args: ["--run-dir", "runs/<run_id>", "--today", "<YYYY-MM-DD>"]
})
```

它读取 `runs/<run_id>/verified_items.json` 与候选包（默认同目录 `candidates_cn*.json` / `candidates_en*.json`，也可用 `--candidates` 重复指定），把 `verdict == "keep"` 的记录与候选里的结构化招投标字段合并，输出：

- `runs/<run_id>/monitor_index.json`：分组、归一化字段、金额 `amount_cny`（仅 CNY 数值，用于排序 / TOP3）、按金额降序的明细、30 天内截止清单 `deadlines`、`counts`；
- `runs/<run_id>/monitor_index.md`：按「招投标 / 采购」「中标 / 成交」「综合类」「更正 / 澄清」分组的带编号 `###` 条目与固定字段行，writer 直接以它为报告骨架逐条写稿，不要重造分组或手写索引。

缺字段写「未载明」；它不取数、不编造。重复的候选以核验 `verdict == "keep"` 为准，不再自行去重。`--today` 缺省取核验包的 `window.to`。

### 3.4 报告格式自检：lint_report.py

```text
dti_script_run({ script: "lint_report", args: ["--report", "reports/<stem>.md", "--kind", "auto", "--json"] })
```

`--kind` 取 `daily` / `research` / `auto`。`--json` 给出结构化命中项，便于只改被点名的行。**一轮只跑一次，改完再跑一次；不要连续跑五遍。**

### 3.5 语感自检：scan_ai_flavor.py

```text
dti_script_run({ script: "scan_ai_flavor", args: ["--report", "reports/<stem>.md", "--threshold", "35", "--json"] })
```

评分低于阈值算过。语感只是参考项，不进入核验的失败判定；不要为了降分改动事实、数字、日期、链接或证据等级。

## 4. 调用纪律

- 每轮开始时直接用 `dti_script_run` 调包内脚本，不要复制到 `tools/`。
- 脚本报错时先读错误信息：缺文件、缺参数、schema 不符，按提示修输入，不要改脚本。
- 需要写运行产物时用 `dti_artifact_write`（source_health / verified_items / verification_report / analysis / candidates_* / decisions / work / svg / image），不要自己写文件。
- 需要脚本没有的能力时，先看能不能用两条命令组合出来；确实不行才写补丁逻辑，并把内容经 `dti_artifact_write` 的 `work` 类写到 `runs/<run_id>/_work/`，不要污染 `tools/`。
- 回执里写明用了哪些脚本、各自的 stdout 摘要。没跑脚本却声称核验过，视为未核验。

## 5. 常见错误

| 现象 | 原因 | 处理 |
|---|---|---|
| `raw: 0` 但报告写「统计闭合: 是」 | 候选文件是 `{candidates: [...]}`，旧脚本读 `items` | 本 skill 的脚本已兼容；若仍出现，检查是否误用了工作区里的旧副本而非包内脚本 |
| 补采批次整批 `missing_date` | 旧脚本只读 `published_at`，补采写的是 `first_publish_at` | 用本 skill 的脚本并把补采文件加进 `--candidates`；不要手工改字段 |
| `PKG_NOT_FOUND` | profile 目录布局不同 | 按 `dti-pipeline-roots` 跨 profile 查找 |
| `no candidate array` | 传错文件或采集未产出 | 先修采集，不要手写替代 |
| build_analysis 的 clusters 为 0 | verified_items 不是本工具链产出的 schema | 重跑 `verify_candidates.py`，不要手工拼 JSON |
