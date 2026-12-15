# DTI 重构 · dsh team 开发计划

> 版本：1.0 · 2026-12-04 10:15 (GMT+8)
> 输入 A：会话记忆 `session-84ea1f18-58c7-4add-a95c-25d3d96ff181`（52 轮 / 11,484 条记录）
> 输入 B：`dsh-dti-intel/refactor-plan.md`（389 行 / v1.0 / 2026-12-04 09:46）
> 代码基线：`main` @ `b928970d99a019868bfc853ca6a79fe29c32fcbe`，28 个测试文件 / 267 用例
> 输入哈希：`refactor-plan.md` = `d0a6110e…c5f8f3`；会话原始包 = `e0a4d0e0…3852d`
> 计划性质：只读调研后形成的执行计划，本文件不修改任何生产代码。

---

## 0. 输入读取记录（先读原文，不用摘要替代）

### 0.1 会话记忆原文

读取路径：`~/.dsh/sessions/--Users-alpar.wen-Documents-deepseek-harness-default-workspace--/session-84ea1f18-58c7-4add-a95c-25d3d96ff181/session.v4.jsonl.zstd`
解压后：48 MB / 11,484 行；`turn/start` 52 次；第 50–52 轮为决策包、执行引擎设计、重构方案三轮原文。

| 记忆位置 | 原文摘录 | 对计划的约束 |
|---|---|---|
| T36 用户（turn 36 起点 seq 7394） | “1、任务只能从任务列表下面的模板列表引导添加 2、每个模板添加从任务后，就从模板列表隐藏，这个任务被删除才会恢复显 3、任务的内部逻辑在任务模板内就做了封装” | 任务必须模板驱动；模板 frontmatter 是引擎可解析的结构，不能靠正文正则。对应 S4 |
| T42 用户（turn 42 起点 seq 8910） | “1、去重逻辑在后端 2、飞书在插件详情页配置，然后在任务详情页配置是否开启飞书推送，推送逻辑依然在后端模块，任务详情这边只是开关” | 去重、飞书推送必须在后端消费配置；任务侧只保留开关。对应 S8 |
| T49 用户（turn 49 起点 seq 10639） | “仅交易日 这个不需要参考，这个与股市无关” | 不引入交易日历、交易日判断；列入非目标 |
| T50 用户（seq 10746，turn 50 起点） | “产出 dti 重构决策包：先横向比较 capgen 与 dti，再基于 dti 已有功能给出全面优化重构方案。” | 决策包必须逐条有出处；配置断层是首要问题 |
| T50 助手最终结论 | “核心发现：DTI 的配置层断在半空。”“17 项配置、完整 schema、4 分区 UI、中英文案，但 `apply()` 是空函数——没有任何执行路径读这些值。” | S8 必须验证 `ctx.config` 真被读取，不能只做 UI |
| T51 用户（seq 11076，turn 51 起点） | “1、任务模板+任务+子智能体（非 预制 agent） 2、任务运行 不是把任务添加到 dsh 的自动化任务，而是内部实现一套自动化任务逻辑 3、任务运行状态及运行日志的记录与查询查看 4、任务被触发后的运行逻辑，也得出详细的设计方案” | 四项硬需求：非预制子智能体、自建调度、三层状态日志、触发时序。对应 S3/S5/S6/S7 |
| T51 助手最终结论 | “核心是三个缺口，每一个都有源码出处。”“约 12.5 天。S1–S5 纯新增不碰现有路径，S6–S7 才是真正切换。” | 阶段划分与工作量基线；但“S1–S5 纯新增”经实测不成立，见 §1-D9 |
| T52 用户（seq 11283，turn 52 起点） | “输出一份可直接执行的完整重构方案……输出 Markdown，文件名 refactor-plan.md。” | 本计划以该文件为输入 B；不重复其原文，只引用条目并校正 |
| T52 助手最终结论 | “32/32 条改动带分析编号（100%）”“新增 11 个文件、修改 14 个、不动 9 个。” | 可追溯性基线；文件计数经复核为 12 个新增，见 §1-D10 |

### 0.2 `refactor-plan.md` 关键条目

