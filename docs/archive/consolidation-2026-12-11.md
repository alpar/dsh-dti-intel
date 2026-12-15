# 飞书投递单一组件化与共用提炼（2026-12-11）

这次事故的表象是「任务里推出去的卡片没有日期，设置页点测试推送却有」。根因不在日期格式，而在**同一件事有两份实现、两个入口**：卡片组装只写在脚本里，真实运行又把上一轮留下的旧脚本复制出来执行。所以这一轮做两件事：把投递收成一个组件、一个入口；然后把同类的重复实现盘一遍，能合并的合并，不能合并的写清为什么。

## 1. 事故链路

1. 运行提示词只写「调用飞书投递脚本 `dsh_feishu_send.mjs`」，没给路径。
2. Agent 在工作区里找到了上一轮复制到 `runs/<run_id>/_work/` 的同名脚本，复制成 `_work/dsh_feishu_send_policy.mjs` 后执行。
3. 那个副本是加时间戳之前的版本，于是卡片标题靠 `--title` 手写、副标题只有「DSH 自动生成」。
4. 设置页的测试推送调用 `findSendScript()`，解析到插件包内的脚本，所以是对的。

判定：只要「入口」靠搜索而不是靠固定路径，只要「卡片怎么拼」不只在一处，这个偏差就会再次出现。

## 2. 现在的契约

| 层 | 位置 | 职责 |
| :-- | :-- | :-- |
| 组件 | `src/automation/reports/feishu-card.ts` | 大标题、周期、触发文案、生成时间、`cardMeta()`、`deliveryArgs()`、`deliveryCommandLine()` |
| skill | `preset/dsh-dti-intel/skills/dti-feishu-delivery/` | 规程 `SKILL.md`（唯一入口、参数、空跑、失败码、边界）与随包发布的脚本 |
| 传输 | 该 skill 的 `scripts/dsh_feishu_send.mjs` | 读参数 → 调组件 → 交给 `dsh-plugin-feishu-im`；不拼标题、不读任务表 |
| 调用方 | 页面 `feishu.test`、运行提示词、`promptFor` 预览 | 一律用 `deliveryArgs()` / `deliveryCommandLine()` 生成参数 |

投递能力随包发布：脚本放在 skill 目录里，skill 交给主预设的角色 skill 目录，agent 读规程即可执行。工作区里因此不再有任何「投递实现」——只有本轮产物。

固定路径来自 `paths.ts#sendScriptPath()`，它按模块自身位置解析 `<包>/scripts/dsh_feishu_send.mjs`，符号链接安装、源码检出、打包 profile 都指向同一文件。

调度事实由调用方以参数传入（`--schedule`、`--time-zone`），因为脚本是独立进程，读不到宿主 storageDomain 里的任务表——这也是上一版 `tasks.json` 回退永远失效的原因。

## 3. 合并掉的重复

- **报告大标题**：卡片解析（`reportHeading` 的私有两段正则）与页面 `reportTitle` 各写一份，且规则已出现差异（页面剥 emoji、卡片保留，页面允许 `###`、卡片不允许）。现在统一为 `report-contract.ts#reportHeading(content, { levels })`：同一解析器，层级与装饰由调用方选择。
- **报告周期**：脚本的 `periodForReport` 与页面的 `reportPeriodOf` 各写一套文件名语法。现在统一为 `report-contract.ts#reportPeriodToken()`，`reportPeriodOf` 变成薄封装。
- **投递参数**：页面手拼 `['--report', …, '--task', …]`，提示词另写一句自然语言说明。现在同一函数生成，测试直接比对两边命令行逐字相同。
- **跨 profile 找包**：脚本自带一段 profile 扫描，`paths.ts#resolveProfilePackage` 已有一份。脚本改为调用后者（多一次 import，少一份实现）。
- **标题长度上限**：脚本 `TITLE_MAX` 与卡片组件重复，现在只有 `CARD_TITLE_MAX`。

## 4. 有意保留、不合并的

- **触发文案三种**：卡片 `triggerLabel`（`每日 08:00`，单行紧凑、无时区）、任务列表 `describeTrigger`（`每天 08:00 · Asia/Shanghai`，还要处理 cron/every/at）、模板目录 `describeCadence`（`每周一、三 09:00`，输入是模板 frontmatter）。三者寄存器不同、输入结构不同，硬合并会让页面文案跟着变；已在各自注释里写明分工。
- **日期格式三种**：`formatLocal`（`YYYY/MM/DD HH:mm`，提示词展示）、`schedule-calc` 的 en-US（算调度点）、`stampText`（`YYYY-MM-DD HH:mm`，卡片）。前者用 zh-CN 输出斜杠，卡片必须 en-CA + `h23` 才是 24 小时零填充（zh-CN 会把午夜写成 24:00），换实现会改可见文本。
- **`shadow/p5-drill/**/scripts/dsh_feishu_send.mjs`**：演练留档，被 `p5-manifest.json` 与 `p5-switch` 测试引用，不在任何执行路径上，删了会让演练证据失效。

## 5. 清掉的旧物

| 对象 | 数量 | 依据 |
| :-- | :-- | :-- |
| 工作区 `runs/*/…/dsh_feishu_send_*.mjs` | 7 | 每次运行复制的旧版本，事故直接来源；运行记录只引用 `feishu_send_result.json` |
| 退役根 `~/.dsh/automation/digital-twin-intel-pipeline/scripts/dsh_feishu_send.mjs` | 1 | 退役树，`findSendScript` 已不再回退 |
| `findSendScript` 的退役根兜底 | 1 处 | 与「只认插件包」冲突，删 |
| `regen-report-html.mjs` 的退役根默认值 | 1 处 | 默认改当前目录，缺 `reports/` 报错退出 |
| `scripts/dsh_feishu_send.mjs` 的独立位置 | 1 处 | 移进 skill 目录，投递规程与脚本同处发布 |

`backfill-run-errors.mjs` 没有删：它指向退役树的 `runs.jsonl`，但那份历史数据仍在（51 个 run），是迁移后唯一的错误回填路径，且有测试守着。它不在任何运行时路径上，误跑只会重写那份历史文件。

## 6. 验收

- `npm test`：672 项通过，其中新增 15 项（组件行为、两路同参、提示词门禁）。
- `npm run check:compat`：8/8；`npm run check:pack`：222 文件。
- 真实报告 dry-run：标题取报告 H2「📰 政策情报日报 2026-12-11」，副标题「DSH 自动生成 · 每日 08:00 · 2026-12-11 13:42」。
- `--help` 只打印用法；缺 `--report` 返回 `NO_REPORT` 并退出 1。