# DTI 重构方案

> 版本：1.0 · 2026-12-04 09:46 (GMT+8)
> 代码库：`dsh-dti-intel`，分支 `main`，commit `b928970`
> 依据：分析A《DTI 重构决策包》、分析B《DTI 任务执行引擎设计方案》，编号 A1-A21、B1-B7
> 执行前提：当前 267 测试全过；未提交改动不触及核心执行模块（`git diff --name-only` 已核实）

---

## 0. 输入核对

### 0.1 两次分析的结论对照

| 编号 | 来源 | 结论 | 状态 |
|---|---|---|---|
| A1 | 分析A §1.5 | `config/index.js` 17 项配置有 UI 无消费，`apply()` 为空 | 已核实 |
| A2 | 分析A §1.5 | 两套配置字段不重叠（17 项 vs 6 项） | 已核实 |
| A3 | 分析A §1.4 | CapGen 零测试，DTI 28 文件/267 用例 | 已核实 |
| A4 | 分析A §1.2 | DTI peer 依赖无版本约束（`*`） | 已核实 |
| A5 | 分析A §2 | 21 项功能映射到 20 个模块 | 已核实 |
| A6 | 分析A §3.1 | 不照搬 CapGen 架构 | 判断 |
| B1 | 分析B §0 | 完全依赖 `ctx.schedule` | 已核实 |
| B2 | 分析B §0 | 用 `agentPreset` 创建会话（预制） | 已核实 |
| B3 | 分析B §0 | 运行记录靠外部 HTTP 上报 | 已核实 |
| B4 | 分析B §1.4 | `startActivation` 省略 `agentPreset` 可继承父预设 | 已核实（源码注释） |
| B5 | 分析B §2.2 | 触发判据做成纯函数 | 设计 |
| B6 | 分析B §3.2 | 需新增波次级状态 | 设计 |
| B7 | 分析B §4.1 | 七步运行时序 | 设计 |

### 0.2 冲突与裁决

**冲突 1（关键）：`task-service.js` 该不该动**

| 分析 | 结论 | 出处 |
|---|---|---|
| A | F3「任务服务」→ **保持**，无迁移动作 | 分析A §2.1 |
| B | 4 类 schedule 调用**全部替换** | 分析B §0 |

**裁决：以 B 为准，但修正数量。**

理由：A 的「保持」建立在「不重构执行层」的前提下；B 改变了这个前提。两者不矛盾，是前提不同。

**同时修正 B 的两个数据错误**：

1. B 写「4 类调用」，实际是 **5 类操作**：`create`×2、`edit`×6、`list`×2、`run`×2、`delete`×1（`delete` 在 `task-service.js:245` 的 `schedule.edit` 里以 `action:'delete'` 形式出现）。
2. B 的「4 类」低估了总量：实际 **12 处调用**（`grep -oE "schedule\.(list|create|edit|delete|run)"` 计数），分布在 12 行（`76/77/138/139/211/212/216/217/244/245/254/255`）。

方案按 **12 处**计。这个修正影响 S7 的工作量估算：删 4 处和删 12 处不是一个量级。

**冲突 2：配置处理的优先级**

| 分析 | 结论 |
|---|---|
| A | P1 优先修配置断层（0.5–5 天） |
| B | 未涉及配置，聚焦执行层 |

**裁决：配置断层排在执行层之后。**

理由：A 把配置断层列为「用户可见的谎」，判断正确；但 B 的自建执行层会让 `config` 的 17 项**第一次有真实消费方**（`reportLimit`/`dedupWindowDays`/`pushEnabled` 都要被 Runner 读）。先建消费方，配置才有意义。若先修配置，会为不存在的消费者设计接口。

### 0.3 证据缺口（缺什么列什么）

| 缺口 | 影响 | 处理 |
|---|---|---|
| G1：`startActivation` 无类型声明 | 参数形态只从调用处推断（`dsh-tool-subagent/lib/index.js:468`） | 方案 S1 阶段先写探针验证，不通过则改回宿主 schedule |
| G2：DSH 版本不一致 | app 内置 `0.2.2-rc.5`，`dsh` CLI 为 `0.2.2-rc.1` | **必须先用运行中的版本验证 API**，见 S0 |
| G3：无开放 issue 数据 | 无法知道已知 bug | 不依赖 issue，只依赖源码与测试 |
| G4：CapGen 工具数未清点 | 不影响本方案（不照搬） | 不补 |
| G5：波次级状态无现成实现 | B6 是设计，无代码验证 | S2 阶段先做最小原型 |