| 行号 | 内容 | 本计划引用处 |
|---|---|---|
| L3–L6 | 版本 1.0、分支 `main`、commit `b928970`、当前 267 测试全过、未提交改动不触及核心执行模块 | §1-D1、§4 基线冻结 |
| L14–L28 | A1–A7 / B1–B7 结论对照：配置 17 项无消费、267 用例、无版本约束、完全依赖 `ctx.schedule`、预制 `agentPreset`、运行记录靠外部 HTTP | §2 目标、§5 任务卡 |
| L32–L48 | 冲突 1：`task-service.js` 该不该动；裁决以 B 为准；12 处 `schedule` 调用分布在 L76/77/138/139/211/212/216/217/244/245/254/255 | §1-D3、I1 |
| L50–L59 | 冲突 2：配置断层排执行层之后，因为 Runner 才是 17 项配置的第一个真实消费方 | §2-G9、I4 |
| L61–L71 | 证据缺口 G1–G5：`startActivation` 无类型声明、DSH 两版本不一致、波次状态无现成实现 | §1-D6/D7、§8 |
| L77–L86 | 六个可验证目标 T1–T6 | §2 目标表 |
| L88–L99 | 边界：不照搬 CapGen、不改 `report-gate`/`dedup`/`feishu`、不改 38 个端点、不引入新依赖 | §3、§1-D4/D5 |
| L102–L135 | 目标架构：scheduler / schedule-calc / runner / subagent-orchestrator + 三层存储 | §5 DAG、§4 写作用域 |
| L143–L152 | S0–S9 阶段表（S0 探针、S1 触发计算、S2 Runner 骨架、S3 子智能体、S4 波次、S5 三层状态、S6 调度器、S7 切换、S8 配置、S9 页面） | §5 任务卡 |
| L160–L164 | S0：`scripts/probe-subagent-api.mjs` 打印 `ctx.subagents` 可用方法 | §1-D8、E0 |
| L166–L171 | S1：`schedule-calc.js` + `test/schedule-calc.test.mjs` | E1 |
| L173–L178 | S2：`runner.js` + `test/runner.test.mjs`，成功/失败/超时三条路径 | E2 |
| L180–L186 | S3：`subagent-orchestrator.js`、`role-guard.js` 改、测试断言无 `agentPreset` | O1 |
| L188–L197 | S4：`runner.js` 改、三个模板 frontmatter 加 `roles`、`template-engine.js` 解析、`templates.test.mjs` | O2 |
| L199–L206 | S5：`run-record.js` 新增、`plugin-page/data.js` 改、`run-record.test.mjs` | R1 |
| L208–L214 | S6：`scheduler.js`、`automation/index.js` 挂定时器、`scheduler.test.mjs` 防重入与双写一致 | R2 |
| L216–L223 | S7：`task-service.js` 删除 12 处 `schedule` 调用、`automation/index.js` 改 `dti_task_create`、`plugin-page/index.js` 改 `/task/save` 与 `/task/action` | I1–I3 |
| L225–L232 | S8：`runner.js` 读 `ctx.config`、`feishu.js` 接收 config、`config/index.js` 的 `apply` 实注入、`config-consumption.test.mjs` | I4 |
| L234–L240 | S9：`plugin-page/index.js` 新增 `/runs/:id/waves`、`/scheduler/status`，`client.js` 展示波次 | P1 |
| L246–L248 | 改动统计：新增 11、修改 14、不动 9 | §1-D10 |
| L296–L303 | 每阶段通用命令：`npm test` ≥267、`npm run check`、`check:rubric` 100%、`check:compat` 8/8、`check:pack` 54/0 | §6-C11 |
| L307–L318 | 阶段专项命令与判据（S0–S9） | §6-C1–C10 |
| L322–L332 | 端到端：`runOnce` 单波次、`test -f runs/*/out.txt` | §6-C12 |
| L338–L353 | 回滚矩阵：S0–S9 各自回滚动作，整体 `git revert b928970..HEAD` | §7 |
| L359–L366 | 风险：G2 版本不一致、自建调度漏跑、时区/DST、子智能体失败静默、写竞态、测试回归 | §7 风险表 |
| L370–L381 | 不做什么：不重构 report-gate/dedup/feishu、不改 38 个端点、不照搬 CapGen、不引入依赖、不做多租户/分布式 | §3 非目标 |

### 0.3 读取结论

两份输入均可读，未触发“停止并列出缺失项”的条件。但 `refactor-plan.md` 与当前仓库存在 11 处需要先校正的事实差异（§1）；团队必须按校正后的任务卡执行，不能按原文直接派工。

---

## 1. 事实校正台账（执行前必须处理）

