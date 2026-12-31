# DTi 私人情报站（DTi Intelligence）

DTi 私人情报站（DTi Intelligence）：通用情报站插件，覆盖新闻、招投标与专利情报，主会话编排七个子 Agent，产出日报与周期性研究报告。日报、周报、月报都通过插件内的模板管理。

## 界面

页面分看板、任务、运行三块。看板按日报/周报/月报聚合已产出的报告；任务管模板与调度；运行留每一次执行的会话入口和工具错误明细。

| 看板 | 任务列表 | 任务概览 | 任务配置 |
| --- | --- | --- | --- |
| ![看板：报告卡片与运行健康](docs/images/dashboard.png) | ![任务列表：启用中的任务与可添加模板](docs/images/tasks-list.png) | ![任务详情概览：状态、下次运行、最近三次运行](docs/images/task-overview.png) | ![任务配置：说明、指令、触发频率与通知开关](docs/images/task-config.png) |

| 新建任务 | 报告阅读 | 任务运行记录 | 运行历史 |
| --- | --- | --- | --- |
| ![新建任务：标题、说明、触发频率与任务指令](docs/images/task-create.png) | ![报告阅读：报纸版式的分栏报告](docs/images/reports.png) | ![任务运行记录：角色耗时、时间线与历次运行](docs/images/task-runs.png) | ![运行历史：全年热力图与运行详情](docs/images/runs.png) |

截图取自本地运行实例，任务名为示例数据。

## 架构

- 主 preset：dsh-dti-intel，显示名「情报专家」（Intelligence Expert）
- 角色 preset：dti-collector-cn、dti-collector-en、dti-verifier、dti-analyst、dti-daily-writer、dti-research-writer、dti-painter
- 主 preset 挂七个专用 spawn 工具：subagent_dti_collector_cn 等
- 七个角色都是子 Agent（子节点，maxDepth 1），不允许再创建下游子 Agent
- 自动任务模板：`templates/` 下按领域分组，每个领域一套日/周/月：
  - 数字孪生：`dti-daily-news.md`、`dti-weekly-research.md`、`dti-monthly-deepdive.md`
  - 政策：`dti-policy-daily.md`、`dti-policy-weekly.md`、`dti-policy-monthly.md`
  - 科技：`dti-tech-daily.md`、`dti-tech-weekly.md`、`dti-tech-monthly.md`
  - 医疗健康：`dti-health-daily.md`、`dti-health-weekly.md`、`dti-health-monthly.md`
  - AI 新闻：`dti-ai-news.md`（每日AI新闻，关注 AI coding 与具身智能）
  - 报纸：`dti-newspaper-daily.md`（每日新闻报纸，任务分类「报纸」，插件渲染为分栏报纸版式 HTML）
  - 睡前故事：`dti-story-daily.md`（任务分类「画报」，每天挑儿童适宜的热点题材写一篇原创睡前故事，画师配插画后渲染为画报版式）
  - 招投标与中标监测：`dti-tender-daily.md`（任务分类「监控」，每周二 05:30 检索数字孪生、物理AI、虚拟训练场、sim-to-real 模拟仿真四个领域的中国大陆境内招投标与中标信息，按招投标、中标两类分节）
  - 专利监测：`dti-patent-daily.md`（任务分类「监控」，每周一 05:30 检索上述四个领域的专利公开与授权信息）
- 任务分类「报纸」（内部键 `newspaper`）：该分类的报告由插件渲染成报头 + 分栏栏目的报纸版式 HTML，writer 只产出 md
- 任务分类「监控」（内部键 `monitor`）用于按模板产出监测清单的任务：不套用日报的 15–25 条与四类分类，报告仍须有来源链接、日期且不得使用表格或分隔线
- 监控报告按「DTi 监控报告」画报系列版式渲染（`src/plugin-page/server/report-monitor.ts`）：7 日窗口 / 统计区间状态条、KPI 与类型构成、金额 TOP 3、分组表格、30 天截止速览、采集渠道与完整性说明，专利视图切换为公开号 / 申请人 / 申请日 / 公开日字段
- 招投标监测写作前用 `dti_script_run` 跑 `build_monitor_index`：把 `verified_items.json` 与候选包合并为 `monitor_index.json` / `monitor_index.md`（分组、金额、截止时间、来源字段归一化），writer 按带编号 `###` + 固定 `- 字段：值` 行成稿，渲染器据此生成表格；叙述式 monitor 报告由渲染器从加粗金额、日期与链接抽取字段，缺失字段显示「未载明」
- 模板工具：dti_template_list、dti_template_preview、dti_task_create、dti_task_list