**G2 是阻塞级缺口**：两个 rc 版本间 `subagents` 服务可能有差异。S0 必须先跑通探针，否则整个方案的地基不稳。

---

## 1. 重构目标与边界

### 1.1 目标（可验证）

| 目标 | 验证方式 | 依据 |
|---|---|---|
| T1 任务不再托管给宿主 schedule | `grep -c "schedule\." automation/lib/task-service.js` 返回 0 | B1 |
| T2 子智能体运行时创建，不用预制 preset | `grep -c "agentPreset" automation/lib/*.js` 只在 role-guard 出现 | B2 |
| T3 运行记录由引擎自写 | `grep -c "/runs/append"` 只在兼容端点出现 | B3 |
| T4 波次级状态可查 | `GET /runs/:id/waves` 返回 waves 数组 | B6 |
| T5 配置第一次被消费 | `grep -c "ctx.config" automation/lib/runner.js` ≥ 1 | A1 |
| T6 现有 267 测试不减少 | `npm test` 仍 267 全过 | A3 |

### 1.2 边界（明确不做）

| 不做 | 理由 | 依据 |
|---|---|---|
| 不照搬 CapGen 的 6 万行架构 | 规模差 10 倍，照搬会推倒已验证部分 | A6 |
| 不改 `report-gate.js`/`dedup.js`/`feishu.js` | 这三个模块逻辑正确、有测试，只作为被调用方 | A5 |
| 不改 `plugin-page` 的 38 个端点 | 页面层与执行层解耦，最后一步才接 | A5 |
| 不改 CapGen | 它是参照物，不是改造对象 | A6 |
| 不改 `shadow/`/`tools/`/`schemas/` | 与执行层无关 | — |
| 不引入新依赖 | 现有 1 个依赖（schemastery）已够 | A3 |
| 不做配置 UI 改造 | 配置的 UI 已存在（`lib/client.js` 364 行），只补消费方 | A1 |

---

## 2. 目标架构

### 2.1 分层

```
┌─ 表现层（不动）
│  plugin-page/client.js        页面 UI
│  lib/client.js                配置 UI（17 项，已存在）
├─ 接口层（最小改动）
│  plugin-page/index.js         38 端点 + 新增 2 个
│  automation/index.js          7 个工具，改为写自己的任务表
├─ 执行层（新增，核心）
│  automation/lib/scheduler.js       定时扫描，决定谁该跑
│  automation/lib/schedule-calc.js   触发时间计算（纯函数）
│  automation/lib/runner.js          一次运行的编排
│  automation/lib/subagent-orchestrator.js  子智能体创建与收口
├─ 领域层（复用，不改）
│  run-status.js / report-gate.js / dedup.js / feishu.js / role-guard.js
└─ 存储层（扩展）
   runs/runs.jsonl              运行级（现有，改为引擎写）
   runs/<runId>/waves.jsonl     波次级（新增）
   runs/scheduler.json          调度状态（新增）
```

### 2.2 数据流

```
scheduler.js ──(到期)──> runner.js ──(按波)──> subagent-orchestrator.js
     │                      │                        │
     │                      ├─> report-gate.js       ├─> startActivation()
     │                      ├─> dedup.js             └─> 收集产物
     │                      └─> feishu.js
     └─> scheduler.json          └─> runs.jsonl + waves.jsonl
```

---

## 3. 分阶段改动顺序