| 编号 | `refactor-plan.md` 原文 | 实测证据（2026-12-04 10:00–10:15） | 本计划处理 |
|---|---|---|---|
| D1 | L6：“未提交改动不触及核心执行模块（`git diff --name-only` 已核实）” | `git status --porcelain` 共 14 项；`automation/index.js` +85/−4，含 `schedule.create` 与 `agentPreset: 'digital-twin-intel'`；`automation/lib/template-engine.js` +3 | F0 先把当前工作树整体快照到 `refactor/dti-engine` 分支并打标签；不把未提交改动混入 S7 提交 |
| D2 | L82 T2：“`grep -c "agentPreset" automation/lib/*.js` 只在 role-guard 出现” | `role-guard.js:2`、`task-service.js:143`、`template-engine.js:44/45/55`；三个模板 frontmatter 都含 `agentPreset: digital-twin-intel` | O2 从模板与 `template-engine.js` 删除该字段；I2 删除 `dti_task_create` 返回值中的 `agentPreset`；验收改为按文件分别断言（C4/C8） |
| D3 | L46/L220：“实际 12 处调用” | 仅统计 `task-service.js`；仓库全量 36 处：`task-service.js` 12、`automation/index.js` 2、`plugin-page/index.js` 22 | S7 拆成 I1（12）、I2（2）、I3（22）三张任务卡，总范围按 36 处计 |
| D4 | L94：“不改 38 个端点”与 L222：“`/task/save`、`/task/action` 改”自相矛盾 | `plugin-page/index.js` 实测路由分支 25 个；`schedule` 触点分布在 `/tasks`、`/task/prompt`、`/notices`、`/templates`、`/summary`、`/task/save`、`/task/action`、`/task/from-template` 8 个路由及 `getTaskService` 帮助函数 | 边界改为：不改路由结构；I3 迁移上述 8 个既有读写端点；P1 只新增 2 个端点。38 的口径【待补：计数定义】 |
| D5 | L93：“不改 `feishu.js`”与 L230：“`feishu.js` 改”自相矛盾 | 当前 `feishu.js` 只有 webhook 单通道，配置层有 appId/secret/chatId 等应用模式字段 | I4 只给 `feishu.js` 增加可选 `config` 参数，保留原 webhook 签名与逻辑；是否实现应用模式【待补：产品确认】 |
| D6 | L65 G1：“`startActivation` 无类型声明” | app `0.2.2-rc.5` 存在 `SubagentActivationSpec`：`provider`/`label`/`signal`/`delivery` 必填，`name` 可选；定义在 `dsh-subagent/lib/typert.host.js:791`；调用处 `dsh-tool-subagent/lib/index.js:468` | G1 降级为“rc.1 运行时一致性待 S0 探针”；静态类型不再作为未知 |
| D7 | L263 双写比对：`const theirs = task.carrierNextFireAt; // 宿主算的` | `carrierNextFireAt` 在仓库与 DSH 安装包均零命中，只出现在本方案 | E0 探针必须记录 `ctx.schedule.list({})` 实际返回字段；R2 不得按不存在的字段编码。【待补：宿主是否暴露 `nextFireAt`】 |
| D8 | L164：`node scripts/probe-subagent-api.mjs` 打印 `ctx.subagents` | 独立 Node 脚本没有插件 `ctx`；`ctx` 只在 `apply(ctx)` 生命周期中存在 | E0 改为“临时插件探针工具”方案：在 `automation/index.js` 临时注册 `dti_probe_subagents`，S0 完成后删除；脚本只作记录与断言。【待补：宿主是否支持临时工具注册】 |
| D9 | L154：“S0-S5 全是纯新增，不碰现有文件” | S3 要改 `role-guard.js`（L185）；S5 要改 `plugin-page/data.js`（L205） | 阶段属性改为：S0–S2 纯新增；S3–S5 含小范围修改，回滚按 `git revert <S3/S4/S5-commit>` |
| D10 | L246–L247：“新增文件 11：5 个 lib + 1 个探针 + 5 个测试” | 实际新增测试 6 个：S1/S2/S3/S5/S6/S8 各 1 个；5+1+6=12 | 计划按 12 个新增文件计；`config-consumption.test.mjs` 被漏计 |
| D11 | L318 S9 验收：`curl localhost/runs/:id/waves` | 实际页面路由前缀是 `/dti-page`，端口由宿主分配；`localhost/runs/...` 缺前缀 | P1 验收改为 `curl http://127.0.0.1:<port>/dti-page/runs/<runId>/waves`；端口【待补】 |

---

## 2. 开发目标（可验收）

| ID | 目标 | 验收命令/测试 | 通过判据 | 来源 |
|---|---|---|---|---|
| G0 | 基线冻结：工作树干净，重构前状态可恢复 | C0 | `git status --porcelain` 为空；`npm test` 267/267；tag `pre-refactor-baseline` 存在 | refactor L3–L6；T52 结论 |
| G1 | S0 探针：确认 rc.1 运行时 `ctx.subagents.startActivation` 可用，并记录 `ctx.schedule.list` 条目字段 | C1 | 输出含 `startActivation: function`；`scheduleItemKeys` 已写入 `docs/dti-probe.md`；否则触发降级分支 | refactor L65–L71、L160–L164；T51 “三个缺口” |
| G2 | S1 触发计算：纯函数覆盖 daily/weekly/monthly/once 与 DST | C2 | 测试全过；失败用例为 0 | refactor L166–L171 |
| G3 | S2 Runner 骨架：单波次成功/失败/超时三路径可跑 | C3 | 三条路径测试全过；`runs.jsonl` 有对应记录 | refactor L173–L178 |
| G4 | S3 非预制子智能体：`startActivation` 调用不传 `agentPreset`，角色靠 persona + role-guard 拦截 | C4 | 测试全过；`subagent-orchestrator.js` 中 `agentPreset` 零命中；`role-guard.test.mjs` 全过 | refactor L180–L186；T51 第 1 项 |
| G5 | S4 四波编排：模板 `roles` 被解析，波内并行、波间串行 | C5 | `templates.test.mjs` 与 `runner.test.mjs` 全过；三个模板都含 `roles:` | refactor L188–L197；T51 第 1/4 项 |
| G6 | S5 三层状态：run/wave/agent 写入与按 runId 去重读取 | C6 | 三层写入测试全过；同一 runId 多行只取最后一条 | refactor L199–L206 |
| G7 | S6 自建调度：tick、防重入、双写比对 | C7 | 测试全过；`trigger_mismatch` 日志可触发；`useOwnScheduler:false` 能回宿主 | refactor L208–L214 |
| G8 | S7 切换：仓库内 36 处 `schedule` 触点在执行路径清零 | C8 | 3 个文件 grep 合计 0；`task-service`/`plugin-page`/`tools` 测试全过 | refactor L216–L223；本计划 D3 |
| G9 | S8 配置消费：`ctx.config` 在 Runner 中真实读取，`apply()` 不再为空 | C9 | `grep -c "ctx.config" automation/lib/runner.js` ≥1；`export function apply() {}` 零命中；配置消费测试全过 | refactor L225–L232；T50 配置断层 |
| G10 | S9 页面：波次详情与调度器状态可查 | C10 | `runs-page.test.mjs`、`plugin-page.test.mjs` 全过；`/dti-page/runs/:id/waves` 返回 `waves` 数组 | refactor L234–L240；T51 第 3 项 |
| G11 | 端到端：`runOnce` 单波次跑通并写产物 | C11 + C12 | `npm test` ≥267；`check`/`rubric`/`compat`/`pack` 全过；`succeeded 1` 且 `artifact ok` | refactor L296–L332 |

