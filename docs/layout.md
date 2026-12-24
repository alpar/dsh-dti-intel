# 目录与代码归属规范

读完这份文档，你能判断新代码该放到哪个目录，也能知道哪些放法会被 `test/architecture.test.mjs` 拦下。改动目录结构前，先改本文档与守卫测试，再改代码。

## 总则

- `src/` 是唯一手写宿主源码。`lib/`、`plugin-page/client.js`、`plugin-page/client.src.js`、`config-ui/client.js` 是构建产物，不手改。
- 按能力域分目录。一个目录只承担一个变更理由，不设 `lib/`、`utils/`、`common/`、`helpers/` 这类按实现形态命名的桶。
- 根目录只放宿主平面资产与工程目录，每类资产只有一处。内置模板只在 `templates/`，Python 规范脚本与 schema 只在 `pipeline/`。
- 新文件先归入已有职责域。放不进去时先证明现有域不合适，再按「新增目录的门槛」走。

## 目录地图

| 路径 | 放什么 |
| :-- | :-- |
| `src/` | TypeScript 宿主源码，入口为 `index.ts`、`paths.ts`、`role-skills-entry.ts` |
| `src/automation/` | 编排域装配：`index.ts` 注册、`assembly.ts` 组合根、`errors.ts`、`i18n.ts` |
| `src/automation/tools/` | LLM 自动化工具注册（模板、任务、密钥、调度） |
| `src/automation/scheduling/` | 调度计算、任务扫描、租约、调度点身份 |
| `src/automation/runs/` | 运行执行、记录、状态、对账、看门狗、产物 |
| `src/automation/tasks/` | 任务模型、任务服务、任务表、模板引擎 |
| `src/automation/reports/` | 报告契约、验收闸门、汇总、飞书卡片、错误摘要 |
| `src/automation/roles/` | 角色守卫、角色技能、工具面、提示词拼装 |
| `src/automation/sources/` | 数据源注册表、source 存储、状态机、source_health 归一化 |
| `src/automation/storage/` | storageDomain 访问、json 兜底、命名空间与工作区迁移 |
| `src/plugin-page/` | 页面接口：contract、errors、route、dispatcher 与宿主入口 |
| `src/plugin-page/server/` | 页面读模型与渲染纯函数：报告、运行、任务、模板、分页、缓存 |
| `src/plugin-page/service/` | 页面接口业务逻辑（读写 domain、文件、飞书） |
| `src/shared/` | 无业务依赖的公共类型守卫 |
| `src/types/` | 仅类型转发与宿主、schemastery 的最小声明 |
| `templates/` | 内置 Markdown 任务模板，构建时复制到 `lib/automation/templates` |
| `pipeline/` | 经宿主工具 `dti_script_run` 调用的 Python 规范脚本（不复制进工作区 `tools/`） |
| `pipeline/schemas/` | Python 管线的输出 JSON schema |
| `config/` | 宿主配置的 JSON schema；配置入口是 `lib/config/index.js` |
| `config-ui/` | 配置卡源码（`src/client.js`）与构建产物 |
| `plugin-page/` | 页面宿主入口 `index.js`、嵌套包 `package.json`、客户端分片 `client-src/` 与产物 |
| `preset/` | agent 预设、人设、角色技能与守卫脚本 |
| `locale/` | 中英文词条 JSON |
| `scripts/` | 构建、检查、运维脚本 |
| `test/` | node:test 用例、fixtures 与 helpers |
| `docs/` | 现行规范、工程复盘与文档索引 |
| `lib/` | tsc 与客户端构建产物，不手改 |

## 模块归属决策

| 要改的东西 | 落点 |
| :-- | :-- |
| 调度时间计算、租约、已占用判定、调度点身份 | `src/automation/scheduling/` |
| 一次运行的状态机、会话收尾、错误采集、产物校验、对账 | `src/automation/runs/` |
| 任务表 CRUD、触发器模型、模板解析与渲染 | `src/automation/tasks/` |
| 报告格式规则、验收闸门、多报告合并、飞书卡片内容 | `src/automation/reports/` |
| 角色边界、角色技能、可见工具面、运行提示词 | `src/automation/roles/` |
| 数据源目录、取数状态机、错误归并、source_health 归一化 | `src/automation/sources/` |
| storageDomain 适配、数据迁移、json 兜底 | `src/automation/storage/` |
| 新 LLM 工具（工具名进工具表） | `src/automation/tools/`，并挂到 `src/automation/assembly.ts` |
| 页面新路由 handler | `src/plugin-page/route.ts` 加表项，`src/plugin-page/service/` 实现 |
| 页面读模型或渲染纯函数 | `src/plugin-page/server/` |
| 页面交互 | `plugin-page/client-src/`，新增分片要登记 `manifest.js` |
| 配置卡 | `config-ui/src/client.js` |
| 内置任务模板 | `templates/<id>.md` |
| 角色执行用的确定性脚本 | `pipeline/*.py` |
| 宿主设置 schema | `config/plugin-config.schema.json` |