| 阶段 | 内容 | 依赖 | 可独立回滚 | 依据 |
|---|---|---|---|---|
| **S0** | API 探针（验证 `startActivation` 可用） | 无 | 是（纯脚本） | G1/G2 |
| **S1** | `schedule-calc.js` + 测试 | 无 | 是（纯新增） | B5 |
| **S2** | `runner.js` 骨架（单波次） | S1 | 是（纯新增） | B7 |
| **S3** | `subagent-orchestrator.js` | S0/S2 | 是（纯新增） | B4 |
| **S4** | 波次编排（四波） | S3 | 是（纯新增） | B7 |
| **S5** | 三层状态与日志 | S4 | 是（纯新增） | B6 |
| **S6** | `scheduler.js` + 双写比对 | S1 | 是（开关控制） | B5 |
| **S7** | 切换：删除宿主 schedule 调用 | S6 | 是（git revert） | B1 |
| **S8** | 配置消费接入 | S7 | 是（git revert） | A1 |
| **S9** | 页面接入（波次详情） | S5 | 是（git revert） | B6 |

**关键约束**：S0-S5 全是纯新增，不碰现有文件。S6 起才动现有代码。这样即使方案失败，S0-S5 的产出可作为独立模块保留。

---

## 4. 文件级改动清单

### S0：API 探针

| 路径 | 动作 | 依据 |
|---|---|---|
| `scripts/probe-subagent-api.mjs` | **新增**：打印 `ctx.subagents` 的可用方法，验证 `startActivation` 存在 | G1/G2 |

### S1：触发计算

| 路径 | 动作 | 依据 |
|---|---|---|
| `automation/lib/schedule-calc.js` | **新增**：`nextFireAt(trigger, from)`、`isDue(trigger, lastFiredAt, now)` | B5 |
| `test/schedule-calc.test.mjs` | **新增**：跨日/跨周/跨月/跨年/DST 边界用例 | B5 |

### S2：Runner 骨架

| 路径 | 动作 | 依据 |
|---|---|---|
| `automation/lib/runner.js` | **新增**：`runOnce(task, options)`，单波次执行，写 runs.jsonl | B7 |
| `test/runner.test.mjs` | **新增**：成功/失败/超时三条路径 | B7 |

### S3：子智能体编排

| 路径 | 动作 | 依据 |
|---|---|---|
| `automation/lib/subagent-orchestrator.js` | **新增**：`spawnRole(role, context)`，调 `startActivation`，**不传 agentPreset** | B4 |
| `automation/lib/role-guard.js` | **改**：识别键从 preset 名改为 activation name（约 30 行） | B4 |
| `test/subagent-orchestrator.test.mjs` | **新增**：断言调用参数无 `agentPreset` | B4 |

### S4：波次编排

| 路径 | 动作 | 依据 |
|---|---|---|
| `automation/lib/runner.js` | **改**：从单波次扩展为多波次循环，波内 `Promise.allSettled` | B7 |
| `automation/templates/daily-news.md` | **改**：frontmatter 新增 `roles:` 结构化定义 | B7 |
| `automation/templates/weekly-research.md` | **改**：同上 | B7 |
| `automation/templates/monthly-deepdive.md` | **改**：同上 | B7 |
| `automation/lib/template-engine.js` | **改**：解析 `roles` 字段 | B7 |
| `test/templates.test.mjs` | **改**：断言 roles 解析正确 | B7 |

### S5：三层状态

| 路径 | 动作 | 依据 |
|---|---|---|
| `automation/lib/run-status.js` | **不改**（复用九态） | B6 |
| `automation/lib/run-record.js` | **新增**：`writeRun`/`writeWave`/`writeAgent` 三层写入 | B6 |
| `plugin-page/data.js` | **改**：`readRunHistory` 按 runId 去重取最后一条 | B6 |
| `test/run-record.test.mjs` | **新增**：三层写入与去重读取 | B6 |

### S6：调度器

| 路径 | 动作 | 依据 |
|---|---|---|
| `automation/lib/scheduler.js` | **新增**：`tick()` 扫描任务表，双写比对模式 | B5 |
| `automation/index.js` | **改**：挂载 scheduler 的 tick 定时器 | B5 |
| `test/scheduler.test.mjs` | **新增**：防重入、双写比对一致 | B5 |

### S7：切换

