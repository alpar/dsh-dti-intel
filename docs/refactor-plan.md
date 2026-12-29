# DTi 插件重构计划

> 本文件记录重构方案、阶段验收口径与特定基线时点的实测数据，不是现行规范；现行行为以代码、[layout.md](layout.md) 与 [report-format-and-error-pipeline.md](report-format-and-error-pipeline.md) 为准。

## 目标

在保留现有 DSH 插件接口、任务数据和报告格式的前提下，提升宿主兼容性可诊断性、运行可靠性、看板扩展能力和安全回归覆盖。重构按可独立验收的阶段推进，每阶段先补行为测试，再调整实现。除非另有迁移设计，不改变 storageDomain 表结构、工具名、路由契约、模板 ID 和报告格式。

## 范围与非目标

- 范围包括 DSH 宿主契约、运行生命周期、数据源网关、页面读模型、配置与发布校验。
- 插件仍依赖 DSH profile、宿主 session/tool/storageDomain 服务及 `python3`。不将插件改造成 standalone 服务。
- 不新增通知渠道，不重写 Agent 提示词，不搬迁报告正文，不改持久化数据落地方式。
- 未经测量不做大规模文件拆分或缓存替换；模块边界仍按单一职责确定。

## 分阶段实施

### 阶段 0：基线与宿主能力诊断

**目的：**建立仓库测试之外的真实 DSH 验收基线。

**落点：**`scripts/` 新增只读宿主 smoke 检查；`src/automation/assembly.ts`、`src/automation/storage/` 与 `src/plugin-page/service/system.ts` 暴露结构化能力状态；`docs/` 记录支持的 profile/DSH 版本矩阵。

**工作项：**验证 session controller、storageDomain、工具注册、页面服务和 preset 注册；缺失时按必需/可选分别报告。检查不得创建任务、启动 Agent 或发送通知。真实运行测试独立使用专用任务和显式开关。

**验收：**受支持 profile 均能报告能力矩阵；缺失必需服务时有稳定错误码和可操作提示；检查过程不写 domain、不访问外部数据源。

### 阶段 1：运行边界与状态一致性

**目的：**确认配置限额在 session 生命周期中的确切语义，强化取消、超时、重启恢复和产物缺失的可观察性。

**落点：**`src/automation/runs/session-runner.ts`、`run-watchdog.ts`、`run-status.ts`、`run-reconcile.ts`、`src/automation/tasks/task-service.ts`、`src/plugin-page/server/run-model.ts`。

**工作项：**追踪 `runTimeoutMinutes`、`idleTimeoutMinutes`、`maxSteps`、`maxToolCalls` 从配置到宿主调用的完整链路；避免重复计数或未生效。为终态证据、产物检查和 `NO_ARTIFACT` 告警建立表驱动测试。为工作区缺失建立明确状态，不伪造正文或运行成功。

**运行限额：**runner 将墙钟与空闲限额传给 watchdog，并写入 prompt；`maxSteps` 只统计主会话的 step（子 Agent 步骤不计入，避免子角色探索挤占主控预算），`maxToolCalls` 按主 Agent 与子 Agent 的 session tree 合计统计，超过上限时取消整个 session tree 并将运行记为失败。树级停止能力已接到自动化服务层，回归覆盖迟到事件、取消幂等与 runner 收尾。

**验收：**超限场景按约定终止并记录原因；取消 session tree 后不再被迟到通知唤醒；重启恢复状态与 domain 记录一致；缺失产物可辨别且不被记成成功。

### 阶段 2：数据源安全与韧性

**目的：**让每个外部 source 的授权、安全约束和失败状态可追踪。

**落点：**`src/automation/sources/{source-gateway,adapters,http,source-health,source-probe}.ts` 及对应测试；凭据脱敏继续复用现有 secret 工具。

**工作项：**补齐 redirect 到私网、DNS 解析异常、响应上限、超时取消、通配 host 和批量并发用例；统一 adapter 错误分类与可重试语义；记录按 source 的探测成功率/延迟基线。外部探测需限频并可关闭。

**验收：**恶意重定向和私网目标均拒绝；批量调用遵守 deadline/concurrency/per-source 限制；错误分类不含凭据；探测失败不会阻塞其他 source。

### 阶段 3：页面读模型与性能

**目的：**保证运行/报告规模增长时页面延迟与响应体可控。

**落点：**`src/plugin-page/service/board.ts`、`runs.ts`、`reports.ts`，`src/plugin-page/server/paging.ts`、`report-derived.ts` 和 `plugin-page/client-src/`。

**工作项：**建立固定规模 fixture 的冷/热缓存基线；检查 board aggregate 是否携带不必要的完整列表；按需拆成摘要与游标列表，保持现有 UI 的空态、筛选和定位功能。先测量再决定改变默认载荷。

**验收：**建议基准为 2,000 条运行、5,000 条报告索引时 API P95 < 500ms、首屏响应 < 1MB；若当前环境无法稳定达到，记录实测基线和明确的退化门槛。分页无重复、无遗漏，筛选结果总数正确。

### 阶段 4：扩展契约与发布守卫

**目的：**减少新增模板、source 和宿主版本时的漏改。