---

## 3. 范围与非目标

### 3.1 范围内

| 范围 | 内容 | 文件/模块 |
|---|---|---|
| 执行层新增 | S0–S2：探针、触发计算、Runner 骨架 | `scripts/`、`automation/lib/schedule-calc.js`、`automation/lib/runner.js` |
| 子智能体与波次 | S3–S4：运行时创建、角色守卫、模板 roles、四波编排 | `automation/lib/subagent-orchestrator.js`、`role-guard.js`、`template-engine.js`、`automation/templates/*.md` |
| 状态与调度 | S5–S6：三层记录、调度器、双写比对 | `automation/lib/run-record.js`、`scheduler.js`、`plugin-page/data.js`、`automation/index.js` |
| 切换 | S7a/b/c：36 处 `schedule` 触点全量迁移 | `task-service.js`、`automation/index.js`、`plugin-page/index.js` |
| 配置与页面 | S8–S9：`ctx.config` 消费、波次页面 | `runner.js`、`feishu.js`、`config/index.js`、`plugin-page/client.js` |

### 3.2 非目标（明确不做）

| 不做 | 理由 | 依据 |
|---|---|---|
| 不照搬 CapGen 6 万行架构 | DTI 6 千行、267 测试；照搬会推倒已验证部分 | refactor L88–L99、A6；T50 “不照搬 CapGen” |
| 不重写 `report-gate.js`/`dedup.js`/`run-status.js` 的逻辑 | 有测试、是纯被调用方 | refactor L93、L248；L370–L381 |
| 不做 `plugin-page` 全量拆分 | 25 个现有路由分支不重排；只迁移 8 个 schedule 触点并新增 2 个端点 | refactor L94；本计划 D4 |
| 不做配置 UI 改造 | `lib/client.js` 364 行 UI 已存在；只补消费方 | refactor L98、L378 |
| 不引入新依赖 | 现有 `schemastery` 足够 | refactor L97、L377 |
| 不做多租户/分布式调度 | 单 profile、单进程场景 | refactor L380–L381 |
| 不做交易日历/仅交易日逻辑 | 用户明确与本插件无关 | 会话 T49 原文 |
| 不修改 `shadow/`、`tools/`、`schemas/` | 与执行层无关 | refactor L96 |

---

## 4. dsh team 编成与协作规则

### 4.1 团队参数

| 项 | 值 |
|---|---|
| 团队名 | `dti-refactor-team` |
| 工作区 | `~/Documents/deepseek-harness/default-workspace` |
| 代码子目录 | `dsh-dti-intel` |
| 分支 | `refactor/dti-engine`（从 `b928970` 创建，F0 快照当前工作树） |
| 团队默认 `permissionPreset` | `workspace-write` |
| 团队默认 `agentPreset` | `standard` |
| `maxMembers` | 6 |
| `maxConcurrency` | 4 |
| `failurePolicy` | `continue`；E0 单独设 `abort_team`（探针失败必须停 S3） |

### 4.2 成员与能力域

