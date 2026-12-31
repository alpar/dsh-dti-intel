# AGENTS.md — 新会话先读这里

本仓是 DSH 插件 `@alpar/dsh-dti-intel`（DTi 私人情报站）：架构与编排参考 CapGen 的通用情报插件，包含任务表、调度、运行记录、报告看板与飞书推送。

## 读什么，按这个顺序

1. `README.md` — 产品是什么、有哪些页面。
2. `CONTRIBUTING.md` — 分层、命令、硬性约束、已知的坑。**动手前必读第 4、8、9 节。**
3. `docs/README.md` — 文档索引；再看 `docs/engineering-lessons-2026-12-09.md`（截图验证、宿主组件、多语言、分页、缓存、重启恢复）与 `docs/engineering-lessons-2026-12-14.md`（配置卡与设置入口）。
4. `docs/layout.md` — 目录与代码归属规范；加模块、改目录前必读。
5. `RELEASING.md` — 发布流程（合并 / 打 tag / 发 Release 三件事的边界）；`SECURITY.md` — 什么不能进仓库。

对照 CapGen 实现时看它的源码仓库 **https://github.com/v587d/capital-generation**。本机 `~/.dsh/CapGen-automation-workspace/desktop/.tmp/capgen-src/repo` 里的 `automation/client.js` 是压缩产物，同目录的 `client.src.cjs` 才是可读源码——UI 结构、类名、样式都在里面。

## 七条先记住的约定

- **改完必须看渲染产物。** 用 `dsh --profile dti-web` 起独立实例，用**本机 Playwright** 截图；测试全绿不代表页面能看。截图使用本机全局安装的 Playwright（不使用 Playwright MCP）：Node 全局包 `$(npm root -g)/playwright`（自带 chromium 等内核，在 `~/Library/Caches/ms-playwright`），脚本里按绝对路径 `import` 其 `index.mjs` 即可，不必装 `playwright-core`。截图流程：带 `?token=` 打开 → 等 networkidle → 点「DTi Intelligence」→「Plugin settings」→ 切到「Data sources」页签 → 定位 `.dti-src-seg` 等目标元素截图。宿主语言跟随系统，英文环境下按钮名是 `Plugin settings` / `Data sources`，脚本按名字匹配时同时兼容中英文。
- **hook 不能写在提前 `return null` 之后。** 会让整页黑屏，有测试守。
- **界面文案一律走词条。** 客户端除 `constants.js` 外不得有中文字面量（有测试守）；服务端只返回结构化字段，不返回整句。
- **分页只有一套：游标。** 服务端 `server/paging.ts`，客户端 `usePagedList` + `Pager`。任务列表例外（全量后前端分页）。
- **文件派生数据按 `mtime + size` 缓存。** 报告列表、运行历史都这么做的，不要加按时间的缓存。
- **运行记录只有一条路径：`runTaskInNewSession` + domain 表。** 所有运行统一经 `runTaskInNewSession` 执行并写入 storageDomain 的 `runs` 表；执行依赖宿主的 `sessionController`，不提供 subagent launcher 旁路，不写 `runs.jsonl`/`waves.jsonl`/`scheduler.json`。页面只读 domain，未写入 domain 的运行不会出现在列表里。

- **插件记录进 storageDomain，运行产物留在工作区。** 判断标准是「跨运行查询」：任务表、运行记录、调度状态、通知、报告索引这类要被多个页面/多次运行共同查询、且清掉某个工作区也不能丢的数据，存宿主的 `storageDomain`（落在 `~/.dsh/storages/`）。报告正文、本次运行的中间文件属于「某一轮运行的产物」，跟着那次运行的工作区走，插件只进索引、不搬正文——这与 CapGen 一致（它的看板只读 domain 的 runs/briefs，报告文件留在工作区）。不要把工作区当数据库：它只保证"能写"，不保证"留得住"，存记录会随清目录/换机器丢失；也不要把运行产物塞进 domain：正文是大文件、且按运行自然归属。

- **持久化数据只能通过 storageDomain 接口读写，绝对禁止直接改 `~/.dsh/storages/*.json`。** 那不是插件的数据文件，是宿主持久层的落地形态：格式、版本、并发、校验都归宿主管。用脚本、`jq`、`sed`、编辑器去改它，等于绕过权限与一致性模型——即使改对了内容，也绕过了版本升级、写入校验和跨进程锁，下一次宿主写入就可能把它覆盖或读崩。要改数据，走插件自己的写入路径：`domain.tableNow(name).put(...)`、任务服务、或页面接口；要迁移数据，写成插件启动时执行的显式迁移代码（幂等、只补缺口、有日志），而不是在终端里跑一段一次性脚本。诊断可以读（只读排查是允许的），修复必须走接口。

