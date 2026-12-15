# DTi 新闻情报站（DTi Intelligence）

DTi 新闻情报站（DTi Intelligence）：通用情报站插件，主会话编排六个子 Agent，产出日报与周期性研究报告。日报、周报、月报都通过插件内的模板管理。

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
- 角色 preset：dti-collector-cn、dti-collector-en、dti-verifier、dti-analyst、dti-daily-writer、dti-research-writer
- 主 preset 挂六个专用 spawn 工具：subagent_dti_collector_cn 等
- 六个角色都是子 Agent（子节点，maxDepth 1），不允许再创建下游子 Agent
- 自动任务模板：`automation/templates/` 下按领域分组，每个领域一套日/周/月：
  - 数字孪生：`dti-daily-news.md`、`dti-weekly-research.md`、`dti-monthly-deepdive.md`
  - 政策：`dti-policy-daily.md`、`dti-policy-weekly.md`、`dti-policy-monthly.md`
  - 科技：`dti-tech-daily.md`、`dti-tech-weekly.md`、`dti-tech-monthly.md`
  - 医疗健康：`dti-health-daily.md`、`dti-health-weekly.md`、`dti-health-monthly.md`
  - AI 新闻：`dti-ai-news.md`（每日AI新闻，关注 AI coding 与具身智能）
  - 报纸：`dti-newspaper-daily.md`（每日新闻报纸，任务分类「报纸」，插件渲染为分栏报纸版式 HTML）
- 任务分类「复盘」已更名为「报纸」（内部键 `newspaper`）：该分类的报告由插件渲染成报头 + 分栏栏目的报纸版式 HTML，writer 仍只产出 md
- 模板工具：dti_template_list、dti_template_preview、dti_task_create、dti_task_list

## 工程结构（3.1 重构后）

宿主代码全部是 `src/` 下的 TypeScript，`tsc` 产出 `lib/`（js + `.d.ts`）；两个客户端保持 JS，由 esbuild 生成 bundle。

~~~text
src/                       TypeScript 宿主源码
  index.ts                 插件入口
  paths.ts                 路径解析
  config/                  配置 schema（连接 / 偏好两块）
  automation/              工具族、调度、执行、存储、通知
    lib/report-contract.ts 报告格式契约（分类、标题模板、层级名的唯一来源）
    lib/report-gate.ts     报告验收闸门（按报告类型校验）
  feishu/                  纯 fetch 客户端、0600 状态文件、连接服务
  plugin-page/             路由契约、dispatcher、service/*、server/* 内核
    server/reports.ts      报告渲染器（md → HTML，唯一渲染来源）
    server/operation-log.ts 运维日志读取
  scripts/                 构建管线与运维脚本（含 backfill-run-errors.mjs）
lib/                       tsc 构建产物（不手改）
config-ui/src/client.js    配置卡源码 → config-ui/client.js
plugin-page/client-src/    页面客户端分片 → client.src.js → client.js
scripts/build-*.mjs        server / page / config 三条构建管线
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
  src/                      TypeScript 宿主源码
  lib/                      构建产物
  preset/dsh-dti-intel/agent.patch.yml
  preset/dsh-dti-intel/skills/
  automation/templates/     运行时模板资产（构建时复制到 lib/automation/templates）
  config/plugin-config.schema.json
  config-ui/                配置卡源码与产物
  plugin-page/              页面宿主 shim、客户端分片与产物
  scripts/                  构建与运维脚本
  docs/                     设计与规范文档
  docs/archive/              历史方案与旧复盘（已被现行设计取代，只作参考）
  docs/images/              README 界面截图
  test/
~~~

## 参与开发

新同学先读 [CONTRIBUTING.md](CONTRIBUTING.md)：本地搭建、命令、目录落点、硬性约束、常见改法与已知的坑。

## 报告格式与错误管线

报告的格式规则、渲染层级，以及运行错误的采集—脱敏—存储—展示链路，见
[docs/report-format-and-error-pipeline.md](docs/report-format-and-error-pipeline.md)。

格式规则的唯一来源是 `src/automation/lib/report-contract.ts`；改规则时三处（契约、
渲染器、写作技能）必须同步。

历史运行的工具失败可从会话日志回溯：

~~~bash
npm run backfill:runs -- --dry   # 预览
npm run backfill:runs            # 写入
~~~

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

配置卡分「通用 / 环境检测 / 包含的组件」三个页签。环境检测按包名检测三个依赖：`dsh-plugin-feishu-im`（推送，DTi 只认这个包，不是 `@xmanrui/dsh-im`）、`dsh-cost-meter`（费用）、`dsh-free-search`（检索）；缺失的依赖各自带该插件的安装说明。DTI 页面标题旁的「插件设置」按钮会打开本 bundle 的详情页并滚到配置卡。

当前仅支持飞书通道；钉钉、企业微信、Slack、自定义 webhook、邮件未接入。

## 质量检查

~~~bash
npm test           # 732 项测试
npm run check:compat   # 8 项宿主契约断言
npm run check:pack     # 发布包完整性
~~~

`check:compat` 覆盖配置 `.volatile()` 标记、卡片槽位名、包名对齐、密钥不回显等宿主契约。
`check:pack` 断言发布包含 16 项必需文件、0 项违禁内容。

## 版本

当前 v1.4.13。变更记录见 [CHANGELOG.md](./CHANGELOG.md)。

## 仓库

https://github.com/alpar/dsh-dti-intel