| 路径 | 动作 | 依据 |
|---|---|---|
| `automation/lib/task-service.js` | **改**：删除 **12 处** schedule 调用（create×2、edit×6、list×2、run×2、delete×1），改为写自己的任务表 | B1 |
| `automation/index.js` | **改**：`dti_task_create` 改为写任务表，不调 `ctx.schedule.create` | B1 |
| `plugin-page/index.js` | **改**：`/task/save`、`/task/action` 改为操作自己的任务表 | B1 |
| `test/task-service.test.mjs` | **改**：mock 从 schedule 改为本地任务表 | B1 |

### S8：配置消费

| 路径 | 动作 | 依据 |
|---|---|---|
| `automation/lib/runner.js` | **改**：读 `ctx.config` 的 `reportLimit`/`dedupWindowDays`/`pushEnabled` | A1 |
| `automation/lib/feishu.js` | **改**：接收 config 而非独立参数 | A1 |
| `config/index.js` | **改**：`apply(ctx)` 从空函数改为实际注入配置 | A1 |
| `test/config-consumption.test.mjs` | **新增**：断言 `ctx.config` 被读取 | A1 |

### S9：页面接入

| 路径 | 动作 | 依据 |
|---|---|---|
| `plugin-page/index.js` | **新增**：`/runs/:id/waves`、`/scheduler/status` 两个端点 | B6 |
| `plugin-page/client.js` | **改**：运行详情页展示波次 | B6 |
| `test/runs-page.test.mjs` | **改**：断言波次渲染 | B6 |

**改动统计（去重后精确计数）**：

| 类别 | 数量 | 明细 |
|---|---|---|
| 新增文件 | 11 | 5 个 `automation/lib/*.js` + 1 个探针脚本 + 5 个测试 |
| 修改文件 | 14 | 见上表，`runner.js` 与 `plugin-page/index.js` 分阶段先建后改 |
| 不动文件 | 9 | `report-gate.js`/`dedup.js`/`errors.js`/`i18n.js`/`prompt-builder.js`/`task-model.js`/`task-store.js`/`run-status.js`/`lib/client.js` |

**为什么不动这 9 个**：它们有测试覆盖（`report-gate`/`dedup`/`run-status`/`task-model`/`task-store`/`prompt-builder` 各有独立测试文件），改动收益低于回归风险。

---

## 5. 兼容与迁移

### 5.1 双写期（S6）

两个调度器同时运行，比对触发时间：

```js
// scheduler.js 双写模式
const mine = nextFireAt(task.trigger, lastFiredAt);
const theirs = task.carrierNextFireAt;  // 宿主算的
if (mine.getTime() !== theirs.getTime()) {
  log('warn', 'trigger_mismatch', { taskId, mine, theirs });
  // 不切换，继续用宿主
}
```

**退出条件**：连续 7 天无 `trigger_mismatch`，才进 S7。

### 5.2 数据迁移

| 数据 | 迁移方式 |
|---|---|
| 现有 `runs.jsonl` | 不改格式，只改写入方（S7 起引擎写） |
| 现有任务（carrierId 关联） | S7 时把 `carrierId` 保留为只读字段，任务表新增 `ownSchedule` 字段 |
| `scheduler.json` | 首次运行从 `runs.jsonl` 的最后一条推导 `lastFiredAt` |

### 5.3 兼容开关

`automation/index.js` 新增配置项 `useOwnScheduler`（默认 `false`）：

```js
if (ctx.config.useOwnScheduler) { scheduler.start(); } else { /* 用宿主 */ }
```

S6 双写期两个都开，S7 后默认 `true`，S8 稳定后删除开关。

---

## 6. 测试命令与通过判据

### 6.1 每阶段通用

```bash
cd dsh-dti-intel
npm test                    # 必须 ≥ 267 通过
npm run check               # node --check 语法
npm run check:rubric        # 100%
npm run check:compat        # 8/8
npm run check:pack          # 54 文件 / 0 违禁
```

### 6.2 阶段专项