## 常用命令

~~~bash
npm run build          # tsc -> lib/ + 打包 client
npm test               # 全量；含架构约束与 i18n/分页/缓存的守卫
npm run check:compat   # 宿主兼容
npm run check:pack     # 打包清单
npm run rubric         # 质量评分
~~~

提交与发布前运行 `npm run verify`：依次跑 test、check:compat、check:layout、check:pack、check:rubric 五道门（`npm test` 已含 `npm run build`）。

只有**发 GitHub Release** 才需要 QA 闸门：主会话用 `subagent` 启动独立子 agent，先加载 `dti-release-qa` skill 跑完一轮，`PASS` 才能开 Release 页。合并 PR、打 tag、升小版本都不需要 QA，CI 通过即可。细节见 `docs/release-qa.md`。

## 目录速查

目录与归属的现行规范是 `docs/layout.md`。新代码按职责域放，不设 `src/automation/lib/` 或 `utils/` 桶；新增顶层目录或职责域要同步该文档与 `test/architecture.test.mjs` 守卫。

| 路径 | 放什么 |
| :-- | :-- |
| `src/automation/` | 编排域入口、错误、词条；子目录按职责域划分，不设 `lib/` 桶 |
| `src/automation/{scheduling,runs,tasks,reports,roles,sources,storage}/` | 调度 / 运行 / 任务 / 报告 / 角色 / 数据源 / 存储，一个目录一个变更理由 |
| `src/automation/tools/` | 自动化工具族（与根目录 `pipeline/` 的 Python 脚本不是一回事） |
| `src/plugin-page/server/` | 纯函数：报告、运行、分页、缓存 |
| `src/plugin-page/service/` | 页面接口的业务逻辑 |
| `templates/` | 内置任务模板资产（构建复制到 `lib/automation/templates`） |
| `pipeline/` | 经宿主工具 `dti_script_run` 调用的 Python 规范脚本与 `schemas/`（不复制进工作区 `tools/`） |
| `plugin-page/client-src/*.js` | 前端分片，顺序由 `manifest.js` 决定（不靠文件名排序）；单分片 ≤900 行 |
| `config-ui/` | 插件设置卡（另一套界面） |
| `preset/` | agent 预设与人设 |
| `docs/` | 现行规范与复盘；索引见 `docs/README.md` |

## 改前端时

- 分片共享同一个闭包，加载顺序写在 `client-src/manifest.js`：新增分片要加进清单，漏加构建直接失败。文件名不带数字前缀。
- 宿主组件优先：`Button`、`Switch`、`Tag`、`Menu`、图标都用 `@deepseek-ai/dsh-client-ui-primitives`。`Modal` 除外——它在插件页 iframe 里会变成整屏白板，保留自写外壳。
- 映射集中在 `atoms.js` 的 `UiButton` / `Pill`，不要在调用点散着写 variant。

## 改后端时

- 单文件 ≤900 行；拆分判据是单一职责（一个模块一个变更理由），不是行数——别为凑行数删注释或硬切（参考 `occurrence.ts`、`report-derived.ts`、`run-watchdog.ts`）。
- 新模块先按 `docs/layout.md` 归入已有职责域；兼容转发只保留 `plugin-page/index.js` 与 `plugin-page/package.json` 两处宿主入口，测试只引用现行路径。
- 运行状态语义：先证明回合终态，再核验产物；`NO_ARTIFACT` 必须告警。
- 调度：`owner-lease` 单写者、调度点 claim-first、占点前过就绪门。

## 提交与发布

见 `CONTRIBUTING.md` 第 11 节。改版本走 `package.json` + `package-lock.json` + `README` 当前版本 + `CHANGELOG` 定版，四处一起改。

发布需要调用仓库自带的 skill：`dti-release`（`verify` → 提交/开 PR → CI 通过 → `merge`；需要开 Release 页时才加 QA），本项目授权推送分支或对外开 PR。

**只有发 GitHub Release 前**才必须用 `subagent` 启动独立子 agent：让它先调用 `skill({ name: "dti-release-qa" })` 跑完一轮并返回六段报告；只有 `PASS`（或经用户明确接受的 `CONDITIONAL PASS`）才能开 Release 页，`BLOCK` 停下修复重跑。合并 PR 与打 tag 不需要 QA，CI 通过即可。详见 `docs/release-qa.md`。