## 工程结构

宿主代码全部是 `src/` 下的 TypeScript，`tsc` 产出 `lib/`（js + `.d.ts`）；两个客户端保持 JS，由 esbuild 生成 bundle。目录按能力域分组：一个目录一个变更理由，不设通用的 `lib/` 桶。目录规则、模块归属与新增目录门槛见 [docs/layout.md](docs/layout.md)。

~~~text
src/                        TypeScript 宿主源码
  index.ts                  插件入口
  paths.ts                  路径解析
  role-skills-entry.ts      角色技能入口
  config/                   配置 schema（连接 / 偏好）
  automation/               编排域：index / assembly / errors / i18n
    tools/                  自动化工具族（模板 / 任务 / 密钥 / 调度）
    scheduling/             调度计算、任务扫描、租约与调度点身份
    runs/                   运行执行、记录、状态、对账、看门狗与产物
    tasks/                  任务模型、任务服务、任务表、模板引擎
    reports/                报告契约、验收闸门、汇总与飞书卡片
    roles/                  角色守卫、角色技能、工具面与提示词拼装
    sources/                数据源注册表、取数状态机、探测与 source 健康归一化
    storage/                storageDomain 访问、兜底与数据迁移
  plugin-page/              页面路由、dispatcher、service/*、server/* 内核
    server/reports.ts       报告渲染器（md → HTML，唯一渲染来源）
    server/operation-log.ts 运维日志读取
  shared/                   公共类型守卫
  types/                    宿主与 schemastery 的最小类型声明
templates/                  内置任务模板（构建时复制到 lib/automation/templates）
pipeline/                   经宿主工具 dti_script_run 调用的 Python 规范脚本；schemas/ 随它放
config/                     宿主配置 schema（入口为 lib/config/index.js）
config-ui/src/client.js     配置卡源码 → config-ui/client.js
plugin-page/client-src/     页面客户端分片 → client.src.js → client.js
plugin-page/index.js        宿主页面入口（转发 lib/plugin-page/index.js）
lib/                        tsc 与客户端构建产物（不手改）
preset/  docs/  scripts/  test/
~~~

构建与验收：

~~~bash
npm install
npm run build     # clean + tsc + copy assets + esbuild 两条客户端管线
npm test          # build 后跑全量测试
npm run check:pack
npm run rubric
~~~


## 安装

~~~bash
dsh plugin --profile dti add /absolute/path/to/dsh-dti-intel
~~~

**本插件不发布到 npm**，只能按上面的路径方式安装。

安装目标必须是含 dsh-web-app / agentPresets 服务的 profile（如 web、desktop）。只有 dsh-base 的空 profile 会让七颗 preset 停在 pending。

重启 DSH 后，在预设选择器中选择「情报专家」（Intelligence Expert）。

## 使用

列出模板：

~~~text
dti_template_list
~~~

预览日报模板：

~~~text
dti_template_preview({ id: "dti-daily-news", date: "2026-12-04" })
~~~

创建每天 08:00 的日报任务：

~~~text
dti_task_create({ id: "dti-daily-news", date: "2026-12-04" })
~~~

创建每天 08:00 的报纸任务：

~~~text
dti_task_create({ id: "dti-newspaper-daily", date: "2026-12-12" })
~~~

创建每周一 09:00 的研究任务：

~~~text
dti_task_create({ id: "dti-weekly-research" })
~~~

## 目录

~~~text
dsh-dti-intel/
  package.json
  tsconfig.json
  cordis.patch.yml
  src/                      TypeScript 宿主源码
  templates/                内置任务模板资产
  pipeline/                 打包的 Python 管线脚本与 schemas/
  preset/dsh-dti-intel/     agent.patch.yml、tool-guard 与角色 skills/
  config/                   宿主配置 schema（入口走 lib/config）
  config-ui/                配置卡源码与构建产物
  plugin-page/              页面宿主入口、客户端分片与构建产物
  scripts/                  构建、检查与运维脚本
  docs/                     现行规范、工程复盘与索引（docs/README.md）
  docs/images/              README 界面截图
  lib/                      构建产物（不手改）
  test/
~~~

## 参与开发

新同学先读 [CONTRIBUTING.md](CONTRIBUTING.md)：本地搭建、命令、目录落点、硬性约束、常见改法与已知的坑；改动目录前先读 [docs/layout.md](docs/layout.md)。

## 报告格式与错误管线

报告的格式规则、渲染层级，以及运行错误的采集—脱敏—存储—展示链路，见
[docs/report-format-and-error-pipeline.md](docs/report-format-and-error-pipeline.md)。

格式规则的唯一来源是 `src/automation/reports/report-contract.ts`；改规则时三处（契约、
渲染器、写作技能）必须同步。

运行记录与错误明细保存在宿主的 storageDomain `runs` 表，页面只读该表；`scripts/backfill-run-errors.mjs` 只打印当前记录位置并以非零状态退出，不读写文件。

## 测试

~~~bash
npm test
~~~

## 回滚

~~~bash
dsh plugin --profile dti remove @alpar/dsh-dti-intel
~~~

## 故障排查

- 模板预览出现 {{...}}：模板变量未声明或未传值。
- dti_task_create 失败：检查 schedule 服务是否可用、agentPreset 是否已注册。
- 角色找不到：检查 preset 是否被 DSH 版本兼容加载，跑 npm test 的 presets 测试。
- 采集脚本路径错误：确认任务工作区（`workspaceRoot`）；历史绝对路径由 `buildRunPrompt` 统一改写为当前工作区。


## 插件详情页配置

中文详情页见 `plugin-page/README.zh.md`，英文见 `plugin-page/README.en.md`，由 locale 的 `meta.detail` 按宿主语言选择。
机器可读 schema 见 `config/plugin-config.schema.json`。

配置卡分「数据源 / 通用 / 包含的组件 / 环境检测」四个页签，其中「包含的组件」后显示当前组件数。数据源页管理数据源开关、角色授权、检测与凭据；取数走 gateway 三工具 `dti_source_state` / `dti_source_call` / `dti_source_call_batch`。内置 13 个数据源：12 个可直连（新闻 10、招投标 1、专利 1），另有 1 个人工取证来源 `tender-urls`（招投标URL采集）。`tender-cn`（全国公共资源交易平台）提供招投标与中标公告检索，`patent`（Google Patents）提供按公开日过滤的专利检索，均免凭据；调用方式见技能 `dti-news-protocol` 第 9.4 节。`tender-urls` 不是检索源：它持有一份可编辑的入口页清单（预置 16 条，含中国政府采购网各分网、省市公共资源交易平台、央企采购平台），调用返回 `manual_access` 属设计如此；采集端按清单用 `web_search` / `web_fetch` 取证。数据源详情会对每个入口页做真实抓取检测（单次 30s 超时、网络类失败最多尝试 4 次、后台运行并回传进度），逐条显示站点名、取数状态、正文字数、错误码与尝试次数；单页应用（Vue/政采云）纯 HTTP 取不到正文，检测会用 Playwright 渲染后再判，并在结果里标注「渲染」。Playwright 是运行时可选依赖，未安装时退回纯 HTTP 并在说明中写明原因。环境检测按包名检测两个可选依赖：`dsh-plugin-feishu-im`（推送，DTi 只认这个包，不是 `@xmanrui/dsh-im`）、`dsh-cost-meter`（费用）；综合网页检索走宿主 `web_search`，不依赖 `dsh-free-search`。缺失的依赖各自带该插件的安装说明。DTI 页面标题旁的「插件设置」按钮会打开本 bundle 的详情页并滚到配置卡。

运行设置中的最大步骤数只统计主会话的 step（子 Agent 各自探索不再挤占主控预算），最大工具调用数仍按主 Agent 与子 Agent 的 session tree 合计；达到上限后的下一次 step/tool 事件会触发树级取消并将运行记为失败。运行页 API `/health` 同时返回当前 profile 的必需与可选宿主能力状态，便于区分插件数据为空和宿主服务缺失。

当前仅支持飞书通道；钉钉、企业微信、Slack、自定义 webhook、邮件未接入。

## 质量检查

~~~bash
npm test           # 全量测试
npm run check:compat   # 8 项宿主契约断言
npm run check:layout   # 目录清单与结构守卫
npm run check:pack     # 发布包完整性
~~~

`check:compat` 覆盖配置 `.volatile()` 标记、卡片槽位名、包名对齐、密钥不回显等宿主契约。
`check:pack` 断言发布包含 19 项必需文件、0 项违禁内容。

按 [CONTRIBUTING.md](CONTRIBUTING.md) 第 11 节走 `dti-release`：合并 PR 与打 tag 只需 CI 通过；只有**发 GitHub Release** 前才用 `subagent` 启动独立子 agent，按 `dti-release-qa` skill 完成一轮质检并拿到 `PASS`。

## 版本

当前 v1.17.0。变更记录见 [CHANGELOG.md](./CHANGELOG.md)。

## 仓库

https://github.com/alpar/dsh-dti-intel
