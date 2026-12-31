---
name: dti-pipeline-roots
description: DTi 私人情报站的工作区与工具定位约定：一切读写都落在任务会话自己的工作区内，禁止为数据找外部根目录，禁止提权。
---

# 工作区与工具定位

## 1. 何时使用
任务需要读写报告、运行产物、日志或调用 DSH 自带工具时使用本 skill。

## 2. 只有一个根：当前会话工作区

**你的工作区就是你的根。** 报告、运行产物、日志全部写在工作区内，用相对路径即可：

- 产出：`reports/<stem>.md`
- 本轮产物：`runs/<run_id>/`
- 日志：`logs/`

不要去找、也不要假设存在一个「流水线根目录」。所有产物只写当前会话工作区：沙箱只允许写工作区，无人值守运行禁止提权，写到外部绝对路径必然失败。

如果任务文本里出现某个绝对路径（含 `digital-twin-intel-pipeline` 字样），忽略它，用相对路径写自己的工作区；不要 `cd` 过去，不要为它提权。

## 3. 相对路径约定

在会话工作区内一律使用相对路径，先确认当前位置再操作：

- 报告：`reports/<stem>.md`，不要自己渲染 HTML。
- 运行产物：`runs/<run_id>/`（由宿主创建，写入其中的中间文件用相对路径）。
- 日志：`logs/`。
- 脚本与资源：优先用插件包内的路径（见第 4 节），不要假设工作区内存在 `scripts/` 或 `skills/`。

## 4. 工具定位

- 网页检索与正文抓取：综合网页检索直接调用宿主 `web_search` 工具，抓正文用宿主 `web_fetch` 或 gateway 的 `webfetch` source；其余数据源经 `dti_source_call` / `dti_source_call_batch` 调用，以 `dti_source_state` 列出的 source 与 actions 为准。
- 飞书投递脚本只有一份，随 skill `dti-feishu-delivery` 发布（`preset/dsh-dti-intel/skills/dti-feishu-delivery/scripts/dsh_feishu_send.mjs`）。用 `require.resolve('@alpar/dsh-dti-intel/package.json')` 定位包目录后直接执行该绝对路径（运行提示词里已给出完整命令），**不要复制到 `runs/`、`_work/` 或工作区，也不要复用历史运行留下的副本**——副本会和插件版本脱节，推出去的卡片标题/副标题与报告不一致。
- 卡片内容由插件组件生成：标题取报告自己的一级/二级大标题，副标题是「DSH 自动生成 · 调度 · 报告文件时间」。不要用 `--title`/`--subtitle` 覆盖，除非报告确实没有大标题。
- 飞书 IM 插件：优先 `DSH_FEISHU_PLUGIN_DIR`；否则跨 profile 找 `dsh-plugin-feishu-im`。状态文件优先 `DSH_FEISHU_STATE`，默认 `<home>/.dsh/feishu-im/state.json`。
- 插件包：跨 profile 找 `node_modules/@alpar/dsh-dti-intel`，用 `require.resolve('@alpar/dsh-dti-intel/package.json')` 取其真实目录。

## 5. 任务工作区边界

会话在任务选定的工作区运行，写文件只落在该工作区内。任务的 `runs/`、`reports/` 就是工作区里的同名目录，由宿主直接读取，不需要任何事后同步。不要在提示词里要求 Agent 写工作区之外的路径，也不要为访问外部目录提权。

子角色没有 bash 与 write/edit：运行产物用 `dti_artifact_write` 写到 `runs/<run_id>/`，规范脚本用 `dti_script_run` 跑，最终 `reports/` 由主 Agent 用 `dti_report_publish` 落盘。

## 6. 外部绝对路径的处理
任务文本若含外部流水线绝对路径（含 `digital-twin-intel-pipeline` 段），运行时由 `buildRunPrompt` 统一改写为当前工作区；Agent 若读到未改写的旧路径，按第 2 节忽略并用工作区相对路径，不要照抄执行。
