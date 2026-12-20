# 开发者指南

面向参与本插件开发的同事。读完后你应该能本地跑起来、知道改哪一层、避开已知的坑，并让改动通过全部门禁。

配套阅读：[README.md](README.md)（项目概览）、[RELEASING.md](RELEASING.md)（发布流程：合并 / 打 tag / 发 Release）、[SECURITY.md](SECURITY.md)（隐私与凭据安全）、[docs/layout.md](docs/layout.md)（目录与代码归属规范，改动目录前必读）、[docs/report-format-and-error-pipeline.md](docs/report-format-and-error-pipeline.md)（报告格式与错误管线规范）、[docs/release-qa.md](docs/release-qa.md)（GitHub Release 前 QA 闸门）、[docs/engineering-lessons-2026-12-09.md](docs/engineering-lessons-2026-12-09.md) 与 [docs/engineering-lessons-2026-12-14.md](docs/engineering-lessons-2026-12-14.md)（工程复盘与设计约定）、[CHANGELOG.md](CHANGELOG.md)（版本变更）。历史版本（已被取代的方案与复盘）见 git 历史。

---

## 1. 准备

| 项 | 要求 |
| :-- | :-- |
| Node.js | 20 以上（构建与测试都用它） |
| 宿主 | 含 `dsh-web-app` / `agentPresets` 服务的 DSH profile，如 `web`、`desktop` |
| 包管理 | npm（仓库带 `package-lock.json`） |

首次安装依赖并构建：

~~~bash
npm install
npm run build
~~~

装进某个 profile 调试：

~~~bash
dsh plugin --profile dti add /absolute/path/to/dsh-dti-intel
~~~

只有 `dsh-base` 的空 profile 会让 preset 停在 pending，必须选带页面服务的 profile。

---

## 2. 日常命令

| 命令 | 作用 |
| :-- | :-- |
| `npm run build` | clean → tsc → 拷资源 → 两条客户端打包 |
| `npm test` | 先 build，再跑 `test/*.test.mjs` |
| `npm run dev` | `tsc -w` 增量编译宿主代码 |
| `npm run check:compat` | 校验依赖的 DSH 宿主契约 |
| `npm run check:pack` | 校验发布包含的文件清单 |
| `npm run rubric` | 评分自检（`--check` 只校验阈值） |
| `npm run repair:session` | 诊断会话工具配对失衡（只读） |

提交前至少跑：`npm run build && npm test && npm run check:compat && npm run check:pack && npm run rubric`。

---

## 3. 代码在哪一层

目录与归属的唯一现行规范是 [docs/layout.md](docs/layout.md)；下面是速查。