## 依赖方向

- `src/plugin-page/**` 可以导入 `src/automation/**`、`src/config`、`src/shared`；`src/automation/**` 不导入 `src/plugin-page/**`。
- 报告格式规则的唯一来源是 `src/automation/reports/report-contract.ts`。页面渲染、验收闸门 `report-gate.ts` 与写作技能都引用它，不复制常量。
- `src/types/contracts.ts` 只做 type-only 转发，不引入运行时循环依赖。
- 宿主持久化只走 `storageDomain` 接口；运行产物留在任务工作区。判据见 `AGENTS.md`。

## 兼容入口与构建产物

- 兼容转发仅限两处宿主入口：`plugin-page/index.js` 是 `cordis.patch.yml` 的相对路径入口，转发 `lib/plugin-page/index.js`；`plugin-page/package.json` 声明页面嵌套包与客户端 bundle。
- `lib/client.js` 是 `config-ui/client.js` 的构建期镜像，供按该路径解析的脚本与测试使用。两者都由 `npm run build` 生成。
- 测试引用构建后的 `lib/<...>.js`，或直接读 `src/` 文本。
- 模板、Python 脚本与 schema 的打包路径由 `scripts/build-server.mjs`、`package.json` 的 `files` 与 `scripts/check-pack.mjs` 共同约束。
- 角色运行时经宿主工具 `dti_script_run` 调用包内 `pipeline/` 的规范脚本，不复制到工作区 `tools/`；子角色没有 bash，运行产物经 `dti_artifact_write` 落盘。

## 守卫与新增门槛

`test/architecture.test.mjs` 锁定了以下事实：

- `src/automation/` 顶层只有 `index.ts`、`assembly.ts`、`errors.ts`、`i18n.ts` 与 `tools/`、`scheduling/`、`runs/`、`tasks/`、`reports/`、`roles/`、`sources/`、`storage/`，不存在 `lib/`。
- 根目录不存在 `automation/`、`tools/`、`schemas/`。
- 根目录目录集合以 `docs/layout.manifest.json` 的 `directories` 为准（本地运行产生的 `runs/`、`shadow/`、`node_modules/` 除外）；`npm run check:layout` 校验本文件目录表与 `package.json` 一致，`test/architecture.test.mjs` 校验磁盘目录。
- 本文件说明每个静态顶层目录，且从 `CONTRIBUTING.md`、`AGENTS.md`、`docs/README.md` 可达。
- `src/` 只放 `.ts`；模块行数与导出门槛见 `CONTRIBUTING.md` 第 4 节。

新增职责域（`src/automation/<domain>/`）时，同时改四处：

1. `docs/layout.md` 的目录地图与归属决策。
2. `test/architecture.test.mjs` 里 `src/automation` 顶层目录白名单。
3. `CONTRIBUTING.md` 的落点速查。
4. PR 说明写清现有职责域放不下的理由。

新增顶层目录时，默认不做。确认必须新增后，同时改六处：`docs/layout.md`、`test/architecture.test.mjs` 顶层目录白名单、`scripts/build-server.mjs`（若运行时资源要复制）、`package.json` 的 `files`、`scripts/check-pack.mjs` 的必需清单、`README.md` 与 `CONTRIBUTING.md` 的结构说明。

新增内置模板只放 `templates/` 并更新 `test/templates.test.mjs` 的内置 id 列表；新增规范脚本只放 `pipeline/`，并同步 `preset/dsh-dti-intel/skills/dti-toolchain/SKILL.md` 与 `src/automation/runs/script-fingerprint.ts` 的 `CANONICAL_SCRIPTS`。

## 文档维护

- 现行规范放 `docs/` 顶层：本文档、`report-format-and-error-pipeline.md`、`release-qa.md`、`deprecations.md` 等，分组见 `docs/README.md`。
- 复盘、实测与方案记录按日期或主题归档，并在 `docs/README.md` 单独分组标注为非现行规范；新增一次性草稿不入库。
- 目录或归属变化时，同步 `README.md`、`CONTRIBUTING.md`、`AGENTS.md` 与本文档。只改代码不改文档会被评审退回。
