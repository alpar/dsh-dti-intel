---
name: dti-task-template
description: DTi 新闻情报站（DTI）任务模板创建指引：在对话里快速产出一个可被插件列出、可从「从模板创建」添加并运行的模板文件。含两种模板格式、字段语义（简介 vs 指令）、占位符、校验与常见错误。
---

# DTI 任务模板创建

本 skill 用于「通过对话快速创建一个 DTI 任务模板」。目标：产出一个格式正确、通过校验、能在看板「从模板创建」里出现并被添加成定时任务的文件。

模板本质是「一个任务等待被创建」：有对应任务后模板从列表消失，删除该任务后模板重新出现。

## 0. 两个字段先说清：简介 vs 指令

对齐 CapGen：模板与任务同构，只有两个文本字段。

- **简介（description / JSON 的 summary）**：一句短描述，卡片和任务说明栏显示。
- **指令（instruction）**：完整可执行指令，是「任务指令（唯一可执行指令）」；运行时再由 `buildRunPrompt` 拼装身份、时间、预算、分类输出要求等，模板本身不写这些。

模板从来不声明「角色 / 波次」。协作由主 Agent 用预设里的 `subagent_dti_*` 工具按 `dti-orchestration` 的波次自行编排，runner 只等整棵子代理树；只有在没有 sessionController 的 headless 兜底时才由 runner 跑内联 roles 计划。

## 1. 两种模板

| 类型 | 存放路径 | 用途 | 是否改代码/测试 |
|---|---|---|---|
| 用户 JSON 模板（推荐用于自定义） | 任务工作区内的 `templates/<id>.json` | 字段简单，单 agent 运行 | 否 |
| 打包 Markdown 模板 | `templates/<id>.md` | 内置情报模板，`instruction` 为指令、正文为背景段 | 是：需更新 `test/templates.test.mjs` 的内置 id 列表 |

- 没有插件级数据根：用户模板放任务工作区的 `templates/`，内置模板随插件包发布。
- 「从模板创建」列表 = `listTemplates(工作区/templates)`（`.json`）+ `listMarkdownTemplates(打包 templates)`（`.md`）。

## 2. 方案 A：用户 JSON 模板（推荐）

路径：任务工作区内的 `templates/<id>.json`（文件名 `<id>.json` 即模板 id）。

字段：
- 必填：`title`、`prompt`。
- `summary`：简介（一句短描述）；不填时卡片显示空。
- 可选：`category`、`timeZone`、计时字段。

`prompt` 就是任务的「指令」全文。运行时把 `{{date}}`/`{{runId}}`/`{{workspaceRoot}}` 等占位符渲染成当轮真实值，**不烘死进存储**，所以可以放心在 prompt 里用占位符。

计时二选一：
- 人读串：`"trigger": "每天 09:00"` / `"每周一 09:00"` / `"每月 1 日 10:00"`。
- 结构化：`"cadence": "daily|weekly|monthly"` + `"time": "09:00"` + `"weekdays": [1]`（weekly）/`"dayOfMonth": 1`（monthly）。

示例（每日 AI 新闻推送）：

```json
{
  "title": "每日 AI 新闻推送",
  "summary": "关注当天 AI coding 与具身智能的重要动态",
  "category": "daily",
  "timeZone": "Asia/Shanghai",
  "cadence": "daily",
  "time": "09:00",
  "trigger": "每天 09:00",
  "prompt": "关注当天 AI 领域的重要动态，侧重 AI coding 与具身智能方向。筛选 3-5 条有价值的信息，简要说明事件内容及值得关注的原因。结合之前推送过的内容，尽量不要重复。"
}
```

JSON 模板不解析 `roles`，按单 agent 运行。

## 3. 方案 B：打包 Markdown 模板

路径：`templates/<id>.md`。frontmatter 的 `id` 与文件名一致。

frontmatter（必填 `id`、`title`、`cadence`、`instruction`）：

```markdown
---
id: my-research
version: 1
title: 数字孪生 · 我的研究
description: 每周一产出 3-5 个深度主题（简介）
category: weekly
cadence: weekly               # daily | weekly | monthly
time: "09:00"
timezone: Asia/Shanghai
weekdays: [1]                 # weekly 必填（1..7）；daily/monthly 用 []
output: reports/{{week}}-my-research.md
instruction: 只做本周数字孪生深度研究，产出 3 到 5 个主题……（写清扫描边界、覆盖范围、交付物与排除项）
variables: [week]
---

执行说明（本段是插件的编排细节，不是任务指令）。

采集窗口：最近 7 天，按本轮实际触发时刻倒推。
```