| 成员 | 职责 | 任务范围 | 建议模型路由 | 权限 |
|---|---|---|---|---|
| `engine-core` | 探针、触发计算、Runner 骨架 | E0、E1、E2 | `deepseek-account` / `deepseek-v4-pro` / `high` | workspace-write |
| `orchestrator` | 非预制子智能体、角色守卫、四波编排 | O1、O2 | `deepseek-account` / `deepseek-v4-pro` / `high` | workspace-write |
| `runtime` | 三层状态、调度器 | R1、R2 | `deepseek-account` / `deepseek-v4-pro` / `high` | workspace-write |
| `integration` | 36 处 schedule 切换、配置消费 | I1、I2、I3、I4 | `deepseek-account` / `deepseek-v4-pro` / `max` | workspace-write |
| `page` | 页面波次详情与调度器状态 | P1 | `deepseek-account` / `deepseek-flash` / `high` | workspace-write |
| `verifier` | 独立验收、命令矩阵、证据报告；不写生产代码 | V1 | `deepseek-account` / `deepseek-v4-pro` / `high` | workspace-write（只写 `test/acceptance/` 与 `scripts/verify-*`） |

模型路由依据 `dsh_team_models` 当前启用项；若 `deepseek-account/deepseek-v4-pro` 不可用，回退 `group/never-stuck`（`max`），不得临时改用户路由配置。

### 4.3 写作用域与冲突规则

| 文件/目录 | 唯一写入者 | 说明 |
|---|---|---|
| `scripts/probe-subagent-api.mjs`、`docs/dti-probe.md` | `engine-core` | E0 产物；临时工具改动在 E0 结束后撤销 |
| `automation/lib/schedule-calc.js`、`test/schedule-calc.test.mjs` | `engine-core` | E1 |
| `automation/lib/runner.js`、`test/runner.test.mjs` | `engine-core` → `orchestrator` → `integration` | 按 E2→O2→I4 顺序串行，禁止并行写 |
| `automation/lib/subagent-orchestrator.js`、`role-guard.js`、`test/subagent-orchestrator.test.mjs` | `orchestrator` | O1 |
| `automation/templates/*.md`、`template-engine.js`、`templates.test.mjs` | `orchestrator` | O2 |
| `automation/lib/run-record.js`、`test/run-record.test.mjs` | `runtime` | R1 |
| `automation/lib/scheduler.js`、`test/scheduler.test.mjs` | `runtime` | R2 |
| `automation/index.js` | `runtime`（R2）→ `integration`（I2） | 按 R2→I2 串行 |
| `automation/lib/task-service.js`、`test/task-service.test.mjs` | `integration` | I1 |
| `plugin-page/index.js` | `integration`（I3）→ `page`（P1） | 按 I3→P1 串行 |
| `plugin-page/data.js` | `runtime` | R1 |
| `plugin-page/client.js`、`test/runs-page.test.mjs` | `page` | P1 |
| `automation/lib/feishu.js`、`config/index.js`、`test/config-consumption.test.mjs` | `integration` | I4 |
| `test/acceptance/*`、`scripts/verify-refactor.mjs` | `verifier` | 只有 verifier 可写验收测试 |

规则：

1. 同一文件任一时刻只有一个写入者；跨成员文件按上表串行。
2. 实现者可以写自己模块的单元测试，但不得修改 verifier 的验收集。
3. 每个任务独立提交，提交信息 `refactor(engine): S<n> <summary>`；不由成员合并提交。
4. 成员完成后必须调用 `dsh_team_report_task({teamId, taskId, status, summary})`；summary 必须含改动文件、验收命令、结果。
5. Lead 只协调与最终提交，不写生产代码、不做二次验收。

---

## 5. 任务 DAG

### 5.1 依赖图

```flow
F0 -> E1
F0 -> E0
E1 -> E2
E2 -> O1
E0 -> O1
O1 -> O2
O2 -> R1
E1 -> R2
E2 -> R2
R1 -> I1
R2 -> I1
I1 -> I2
I2 -> I3
I3 -> I4
R1 -> P1
I3 -> P1
I4 -> V1
P1 -> V1
```

### 5.2 任务卡

