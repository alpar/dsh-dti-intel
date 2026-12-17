# 弃用与移除时间表

这份表回答一个问题：**什么时候可以安全删掉一段兼容代码，依据是什么。**

没有可测量前置条件的弃用条目等于没有条目——「以后再删」最终会变成永远不删，或者在某个人手上删掉后让老机器丢数据。每条移除项都必须有能跑出来的判据。

## 已完成的 1.5 项

| 项 | 状态 |
| :-- | :-- |
| `json-domain.ts` 支持旧名 `DDI_STORAGE_DIR` | 已修。原代码把 `DTI_STORAGE_DIR` 写了两遍，旧名从来没生效过 |
| `scheduler.ts` 顶部关于 dual-write 的过期注释 | 已更正。原注释说双写是默认，实际 `useOwnScheduler` 默认 `true` |

## 已在 1.8.0 移除（2026-12-17 前置审计通过）

- **`carrierId` 读取/写入路径**：只读审计本机全部安装数据——当前 `dti_automation` domain 16 条任务、旧 `ddi_automation` domain 13 条、迁移备份 13 条，均为 0 条非空值；三个安装 profile 都链接本仓库，配置文件里也没有显式 `useOwnScheduler:false`。任务解析、复制、调度视图与调度器已不再携带该字段。
- **dual-write 比较分支与 `useOwnScheduler` 开关**：生产 `listCarriers` 恒为空且无真实回退配置，已删除 `MODE_DUAL_WRITE`、`trigger_mismatch` 对拍与布尔开关；调度器只剩 own 模式。

## 待移除项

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