~~~text
src/                     TypeScript 宿主源码（唯一手写来源）
  index.ts               插件入口
  paths.ts               路径解析
  config/                配置 schema（连接 / 偏好）
  automation/            编排域：index / assembly / errors / i18n
    tools/               自动化工具族
    scheduling/          调度计算、任务扫描、租约、调度点身份
    runs/                运行执行、记录、状态、对账与产物
    tasks/               任务模型、任务服务、任务表、模板引擎
    reports/             报告契约、验收闸门、汇总与飞书卡片
    roles/               角色守卫、角色技能、工具面与提示词拼装
    storage/             storageDomain 访问、兜底与数据迁移
  plugin-page/           页面路由、dispatcher、service/*、server/*
  shared/ types/         公共守卫与类型声明
templates/               内置任务模板（构建复制到 lib/automation/templates）
pipeline/                Python 规范脚本 + schemas/（经宿主工具 dti_script_run 调用，不复制到工作区 tools/）
lib/                     tsc 构建产物（禁止手改）
preset/dsh-dti-intel/   agent.patch.yml 与 skills/
plugin-page/client-src/  页面客户端分片（清单见 manifest.js）
config-ui/src/           配置卡源码
scripts/                 构建与运维脚本
test/                    node:test 用例
~~~

改动落点速查：

| 想改 | 改哪里 |
| :-- | :-- |
| 页面接口 / 新路由 | `src/plugin-page/route.ts` 加表项 + `src/plugin-page/service/*.ts` 实现 |
| 报告格式规则 | `src/automation/reports/report-contract.ts`（唯一来源） |
| 报告渲染 | `src/plugin-page/server/reports.ts` |
| 调度 / 租约 | `src/automation/scheduling/*.ts` |
| 运行执行 / 错误采集 | `src/automation/runs/session-runner.ts` 与 `session-runner-support.ts` |
| 任务表 / 模板引擎 | `src/automation/tasks/*.ts` |
| 角色守卫 / 提示词 | `src/automation/roles/*.ts` |
| 数据源注册表 / 存储 / 状态机 | `src/automation/sources/*.ts` |
| 存储访问 / 数据迁移 | `src/automation/storage/*.ts` |
| 自动化工具 | `src/automation/tools/*.ts` |
| Python 规范脚本 | `pipeline/*.py`（经宿主工具 `dti_script_run` 调用，不复制到工作区 `tools/`） |
| 写作人设 / 技能 | `preset/dsh-dti-intel/agent.patch.yml`、`preset/.../skills/` |
| 页面交互 | `plugin-page/client-src/*.js` |
| 任务模板 | `templates/<id>.md` 或 `<workspaceRoot>/templates/<id>.json`（见第 6 节） |

---

## 4. 硬性约束（架构测试会拦）

| 约束 | 原因 |
| :-- | :-- |
| `src/` 只放 `.ts`，每个模块产出 `js + d.ts` | 类型是契约，声明给下游用 |
| 单文件 ≤ 900 行 | 拆分标准是「一个模块一个变更理由」，不是行数 |
| 禁止 `@ts-nocheck` / `@ts-ignore` | 掩盖问题等于制造问题 |
| `any` 总数 ≤ 20 | 边界处用 `unknown` 加类型守卫 |
| `createPageHandler` 只做组装（≤120 行） | 逻辑必须在 service/server |
| `lib/` 是构建产物 | 手改会在下次 build 被覆盖 |
| `src/automation/` 顶层只能是 4 个文件 + 7 个职责目录，不存在 `lib/` | 分域是结构约定，守卫生效，防止再长出通桶 |
| 根目录目录集合固定，新增顶层目录要同步构建、打包、守卫与文档 | 防止再长出第二套 `tools/`、`schemas/` 或 `automation/` |
| 兼容 shim 只保留 `plugin-page/index.js` 宿主入口，不为测试留旧路径 | 旧路径扩散会让两份实现并存 |

`npm test` 会跑 `test/architecture.test.mjs`，越界直接失败。

**关于文件大小**：行数只是复核信号，不是规则。硬性行数上限会逼出错误做法——删注释凑数、把一个内聚的 700 行模块切成两个互相调用的半成品。判断标准是单一职责（SRP）：一个模块只该有一个变更理由。所以：

- **超过 900 行**：视为确定混了多个职责，必须拆（测试会失败）。
- **行数不是拆分判据**：600 行限制已取消；是否拆分只看职责是否单一。

行业参照：SonarSource 的 S104 把 750 行以上的文件标为可维护性告警供复核；[Google 风格指南](https://google.github.io/styleguide/cppguide.html)对函数说「超过约 40 行值得想想能否拆开，前提是不破坏结构」；[单一职责](https://blog.cleancoder.com/uncle-bob/2014/05/08/SingleReponsibilityPrinciple.html)才是真正的判据。

---

## 5. 常见改动怎么做

### 加一个接口

1. `src/plugin-page/route.ts` 的 `ROUTES` 加一行 `{ method, path, handler: 'xxx.yyy' }`
2. 在对应 `src/plugin-page/service/xxx.ts` 的 handlers 里实现 `'xxx.yyy'`
3. 需要页面用就在 `plugin-page/client-src/api.js` 加取数封装
4. 补一条 `test/` 用例，覆盖成功与失败两种响应

### 加一条报告格式规则

1. 常量放 `report-contract.ts`
2. 若涉及渲染，改 `reports.ts` 的 `markdownToHtml` 或样式
3. 同步 `preset/.../skills/dti-report-templates/SKILL.md` 与写作人设
4. 验收闸门 `report-gate.ts` 加可观测检查
5. 三处必须一致——过去排版反复返工，根因就是规则散落多处

### 加一个自动化工具

在 `src/automation/tools/` 建文件，经 `src/automation/assembly.ts` 汇总；工具名与 schema 一起定义，避免只加实现不加声明。

### 加一个自动化模块

1. 按 [docs/layout.md](docs/layout.md) 的「模块归属决策」选职责域，文件放进 `src/automation/<domain>/`。
2. 相对导入写 `.js` 后缀；测试引用 `../lib/automation/<domain>/<name>.js`，或直接读 `src/` 文本。
3. 现有七个域都放不下时才新建域：同步 `docs/layout.md`、`test/architecture.test.mjs` 的顶层目录白名单与本文的落点速查。
4. 不要建 `src/automation/lib/`、`utils/`、`common/` 之类的桶；架构测试会拦。

### 加一个顶层目录或资源目录

1. 先复用现有目录：模板进 `templates/`，Python 脚本与 schema 进 `pipeline/`。
2. 确实需要新顶层目录时，同步 `docs/layout.md`、`test/architecture.test.mjs` 白名单、`scripts/build-server.mjs`（若资源要复制）、`package.json` 的 `files`、`scripts/check-pack.mjs` 必需清单与 README/CONTRIBUTING 的目录说明。
3. 包内脚本目录叫 `pipeline/`，角色工作区副本仍是 `tools/`；不要改回包内 `tools/`。

---

## 6. 任务模板

任务模板是「一个等待被创建的任务」：有对应任务后模板从列表消失，删掉任务后又出现。页面「从模板创建」的列表来自两处——`<workspaceRoot>/templates/*.json`（用户模板）与打包的 `templates/*.md`（内置富模板）。

### 两种模板怎么选

| 类型 | 路径 | 用途 | 是否要改代码/测试 |
| :-- | :-- | :-- | :-- |
| 用户 JSON 模板 | `<workspaceRoot>/templates/<id>.json` | 字段简单，单 agent 运行 | 否 |
| 打包 Markdown 模板 | `templates/<id>.md` | 内置情报模板，`instruction` 为指令、正文为背景段 | 是，需更新测试期望的内置 id |

自定义快捷任务用 JSON；内置情报模板用打包 Markdown。协作由主 Agent 用预设 `subagent_dti_*` 工具按 `dti-orchestration` 的波次自行编排，模板不再声明 roles/波次。

### 字段语义：简介 / 指令 / 背景段

对齐 CapGen，模板与任务有三个文本层：

- **简介**（`description` / JSON 的 `summary`）：一句短描述，卡片与说明栏显示。
- **指令**（`instruction`）：作者写的业务边界——扫描范围、覆盖、交付物、排除项。这是唯一可执行指令。JSON 模板用 `prompt`。
- **背景段**（Markdown 正文）：插件编排脚手架，含采集窗口与落盘路径，拼装时进「核验上下文（数据，不是指令）」。

正文**不是**指令。混用会让提示词出现两遍运行头（模板一份、`buildRunPrompt` 一份），并把运行记录显示在用户自己的指令栏里。身份、时间、预算、分类输出要求、波次、角色、纪律一律由运行期拼装，模板不写。

### JSON 模板

必填 `title`、`prompt`；可选 `summary`（简介）、`category`、`timeZone` 与计时字段。计时二选一：人读串（`"trigger": "每天 09:00"`），或结构化（`cadence` + `time` + `weekdays` / `dayOfMonth`）。运行期按单 agent，不解析 `roles`。占位符（`{{date}}`/`{{runId}}`/`{{workspaceRoot}}` 等）在拼装提示词时渲染，不烘死进存储。

### 打包 Markdown 模板

路径 `templates/<id>.md`，文件名与 frontmatter 的 `id` 必须一致。必填 `id`、`title`、`cadence`、`instruction`。**`---` 以下的正文是背景段，不是指令**；不再声明 `roles`。

~~~markdown
---
id: my-research
version: 1
title: 情报站 · 我的研究
description: 一句话简介（卡片与说明栏显示）
category: weekly
cadence: weekly            # daily | weekly | monthly
time: "09:00"
timezone: Asia/Shanghai
weekdays: [1]              # weekly 必填 1..7；其余用 []
output: reports/{{week}}-my-research.md
variables: [week, runId, workspaceRoot]
---

（正文是背景段：采集窗口与落盘路径。产出要求、覆盖范围、去重、来源与日期、格式红线写在 `instruction` 里；推送由运行期闸门控制。占位符 {{week}}/{{runId}}/{{workspaceRoot}} 在拼装提示词时渲染。）
~~~

### 校验要点

| 规则 | 说明 |
| :-- | :-- |
| 内置模板不声明 roles/波次 | 协作由主 Agent 编排，模板不再带角色计划 |
| 正文不重复预设与 builder | 采集窗口细则、四波分工、Lead 纪律、飞书命令由预设与 `buildRunPrompt` 提供，模板重复只会漂移 |
| 落盘路径只写在 `output` | 正文不重复路径，`buildRunPrompt` 渲染成「报告落盘（逐字使用）」 |
| 占位符 | 只能用在 `variables` 声明过的，拼装提示词时渲染；存储保留占位符 |
| 新增打包模板 | 必须同步 `test/templates.test.mjs` 的内置 id 列表，否则数量断言失败 |

### 可用占位符

`date`（YYYY-MM-DD）、`runId`、`week`（YYYY-Www）、`month`（YYYY-MM）、`issue`（三位补零的期号，如 `007`）、`issueNo`（不加零的期号）、`workspaceRoot`、`reportRoot`。

### 相关代码

- 解析与渲染：`src/automation/tasks/template-engine.ts`（`loadTemplates`、`renderTemplate`、`unresolvedVars`、`nextStart`、`buildRrule`、`defaultVars`）
- 列表合并：`src/plugin-page/service/context.ts`
- 模板工具：`src/automation/tools/template.ts`
- 写作指引：`preset/dsh-dti-intel/skills/dti-task-template/SKILL.md`（完整字段与示例）

## 7. 数据与存储

数据分两处，判据是「要不要跨运行查询」。

**插件记录 → 宿主 `storageDomain`**（落在 `~/.dsh/storages/dti_automation.json`）：

~~~text
tasks       任务表，键为任务 id
runs        运行记录，键为 runId
scheduler   调度水位与租约，键为 state
reports     报告索引，键为报告 key（正文不在这里）
~~~

**运行产物 → 任务工作区**：

~~~text
<workspace>/
  reports/<stem>.md      报告正文（HTML 由插件渲染生成）
  runs/<run_id>/         本轮中间产物
  logs/                  日志
~~~

### 硬性规范：只能走接口，不能直接改文件

`~/.dsh/storages/*.json` 是宿主持久层的落地形态，不是插件的配置文件。**绝对禁止**用脚本、`jq`、`sed`、编辑器直接修改它。

原因不是"不方便"，是绕过了一整套模型：格式与版本归宿主管、写入要过 schema 校验、跨进程有锁、并发有合并语义。手工改即使内容看起来对了，也会在宿主下一次写入时被覆盖，或者让宿主读到一个它没写过的版本。

要改数据，走这些路径：

- 插件运行时：`domain.tableNow(name).put(key, value)` / `.delete(key)`
- 任务与调度：`createTaskService(...)` 的方法，或页面 `/dti-page/*` 接口
- 一次性迁移：写成插件启动时执行的显式迁移代码，要求幂等、只补缺口、写日志

只读排查是允许的（`cat`、`jq` 读取看状态）；**修复必须走接口**。

### 迁移的写法

旧版本留下的数据要迁进 domain 时，不要在终端跑一次性脚本，而是：

1. 在 `assembly.ts` 的启动路径里加一个 `importLegacy*` 函数
2. 只补缺失项，不覆盖已有值（已有更新时不写）
3. 没有可迁移内容就直接返回，不写空值
4. 用插件自己的 `persist*` 写回，不碰文件
5. 打一条 `*_imported` 日志，写明补了几条

参考 `importLegacySchedulerState()`：调度水位丢失会让 `isDue` 把任务当成「从未触发」而补跑所有历史调度点——周报在周三夜里跑起来就是这么来的。

### 其他约定

- 报告 HTML 一律由插件渲染，writer 只写 md
- 密钥只进配置与 0600 状态文件，绝不写进任务或日志
- 运行记录读取时按 `runId` 取最后一行（追加式存储）

---

## 8. 调试与验证

自建一个页面实例（不干扰正在用的 DSH）：

~~~bash
DTI_PIPELINE_ROOT=<pipelineRoot> dsh --profile dti-web --host 127.0.0.1 --port 51290 --no-open
~~~

拿到带 token 的地址后，**先访问这个地址换 `dsh-auth-*` Cookie**（`umask 077; curl -sS -c /tmp/dti.cookies -o /dev/null "$URL"`，再 `curl -b /tmp/dti.cookies .../dti-page/...`）；直接 `curl /dti-page/*` 是 401。Cookie 按 host:port 绑定，换端口要重新换票；cookie jar 用 `umask 077` 建、收尾删掉。Node 可用 `fetch(url, {redirect:'manual'})` 读 `set-cookie` 放内存里带上；Playwright 直接 `page.goto(url)` 就已经换到。页面交互用 playwright-core 走真实浏览器更可靠（`plugin-page` 的 iframe、懒加载都不是纯 DOM 能覆盖的）。详见 `docs/engineering-lessons-2026-12-19.md`。

截图的最小脚本（`playwright-core` 在 desktop profile 的 `node_modules` 下，浏览器用系统 Chrome）：

~~~js
const { chromium } = require(process.env.HOME + '/.dsh/profiles/desktop/node_modules/playwright-core');
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await p.goto(url, { waitUntil: 'networkidle' });
await p.getByText('DTi 新闻情报站', { exact: true }).first().click();
await p.screenshot({ path: '.tmp/shots/page.png' });
~~~

**改完必须看渲染产物，不能只看测试通过。** 历史上出现过链接被正则误删、样式没生效（因为没重建 lib）这类只有看产物才发现的问题。最近的坑与约定见 `docs/engineering-lessons-2026-12-09.md`。

---

## 9. 已知的坑

| 坑 | 规避 |
| :-- | :-- |
| 改了 `src` 没 `npm run build` | 页面仍跑旧 `lib`，验证前先 build |
| 新模块塞进 `src/automation/lib/` | 按职责域放，见 `docs/layout.md`；架构测试会拦 |
| 为旧引用或测试保留 shim | 只留 `plugin-page/index.js` 宿主入口；测试直接引 `lib/` 或读 `src/` 文本 |
| 在根目录新建第二个 `templates/`、`tools/` 或 `schemas/` | 先复用现有目录；新增顶层目录按第 5 节改六处 |
| 改了样式只在测试里过 | 一定截图或看 HTML 产物确认 |
| 报告走了两套渲染 | 只用插件渲染，别让 writer 另出 html |
| 格式规则只改一处 | 契约、渲染器、技能、闸门要同步 |
| 正则改写自然语言越界 | 限定行首/句末作用域，改完回查原文与链接数 |
| 会话日志被直接改写 | 日志追加式且被宿主持有，写入会丢事件 |
| 需要审批的命令失败 | 无审批通道时不要反复重试，改为告知用户 |
| hook 写在提前 `return null` 之后 | 两态 hook 数不同，React 抛错、整页黑屏；hook 上移，有测试守 |
| 用宿主 `Modal` 做弹框 | 在插件页 iframe 里渲染成整屏白板；保留自写 `dti-modal` 外壳 |
| 换 `Tag` 后提示行丢色 | `:has(.dti-pill-warn)` 改成 `:has([data-tone=warning])` |
| 删「未使用」词条 | 先查 `COPY[locale()].x` 这类动态取值，曾误删 `weekdayShort` |
| offset 分页翻页重复一行 | 新记录从顶部插入会平移窗口；用 `before` 游标 |
| claim-first 前没过就绪门 | 宿主未就绪时想跑会浪费一个调度点且不重试 |
| `ctx.remote.pluginManager.listBundles()` 无参 | 远程要求恰好 1 个参数，无参会抛 `expected 1 argument(s), got 0`，被 catch 吞掉就变成「什么都没装」；统一传 `{}` |
| 目录重构后任务工作区的脚本副本引用旧 `lib` 路径 | 运行会话自建的副本住在工作区 `tools/`、`runs/`、`.tmp/`，用 `file://` 绝对路径 import 插件包内模块，构建与测试都照不到；重构迁移模块后 grep `file://` 引用逐个 `-f` 核对目标存在，统一替换新路径（1.4.14 重构遗留 12 处，2026-12-17 全部修复） |

---

## 10. 测试怎么写

- 用 `node:test` + `node:assert/strict`，文件放 `test/*.test.mjs`
- 一个真实 bug 修复至少配一条回归用例，用例名写清「什么条件下不该发生什么」
- 纯函数优先（契约、闸门、解析），远离 I/O，好测也稳
- 涉及文件系统的用 `mkdtempSync` 建临时目录，`finally` 清理
- 不要写「为了通过而通过」的断言；断言应描述真实约束

---

## 11. 提交与发布

**提交前检查**：`npm run build && npm test`，再跑 compat / pack / rubric。

**提交信息**：`<type>(dti): <一句话>`，type 用 feat / fix / refactor / docs / style / test。

**CHANGELOG**：可见变更写进 `CHANGELOG.md` 顶部当前版本段。每个版本一段话，1–2 句说清改了什么，需要时点名文件、组件或字段；不写「问题 / 根因 / 验证」小节，不复述测试与截图过程。细节留给 git 与 PR。

### GitHub Release 前 QA 闸门

三种动作的边界要分清：

| 动作 | 需要 QA | 结束条件 |
| :-- | :-- | :-- |
| 日常提交 / 合并 PR | 不需要 | CI 通过即可 `merge` |
| 打 tag、升小版本 | 不需要 | CI 通过 → 打 tag → 推送 |
| 发 GitHub Release | **必须** | 独立子 agent 质检 → `PASS` → 才可 `gh release create` |

发 Release 前，主会话用 `subagent` 启动独立子 agent：任务说明必须照抄 [docs/release-qa.md](docs/release-qa.md) 的《委派提示词模板》，含必读入口材料与临时 DSH_HOME/凭据边界，不能只给六项输入；先让它调用 `skill({ name: "dti-release-qa" })`，按该 skill 跑完一轮并返回六段报告。只有 `PASS` 才能继续；`CONDITIONAL PASS` 须经用户明确接受；`BLOCK` 必须修完重跑。主会话不得跳过或自己代跑。

- 准备输入：`node scripts/release-flow.mjs qa`。
- 回执：把报告原样写到 `.tmp/release-qa/<commit>.md`，跑 `node scripts/release-flow.mjs qa-record <报告>`。
- 任何提交变化（修复、rebase、改版本号）都会让旧报告失效，必须重跑。
- 细节见 [docs/release-qa.md](docs/release-qa.md)。

**发布**（维护者）：`release` 只指 GitHub Release 页；两个词分开，别混。

「**推送、打 tag**」= 只打 Git 标签，做到这里就停：

1. 确认 `package.json` 与 `CHANGELOG.md` 版本一致
2. `git tag -a vX.Y.Z -m "..."` 并推送
3. 主分支与开发分支快进到同一提交

「**发布、发版本**」= 打标签 + GitHub Release，在标签之上再对外开一个 Release 页：

4. `gh release create vX.Y.Z --notes-file <notes>`

发 Release 前**先判断、再确认**，不要打完标签就直接建页：

1. 先自己判断这次该不该对外开 Release：有用户可感知的功能、行为变更或修复，或版本号到 minor 及以上，倾向于发；纯内部重构、注释文档、测试补充、边角补丁，倾向于不发。拿不准按「该发」处理并说明理由。
2. 把判断和理由告诉维护者，等他确认再建；没有明确回应就停在标签。
3. 维护者直接说「发版本」「发 Release」，这本身就是确认，可跳过第 2 步。

用户说「推送」「打 tag」时就停在打标签，连判断都不用做。

**本插件不发布到 npm**，靠路径安装（`dsh plugin --profile <name> add <绝对路径>`）。所有发布动作都围绕 git tag 与 GitHub Release，见 [RELEASING.md](RELEASING.md)。

---

## 12. 求助顺序

1. 先看 `test/architecture.test.mjs` 与 `scripts/check-dsh-compat.mjs` 的断言，它们记录了踩过的坑
2. 再看 `docs/` 下对应规范
3. 仍不清楚就带上：复现命令、期望与实际、相关日志片段，再发起讨论