| ID | 阶段 | 所有者 | 写入范围 | 依赖 | 验收命令 | 回滚 |
|---|---|---|---|---|---|---|
| F0 | 基线冻结 | Lead | git 分支/tag，无源码 | — | C0 | 删除分支与 tag；`git checkout main` |
| E0 | S0 探针 | engine-core | `scripts/probe-subagent-api.mjs`、`docs/dti-probe.md`、临时 `automation/index.js` 探针工具 | F0 | C1；失败则 `abort_team` 并走降级分支 | 删除探针文件，`git revert <E0>` |
| E1 | S1 触发计算 | engine-core | `automation/lib/schedule-calc.js`、`test/schedule-calc.test.mjs` | F0 | C2 | `git revert <E1>` |
| E2 | S2 Runner 骨架 | engine-core | `automation/lib/runner.js`、`test/runner.test.mjs` | E1 | C3 | `git revert <E2>` |
| O1 | S3 子智能体编排 | orchestrator | `automation/lib/subagent-orchestrator.js`、`automation/lib/role-guard.js`、`test/subagent-orchestrator.test.mjs` | E0、E2 | C4 | `git revert <O1>` |
| O2 | S4 四波编排 | orchestrator | `automation/lib/runner.js`、`automation/templates/daily-news.md`、`weekly-research.md`、`monthly-deepdive.md`、`template-engine.js`、`test/templates.test.mjs` | O1 | C5 | `git revert <O2>` |
| R1 | S5 三层状态 | runtime | `automation/lib/run-record.js`、`plugin-page/data.js`、`test/run-record.test.mjs` | O2 | C6 | `git revert <R1>` |
| R2 | S6 调度器 | runtime | `automation/lib/scheduler.js`、`automation/index.js`、`test/scheduler.test.mjs` | E0、E1、E2 | C7 | `useOwnScheduler:false` 或 `git revert <R2>` |
| I1 | S7a `task-service` 切换 | integration | `automation/lib/task-service.js`、`test/task-service.test.mjs` | R1、R2 | C8 的 task-service 子项 | `git revert <I1>` |
| I2 | S7b `automation/index.js` 切换 | integration | `automation/index.js`、`test/tools.test.mjs` | I1 | C8 的 tools 子项 | `git revert <I2>` |
| I3 | S7c `plugin-page` 22 触点切换 | integration | `plugin-page/index.js`、`test/plugin-page.test.mjs` | I2 | C8 的 plugin-page 子项 | `git revert <I3>` |
| I4 | S8 配置消费 | integration | `automation/lib/runner.js`、`automation/lib/feishu.js`、`config/index.js`、`test/config-consumption.test.mjs` | I3 | C9 | `git revert <I4>` |
| P1 | S9 页面接入 | page | `plugin-page/index.js`、`plugin-page/client.js`、`test/runs-page.test.mjs` | R1、I3 | C10 | `git revert <P1>` |
| V1 | 独立验收 | verifier | `test/acceptance/*`、`scripts/verify-refactor.mjs` | I4、P1 | C11 + C12 | 不改生产代码；删除新增验收文件 |

### 5.3 S7 全量触点清单（36 处）

| 文件 | 数量 | 位置 | 迁移方式 | 负责人 |
|---|---:|---|---|---|
| `automation/lib/task-service.js` | 12 | L76/77/138/139/211/212/216/217/244/245/254/255 | 删除宿主 `schedule` 调用，改为本地任务表 + 自建调度 | integration（I1） |
| `automation/index.js` | 2 | `dti_task_create` L216、`dti_task_list` L256 | 改读本地任务表；`dti_task_create` 不再 `schedule.create` | integration（I2） |
| `plugin-page/index.js` | 22 | `/tasks`、`/task/prompt`、`/notices`、`/templates`、`/summary`、`/task/save`、`/task/action`、`/task/from-template`、`getTaskService` 帮助函数 | 注入 `taskService`/任务表；删除 `resolveSchedule()` 依赖；页面读写走本地接口 | integration（I3） |

**验收关键**：I3 完成后，`grep -RInE 'schedule\.(list|create|edit|delete|run)' automation/index.js automation/lib/task-service.js plugin-page/index.js` 必须为 0。该口径覆盖方案原文遗漏的 24 处。

### 5.4 建团调用顺序（执行时照此走）

1. Lead 先执行 F0：创建 `refactor/dti-engine` 分支，提交当前工作树快照，打 `pre-refactor-baseline` tag；运行 C0。
2. `dsh_team_create({ name: "dti-refactor-team", workspace: ".../default-workspace", permissionPreset: "workspace-write", agentPreset: "standard", maxMembers: 6, maxConcurrency: 4, failurePolicy: "continue" })`。
3. `dsh_team_models({})` 确认路由；按 §4.2 spawn 六个成员，prompt 中写明：工作目录、任务 ID、文件写作用域、完成后必须 `dsh_team_report_task`、不得新建团队、不得改 verifier 验收文件。
4. 用 `dsh_team_task({ dispatch:false })` 建 E0/E1/E2/O1/O2/R1/R2/I1/I2/I3/I4/P1/V1 的 DAG；E0 设 `failurePolicy:"abort_team"`。
5. `dsh_team_dispatch({ teamId })` 启动第一波（E0 与 E1 并行）；后续由成员 `dsh_team_report_task` 自动解锁。
6. V1 通过后，Lead 按 §7 做一次精简 commit；`dsh_team_report({teamId})` 导出报告给用户。

---

## 6. 验收命令目录

### C0 基线

```bash
cd dsh-dti-intel
git status --porcelain          # 期望空
npm test                        # 期望 267 pass / 0 fail
git tag --list 'pre-refactor-baseline'
```

### C1 S0 探针

```bash
cd dsh-dti-intel
# 方式 A：临时插件工具 dti_probe_subagents 的调用结果
# 期望：startActivation: function
# 期望：docs/dti-probe.md 记录 scheduleItemKeys（含或不含 nextFireAt）
node scripts/probe-subagent-api.mjs   # 脚本负责记录与断言，不单独持有 ctx
```

### C2 S1 触发计算

```bash
cd dsh-dti-intel
node --test test/schedule-calc.test.mjs
```

### C3 S2 Runner 骨架

```bash
cd dsh-dti-intel
node --test test/runner.test.mjs
```

### C4 S3 子智能体编排