**落点：**`docs/layout.md`、`test/architecture.test.mjs`、`test/templates.test.mjs`、`scripts/check-dsh-compat.mjs`、`scripts/check-pack.mjs`、`CONTRIBUTING.md`。

**工作项：**把 source 注册、adapter、probe、角色授权和凭据字段的契约检查集中化；维护 DSH/profile 支持矩阵；检查文档与实际配置一致。仅在重复手工同步已形成可测痛点时增加脚手架。

**验收：**缺注册、缺打包资源或缺兼容入口的变更由自动检查指出具体位置；支持矩阵与 CI 使用的宿主版本一致。

## 执行顺序与门禁

阶段 0 → 1 → 2 → 3 → 4。每阶段形成独立提交或 PR，避免同时改变存储、运行和 UI 契约。每阶段至少运行 `npm test`、`npm run check:compat`、`npm run check:pack` 和 `npm run rubric`。涉及 UI 的阶段还必须在真实 DSH 页面截图核验；当前页面鉴权尚未通过，故截图验收需在有效宿主会话中完成。

任何 storageDomain schema 变化必须提供幂等、只补缺口的插件迁移及旧/新记录测试。不得直接修改 `~/.dsh/storages/*.json`。不能把工作区文件作为持久化记录的替代存储。

## 实施进度

| 阶段 | 状态 | 已完成内容 | 尚需验证 |
|---|---|---|---|
| 0 宿主诊断 | 部分完成 | `/health` 返回 required/optional host capability 状态和配置 profile 提示 | 真实 dti-web 页面鉴权与渲染已 smoke 通过；跨 DSH 版本矩阵 |
| 1 运行边界 | 已实现，需宿主 smoke | maxSteps 只统计主会话 step，maxToolCalls 按 session tree 合计；超限记录失败并停止/Drain；共用 session tree stop；回归覆盖 prompt abort | 真实 DSH Agent.cancel 与 drain 的运行行为 |
| 2 数据源安全 | 已实现首批加固 | 固定已验证 DNS 地址连接；跨 origin 清除自定义头；HTTP body 流式大小限制；超时持续覆盖 body 读取；真实 HTTPS 请求 smoke 通过 | 更多 IPv6/DNS 竞态边界 |
| 3 页面性能 | 当前数据规模基线完成 | UI 首屏请求游标分页的 `/reports?limit=20`，不消费返回完整列表的 `/board` aggregate；实测时点 103 份报告、125 次运行的数据见下文 | 大数据量基准；按实测决定是否改读模型 |
| 4 扩展守卫 | 部分完成 | compat/pack/rubric 与全量测试通过；新增 [DSH 实测记录](dsh-compatibility.md) | 更多 DSH 版本/profile 实测；更具体的宿主服务契约检查 |

## 风险登记

| 风险 | 处理方式 |
|---|---|
| DSH RC 版本接口变化 | 按支持矩阵逐版本验证，错误提示包含缺少的服务或方法 |
| 运行/存储数据兼容回归 | 保持既有表与键契约，迁移必须幂等并覆盖旧数据 fixture |
| 外部站点不稳定造成测试抖动 | 单测使用 mock；外网探测单独运行、限频且不作为每次 CI 的硬门禁 |
| UI 分页调整引发历史数据遗漏 | 使用稳定游标，验证重复/遗漏及报告索引更新场景 |
| 端到端测试发送外部通知或消耗资源 | 默认只读；真实任务与推送分开配置，结果明确标注副作用 |

## 当前基线

实测时点基线：HEAD 为 `79ed697`，Node 22.22.0 下 979 项测试通过，compat 8/8、pack 通过、rubric 100%。在 DSH `0.3.0-rc.4` 的隔离 `dti-web` 实例中，鉴权后看板正常渲染，`/health` 返回 200，四项必需服务均可用；可选 `costMeter` 缺失被正确标出。插件配置中的 profile 值仅作为提示，不应当作宿主实际 profile 的权威来源。跨版本验证未完成。

页面性能实测使用该 profile 当前数据（看板显示 103 份报告、125 次运行），每个端点连续读取 6 次，记录中位数、最大样本延迟及最后一次响应体大小：

| 端点 | 中位延迟 | 最大样本 | 响应体 |
|---|---:|---:|---:|
| `/reports?limit=20` | 2 ms | 3 ms | 14,391 B |
| `/runs?limit=20` | 7 ms | 7 ms | 193,387 B |
| `/board` | 21 ms | 21 ms | 1,213,554 B |

`/board` 的 payload 超过 1 MB，但看板客户端读取的是分页 `/reports`，该完整 aggregate 不进入首屏链路。当前保留 `/board` 完整结构以兼容既有 API；运行列表载荷较大，样本延迟低，后续应先在更大记录量下复测，再评估将错误详情改为按需读取。

另用临时 fixture 测量 5,000 份小报告和 2,000 条运行记录，每个端点连续调用 4 次。`/reports?limit=20` 中位 96 ms、最大样本 149 ms、6,927 B；`/runs?limit=20` 中位 5 ms、最大样本 9 ms、6,451 B；`/board` 中位 111 ms、最大样本 115 ms、2,321,767 B。报告列表在 5,000 文件时仍低于 500 ms 目标，首页分页响应远小于 1 MB；完整 aggregate 响应继续保持兼容，并不用于当前首屏。
