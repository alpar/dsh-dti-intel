# 工作区文件读写盘点与 CapGen 横向对比

> 2026-12-10。承接「运行记录收敛为单一路径」那一轮，把剩下的文件读写逐个定性：
> 哪些是运行产物（该留），哪些是持久化数据（该进 domain），哪些是死代码（该删）。
> 对照 CapGen 源码仓库 https://github.com/v587d/capital-generation。

## 一、判定标准

沿用仓库已有的那条：**判断标准是「跨运行查询」**。

- 要被多个页面、多次运行共同查询，且清掉某个工作区也不能丢的数据 → `storageDomain`
- 属于「某一轮运行的产物」，跟着那次运行的工作区走 → 留在工作区
- 没有任何写入方、只被读的东西 → 删掉，不要留着冒充功能

## 二、扫描结果（生产代码）

写文件只剩三处，全部合理：

| 位置 | 写什么 | 判定 |
| :-- | :-- | :-- |
| `automation/scheduling/owner-lease.ts` | 跨进程租约 `owner.json` | 合理。落在 `~/.dsh/storages/dti_automation-locks/`，不在工作区。租约需要真实目录做原子 rename，domain 表给不了 |
| `automation/storage/json-domain.ts` | 宿主没挂 domain 时的兜底 | 合理。写的就是 `~/.dsh/storages/dti_automation.json`，与宿主同布局，后续宿主能直接接管 |
| `plugin-page/service/reports.ts` | 报告渲染出的 `.html` | 合理。是报告正文的派生产物，与 `.md` 同属那一轮运行的产物 |

读文件 23 处，按用途分：

- **模板与词条**（`template-engine`、`server/templates`）：读随包发布的静态文件，正确
- **报告正文与索引**（`server/reports`、`report-derived`）：读工作区里的 `.md`，正文按约定留在工作区，正确
- **运行日志**（`server/operation-log`）：读各工作区 `logs/`，已改成跨工作区聚合
- **迁移读取**（`assembly.ts:378` 读旧 `scheduler.json`）：只读旧位置做迁移，不写，正确

## 三、本轮删掉的死代码

### `automation/lib/dedup.ts`（整文件删除）

它有 `load`/`save`/`stats`，但**没有任何地方调用 `save`**：`save` 只被内部 `stats` 之外的代码引用过，而那个入口从未接上。结果是：

- `dedup.json` 永远不会被创建
- `stats()` 永远返回 `{ total: 0, lastTitle: '', lastRunId: '' }`
- 看板「去重库」卡片永远显示 0

删掉的链路：`automation/lib/dedup.ts` → `service/system.ts` 的 `system.dedup` → `route.ts` 的 `/dedup/stats` → `board.js` 的第六张统计卡 → `constants.js` 的两组词条。

### `service/runs.ts` 的 `runs.append`

连同 `server/runs.ts` 的 `appendRun` 一起删。没有调用方，但留着一条「往 `runs.jsonl` 写」的能力，正是上一轮收敛要消灭的东西。

## 四、与 CapGen 的横向对比

### 4.1 去重：CapGen 从运行记录实时聚合，不存独立文件

CapGen 的 `board.js` 把 `firstSeenAt` / `lastSeenAt` / `seenCount` **从 domain 的 runs 和 briefs 现场算出来**：

```js
if (at < current.firstSeenAt) current.firstSeenAt = at
if (!current.sources.some(entry => entry.runId === run.id)) current.sources.push(source)
```

它的设计文档 `docs/design/automation-todo-dedupe-v0.2.md` 明确写着：

> 存储结构不变：不新增表、不新增必填字段、不需要迁移。

去重身份靠 `todo-identity.js` 的规则（同类型 + 同标的 + 标题骨架相似度），读侧合并，不落盘。

**DTI 该怎么对齐**：如果以后要做跨运行去重，正确做法是从 `reports` 索引和 `runs` 表实时聚合，而不是新增一个 `dedup.json`。索引里已经有每条报告的 `key`、`date`、`title`，聚合所需的原料都在。

### 4.2 运行记录：CapGen 只读 domain，DTI 已对齐

上一轮收敛后，`readRunHistory` / `readWaveHistory` / `readSchedulerState` 都只接受 domain 表，与 CapGen 的看板一致（它只读 domain 的 runs/briefs，不扫目录）。

### 4.3 报告正文：两边都是「正文留工作区，索引进 domain」

CapGen 的看板读 domain 的 briefs 拿索引，正文文件留在各自工作区。DTI 现在是 `reports` 索引进 domain、`.md` 留在工作区，一致。

## 五、遗留与后续

1. **`report-derived.ts` 的 `mtime + size` 缓存**：按仓库约定保留（文件派生数据就该这么缓存）。但缓存键是绝对路径，如果同一个工作区换机器挂载，会失效一次，可接受。
2. **报告文件名约定需要运行侧遵守**：`policy-daily-2026-W50.md` 那次是修复前的遗留，命名不符合 `REPORT_PATTERN`（要求日期开头），所以进不了索引。已在模板里确认 `output: reports/{{date}}-policy-news.md` 能正确下发，下次运行不会再犯。
3. **`operation-log.md` 不进报告索引**：它由 `reportCategory` 判为非报告，正确，不要为了凑数把它塞进去。