```bash
cd dsh-dti-intel
node --test test/subagent-orchestrator.test.mjs test/role-guard.test.mjs
! grep -q "agentPreset" automation/lib/subagent-orchestrator.js
```

### C5 S4 四波编排

```bash
cd dsh-dti-intel
node --test test/templates.test.mjs test/runner.test.mjs
grep -l '^roles:' automation/templates/*.md   # 期望三个模板都命中
```

### C6 S5 三层状态

```bash
cd dsh-dti-intel
node --test test/run-record.test.mjs test/page-data.test.mjs test/run-status.test.mjs
```

### C7 S6 调度器

```bash
cd dsh-dti-intel
node --test test/scheduler.test.mjs
```

### C8 S7 全量切换

```bash
cd dsh-dti-intel
test "$(grep -RInE 'schedule\.(list|create|edit|delete|run)' automation/index.js automation/lib/task-service.js plugin-page/index.js | wc -l | tr -d ' ')" = "0"
node --test test/task-service.test.mjs test/plugin-page.test.mjs test/tools.test.mjs
```

### C9 S8 配置消费

```bash
cd dsh-dti-intel
test "$(grep -c 'ctx.config' automation/lib/runner.js)" -ge 1
! grep -q "export function apply() {}" config/index.js
node --test test/config-consumption.test.mjs test/dedup-feishu.test.mjs
```

### C10 S9 页面

```bash
cd dsh-dti-intel
node --test test/runs-page.test.mjs test/plugin-page.test.mjs
# 真实宿主挂载后：
# curl -s "http://127.0.0.1:<port>/dti-page/runs/<runId>/waves" | grep -q '"waves"'
```

### C11 全量门禁

```bash
cd dsh-dti-intel
npm test
npm run check
npm run check:rubric
npm run check:compat
npm run check:pack
```

通过判据：`tests 267+ pass / 0 fail`；`rubric 100%`；`compat 8/8`；`pack 54 files / 12 required / 0 forbidden`。

### C12 端到端

```bash
cd dsh-dti-intel
node --input-type=module -e "
import { runOnce } from './automation/lib/runner.js';
const r = await runOnce({ taskId:'t1', instruction:'写一句话到 out.txt',
  roles:[{id:'writer', wave:1, output:'out.txt'}] });
console.log(r.status, r.waves.length);
"
test -f runs/*/out.txt && echo "artifact ok"
```

通过判据：`succeeded 1` 且 `artifact ok`。该命令需要真实宿主 `ctx.subagents`，无宿主环境时由 V1 标记【待补：运行环境】。

---

## 7. 风险与回滚

### 7.1 风险登记

| 风险 | 概率 | 影响 | 缓解 |
|---|---|---|---|
| rc.1/rc.5 版本不一致导致 `startActivation` 不可用 | 中 | 阻塞 S3/S4/S5 | E0 先行；失败则退化为“保留宿主调度 + 只做波次编排”（refactor L361） |
| `carrierNextFireAt` 不存在，S6 双写无法比对 | 高 | S6 设计返工 | E0 记录真实 `ctx.schedule.list` 字段；R2 用实际字段或改“实际触发时间 vs 预测时间”的容差比对 |
| S7 从 12 处扩到 36 处，工作量低估 | 高 | 页面/工具 503 | 拆 I1–I3 三张卡，按文件串行；C8 一次验收清零 |
| 当前工作树 14 项未提交，污染回滚 | 高 | revert 混入无关改动 | F0 先快照到分支并打 tag；S7 提交只包含本阶段文件 |
| 测试 mock 依赖旧 `schedule`，改后测试数下降 | 中 | 回归被掩盖 | 每次改测试先 `node --check`；测试总数不得低于 267；下降即回滚 |
| 自建调度漏跑/重复跑 | 中 | 用户以为在跑实际没跑 | R2 防重入 + `runningRunId`；S6 双写 7 天；页面显示 `nextFireAt` |
| 时区/DST 计算错误 | 中 | 特定日期漏跑/重复 | S1 纯函数 + 跨日/跨周/跨月/跨年/DST 用例 |
| 子智能体失败静默 | 高 | 波次卡住无提示 | 每波结束校验 output 文件存在；波失败标记后续 `blocked` |
| 波次状态写入竞态 | 低 | 同 runId 两条终态 | 单写入者：只有 Runner 写 `runs.jsonl`/`waves.jsonl` |
| 配置 `apply()` 改动破坏现有配置卡 | 中 | 详情页配置消失 | C9 + `config-card.test.mjs`；配置 schema 只增描述不改字段 |
| 飞书双模式合并破坏现有推送 | 中 | 用户收不到报告 | `feishu.js` 只加可选参数，保留原 webhook 路径；旧路径一个版本 |
| 7 天双写观察无法在开发期完成 | 高 | 不能宣称 S7 完全上线 | 将“连续 7 天无 trigger_mismatch”设为发布门禁，不在 V1 开发验收内塞入 |

### 7.2 回滚矩阵