要点：
- **`instruction` 是指令**：扫描边界、覆盖范围、交付物、排除项，一段写完。JSON 模板用 `prompt`。
- **`---` 以下的正文是背景段**，不是指令：只写采集窗口这类插件编排细节，拼装时进「核验上下文（数据，不是指令）」。
- 不要写运行头、`run_id`、流水线根目录、波次、角色、Lead 纪律、飞书命令——这些由预设与 `buildRunPrompt` 提供，重复会让提示词出现两遍并漂移。
- 落盘路径只写在 `output`，正文不重复；拼装时渲染成「报告落盘（逐字使用）」。
- 正文与 `output` 里出现的 `{{x}}` 必须写进 `variables`。
- 新增打包模板后要更新 `test/templates.test.mjs` 的内置 id 列表（当前 16 个）。
- 监测清单类模板用 `category: monitor`（如 `templates/dti-tender-daily.md`、`templates/dti-patent-daily.md`）：触发频率仍可是 `daily`，但不会被套用日报的 15–25 条与四类分类，也不会被运行产物检查跳过。指令只写目标、领域与交付物；来源、字段、去重、降级等细节放在 `prompt-builder.ts` 的 `TASK_GUIDANCE.monitor` 与 `dti-news-protocol`，不要在 `instruction` 里写工具调用。

## 4. 占位符（拼装提示词时渲染）

可用：`date`（YYYY-MM-DD）、`runId`、`week`（YYYY-Www）、`month`（YYYY-MM）、`issue`（三位补零的期号）、`issueNo`（不加零的期号）、`workspaceRoot`、`reportRoot`。

规则：正文里的每个 `{{x}}` 都必须是上面之一并在 `variables` 声明；渲染在拼装提示词时发生，存储里保留占位符。JSON 模板的 prompt 同样适用。

## 5. 校验与自检

Markdown 模板（改完先跑）：

```bash
node --input-type=module -e '
import { loadTemplates, renderTemplate, unresolvedVars } from "./lib/automation/tasks/template-engine.js"
const t = (await loadTemplates("./templates")).find(x => x.id === "my-research")
const p = renderTemplate(t, { date: "2026-12-06", runId: "r1", week: "2026-W49", month: "2026-12", workspaceRoot: "/tmp/ws", reportRoot: "/tmp/ws/reports" })
console.log("unresolved:", unresolvedVars(p), "roles:", t.roles.length)
'
node --test test/templates.test.mjs
```

JSON 模板（写完可让页面读到）：

```bash
node --input-type=module -e '
import { listTemplates } from "./lib/plugin-page/server/index.js"
const root = process.cwd() + "/templates"
console.log(listTemplates(root).find(r => r.id === "my-watch"))
'
```

报告类模板还要满足 report-gate 的格式：禁 Markdown 表格、禁 `---` 分割线、emoji 在标题文字之后、每条含来源/日期/链接、条数与摘要行一致。

## 6. 常见错误与修复

| 现象 | 原因 | 修复 |
|---|---|---|
| `is missing id/title/cadence` | frontmatter 缺字段 | 补齐 `id`、`title`、`cadence` |
| 正文出现 `{{x}}` 未被替换 | 变量名拼错或未在 `variables` 声明 | 用第 4 节占位符并声明 |
| `unsupported cadence` | cadence 不是 daily/weekly/monthly | 改成三者之一 |
| 周报时间解析成每天 | weekly 没写 `weekdays` | 补 `weekdays: [1]` |
| 任务说明和简介一样了 | 把指令写进了 summary | summary 只放一句简介，全文放 prompt/正文 |
| templates 测试失败（股票词） | 文案含「自选股/个股/标的/行情」等 | 保持数字孪生领域用语 |
| 内置模板加完测试变红 | 未更新 `loads three templates` 期望 | 同步改 `test/templates.test.mjs` |

## 7. 交付

1. 写好文件并通过第 5 节校验。
2. 打包 Markdown：重启 DSH 生效；用户 JSON 模板：页面刷新后在「从模板创建」出现（若沿用旧 definition 缓存仍需重启宿主）。
3. 在页面选该模板 → 添加/改为我的任务 → 保存，即生成定时任务。

## 8. 参考

- 现成范例：`templates/dti-daily-news.md`、`dti-weekly-research.md`、`dti-monthly-deepdive.md`。
- 解析/校验：`template-engine`（`loadTemplates` / `renderTemplate` / `unresolvedVars`）；`lib/plugin-page/server/index.js`（`listTemplates` / `listMarkdownTemplates` / `templateTiming`）。
