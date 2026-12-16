# 弃用与移除时间表

这份表回答一个问题：**什么时候可以安全删掉一段兼容代码，依据是什么。**

没有可测量前置条件的弃用条目等于没有条目——「以后再删」最终会变成永远不删，或者在某个人手上删掉后让老机器丢数据。每条移除项都必须有能跑出来的判据。

## 已完成的 1.5 项

| 项 | 状态 |
| :-- | :-- |
| `json-domain.ts` 支持旧名 `DDI_STORAGE_DIR` | 已修。原代码把 `DTI_STORAGE_DIR` 写了两遍，旧名从来没生效过 |
| `scheduler.ts` 顶部关于 dual-write 的过期注释 | 已更正。原注释说双写是默认，实际 `useOwnScheduler` 默认 `true` |

## 待移除项

### `carrierId` 读取路径（目标 1.6）

**是什么**：任务记录上的一个字段，全仓只有两处写入——新建时硬编码 `''`、读取时保留原值。`assembly.ts` 把它透传给调度器，而调度器的 carrier 映射恒为空（`listCarriers: async () => []`），所以查不到。它是「从空到空」的恒等字段，唯一价值是兼容旧行里的历史真值。

**移除前置条件**：存量 domain 里 `carrierId` 非空的行数为 0。

**可测量的判据**：`test/migration-registry.test.mjs` 里已有一条守卫，断言 `task-model.ts` 不会写入非空 `carrierId`（只在新建时写 `''`、读取时用 `String(s.carrierId ?? '')` 保留）。要删之前，还需要一条针对**存量数据**的检查：读一遍真实 domain，统计非空行数。

**怎么删**：先加一个 `2-drop-carrier-id` 迁移。它发现非空行时**不删**、只告警；连续一个发布周期告警为 0，才动实际代码。

### dual-write 比较块（目标 1.6）

**是什么**：`scheduler.ts` 里把 DTI 计算的 next-fire 与宿主 `scheduledAt` 对拍、差异记 `trigger_mismatch` 的那段。它只在 `useOwnScheduler:false` 时走到，而 schema 默认是 `true`。

**移除前置条件**：三条同时成立。

1. `assembly.ts` 的 `listCarriers: async () => []` 仍然证明比较永不发生（若哪天它真返回了 carrier，这条就失效，需要重新评估）。
2. `test/scheduler.test.mjs` 里的 dual-write 用例改写或删除。
3. 全仓 `grep useOwnScheduler:false` 只剩测试里的一处。

**注意**：这段不是死代码——宿主显式设 `false` 时它有用。删它等于放弃「切换期只观察」这个能力。若无人使用该模式才可删。

### `legacyTaskFile` 自动能力（目标 1.7）

**保留显式 `importLegacy()`**，只移除自动路径。

**移除前置条件**：domain 里 `origin='custom'` 且 `sourceBuiltinId` 指向已删模板的行数为 0。

### `workspaceMigrationFrom/To`（目标 1.7）

**是什么**：工作区迁移的起止目录配置，默认空即 no-op。

**移除前置条件**：加一个调用计数器，一个发布周期内为 0。

### 三个 ddi 迁移本身（目标 1.8+）

**这是水位最主要的价值**：有了它，这条可以**被证明**。

**移除前置条件**：机器 A 的 `migrations.json` 的 `applied` 含这三个 id。

**怎么删**：移入 `MIGRATIONS_ARCHIVED`，代码只读保留，随时可恢复。CHANGELOG 需写明「在 1.5 之前安装且从未启动过的机器，需先跑一次 1.5」。

## 水位怎么读

水位的存储位置是 `~/.dsh/storages/migrations.json`：

```json
{
  "applied": ["1-ddi-to-dti", "1-strip-builtin-prefix", "1-rename-lock-dir"],
  "ranAt": { "1-ddi-to-dti": "2026-12-16T11:27:34.220Z" }
}
```

**为什么不在 domain 文档里**：`openJsonDomain` 只从 `unit`/`global`/`tables` 重建文档，第一次表写入就会丢掉未知顶层键。这一点有守卫钉着（`test/migration-registry.test.mjs` 第一条）。

**只读诊断是可以的**，但**修复必须走接口**——不要手工编辑这个文件。它由 `runMigrations` 写入，格式与并发由插件自己管。

## 一条规则

往这张表**加**条目时，必须同时写出可测量的前置条件。写不出「怎么知道可以删了」的条目，就不要加——它只会变成一句安慰。