| 阶段 | 命令 | 通过判据 |
|---|---|---|
| S0 | `node scripts/probe-subagent-api.mjs` | 输出含 `startActivation: function` |
| S1 | `node --test test/schedule-calc.test.mjs` | 跨日/跨周/跨月/DST 全过 |
| S2 | `node --test test/runner.test.mjs` | 成功/失败/超时三路径 |
| S3 | `grep -c "agentPreset" automation/lib/subagent-orchestrator.js` | 返回 **0** |
| S4 | `node --test test/templates.test.mjs` | roles 解析正确 |
| S5 | `node --test test/run-record.test.mjs` | 三层写入 + 去重读取 |
| S6 | `node --test test/scheduler.test.mjs` | 防重入 + 双写一致 |
| S7 | `grep -c "schedule\." automation/lib/task-service.js` | 返回 **0** |
| S8 | `grep -c "ctx.config" automation/lib/runner.js` | ≥ 1 |
| S9 | `curl localhost/runs/:id/waves` | 返回 waves 数组 |

### 6.3 端到端

```bash
node --input-type=module -e "
import { runOnce } from './automation/lib/runner.js';
const r = await runOnce({ taskId:'t1', instruction:'写一句话到 out.txt',
  roles:[{id:'writer', wave:1, output:'out.txt'}] });
console.log(r.status, r.waves.length);
"
test -f runs/*/out.txt && echo "artifact ok"
```

**通过判据**：`succeeded 1` 且 `artifact ok`。

---

## 7. 回滚步骤

| 阶段 | 回滚动作 | 影响 |
|---|---|---|
| S0 | `rm scripts/probe-subagent-api.mjs` | 无 |
| S1 | `rm automation/lib/schedule-calc.js test/schedule-calc.test.mjs` | 无 |
| S2 | `rm automation/lib/runner.js test/runner.test.mjs` | 无 |
| S3 | `git revert <S3-commit>`（role-guard 有改动） | 角色守卫恢复 |
| S4 | `git revert <S4-commit>`（模板与 template-engine 有改动） | 模板回到无 roles 版本 |
| S5 | `git revert <S5-commit>` | data.js 恢复原读取 |
| S6 | 配置 `useOwnScheduler: false` | 立即回宿主调度，无需改代码 |
| S7 | `git revert <S7-commit>` | 恢复 schedule 调用，需重启 |
| S8 | `git revert <S8-commit>` | config 回到空 apply |
| S9 | `git revert <S9-commit>` | 页面回到无波次视图 |

**整体回滚**：`git revert b928970..HEAD` 回到方案开始前的状态（保留 267 测试）。

**每阶段单独提交**，提交信息前缀 `refactor(engine): S<n> ...`，便于定位。

---

## 8. 风险

| 风险 | 概率 | 影响 | 缓解 |
|---|---|---|---|
| G2 版本不一致导致 `startActivation` 不可用 | 中 | 阻塞整个方案 | S0 先验证，不可用则退化为「保留宿主调度，只加波次编排」 |
| 自建调度器漏跑 | 中 | 用户以为在跑实际没跑 | S6 双写比对 7 天；页面显示 `nextFireAt` |
| 时区/DST 计算错 | 中 | 特定日期漏跑或重复 | S1 纯函数 + 边界用例 |
| 子智能体失败静默 | 高 | 波次卡住无提示 | 每波结束校验产物文件存在 |
| 波次状态写入竞态 | 低 | 同 runId 两条终态 | 单写入者：只有 Runner 写 |
| 现有测试被破坏 | 中 | 回归 | 每阶段跑全量 267 |

---

## 9. 不做什么

| 不做 | 理由 | 依据 |
|---|---|---|
| 不重构 `report-gate`/`dedup`/`feishu` | 逻辑正确、有测试，只作为被调用方 | A5 |
| 不改 38 个现有端点 | 页面层与执行层解耦，S9 只加 2 个 | A5 |
| 不照搬 CapGen 架构 | 规模差 10 倍 | A6 |
| 不引入新依赖 | 现有 1 个已够 | A3 |
| 不改配置 UI | UI 已存在，只补消费方 | A1 |
| 不处理 CapGen 的 issue | 不是改造对象 | — |
| 不做多租户/多用户 | 单 profile 场景，无需求 | — |
| 不做分布式调度 | 单进程足够 | — |

---

## 10. 一句话结论

这份方案的底层逻辑是：**先把执行层从宿主手里拿回来，配置才有消费方，记录才有真实来源**。

抓手是 S0 探针——它决定整个方案能否成立。颗粒度到文件与行号，闭环靠每阶段 267 测试守住。