| 阶段/任务 | 回滚动作 | 影响 |
|---|---|---|
| F0 | `git checkout main && git branch -D refactor/dti-engine && git tag -d pre-refactor-baseline` | 仅删除快照分支，不改 main |
| E0 | `git revert <E0-commit>`；删除 `scripts/probe-subagent-api.mjs`、`docs/dti-probe.md` | 无生产影响 |
| E1 | `git revert <E1-commit>` | 纯新增，无影响 |
| E2 | `git revert <E2-commit>` | 纯新增，无影响 |
| O1 | `git revert <O1-commit>` | `role-guard.js` 恢复原 preset 识别 |
| O2 | `git revert <O2-commit>` | 模板回到无 `roles` 版本 |
| R1 | `git revert <R1-commit>` | `data.js` 恢复原读取 |
| R2 | `ctx.config.useOwnScheduler = false`；或 `git revert <R2-commit>` | 立即回宿主调度，无需改代码 |
| I1 | `git revert <I1-commit>` | `task-service` 恢复 schedule 调用，需重启 |
| I2 | `git revert <I2-commit>` | `automation/index.js` 恢复宿主工具 |
| I3 | `git revert <I3-commit>` | `plugin-page` 恢复 schedule 读取，需重启 |
| I4 | `git revert <I4-commit>` | 配置回到空 `apply` |
| P1 | `git revert <P1-commit>` | 页面回到无波次视图 |
| V1 | 删除 `test/acceptance/*` 与 `scripts/verify-refactor.mjs` | 不影响生产 |
| 整体 | `git revert pre-refactor-baseline..HEAD` | 回方案开始前快照，保留 267 测试 |

回滚纪律：每阶段单独提交；提交信息前缀 `refactor(engine): S<n> ...`；不允许把多个阶段压成一个 commit。

---

## 8. 无法核实项（【待补】清单）

| 编号 | 待补内容 | 为什么无法核实 | 谁/何时补齐 |
|---|---|---|---|
| Q1 | 38 个端点的计数口径（实测路由分支 25 个） | 方案与仓库计数不一致，未找到 38 的生成规则 | 用户/架构负责人在 P1 前确认 |
| Q2 | 宿主 `ctx.schedule.list({})` 返回条目是否含 `nextFireAt` 或等价字段 | `carrierNextFireAt` 在仓库与 DSH 包零命中 | engine-core 在 E0 读取真实返回并记录 |
| Q3 | CLI `0.2.2-rc.1` 的 `ctx.subagents` 是否与 app `0.2.2-rc.5` 的 `SubagentActivationSpec` 一致 | 版本不一致，静态源码只覆盖 rc.5 | engine-core 在 E0 探针验证 |
| Q4 | S0 探针在插件内的注入方式（临时工具是否可注册） | 独立 Node 脚本无 `ctx`；方案 L164 未说明 | engine-core 在 E0 先做最小验证 |
| Q5 | 连续 7 天双写观察窗口 | 开发期无法模拟真实 7 天调度 | 发布负责人灰度期执行 |
| Q6 | S9 `curl` 验收的宿主端口与认证方式 | 页面由宿主挂载，端口运行时分配 | page 在 P1 运行时记录 |
| Q7 | 飞书应用模式（appId/secret/chatId）是否必须保留，或只保留 webhook | 方案 S8 与现有 `feishu.js` 单通道不一致 | 用户/产品在 I4 前确认 |
| Q8 | 当前 14 项未提交改动的归属与保留意图 | 其中 `automation/index.js` 是核心执行接口，不能擅自丢弃 | Lead 在 F0 前与用户确认提交策略 |
| Q9 | 模板 `agentPreset` 字段是保留兼容还是彻底删除 | 方案 T2 与现有模板 frontmatter 冲突 | 用户/架构负责人在 O2 前确认；本计划默认删除 |
| Q10 | 端到端 C12 所需真实 DSH 运行环境（profile/凭据/端口） | 当前 CLI 与 app 运行时版本不一致 | verifier 在 V1 前确认 |

---

## 9. 交付自检（对应用户验收标准）

| 检查项 | 本计划证据 | 结论 |
|---|---|---|
| 输入读取 | §0.1 会话 52 轮/11,484 条、T36/T42/T49/T50–T52 原文；§0.2 `refactor-plan.md` L3–L389 条目 | 通过 |
| 目标可验收 | §2 G0–G11 每项目标均绑定 C0–C12 命令与通过判据 | 通过 |
| 计划可执行 | §5 任务卡含文件、所有者、依赖、验收、回滚；§7 回滚矩阵逐阶段可执行 | 通过 |
| 无法核实项 | §8 Q1–Q10 全部标【待补】并指定补齐人/时点 | 通过 |

**一句话结论**：这份 dsh team 计划的底层逻辑是“先校正事实，再冻结基线，再按 36 处 schedule 触点拆 14 张任务卡”。S0 探针与 S7 全量迁移是两个硬门禁；任一失败，按 §7 回滚，不允许带病进入下一阶段。
