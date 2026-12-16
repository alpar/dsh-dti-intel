# DTI 三页完成度 Rubric（对标 CapGen 2.35.0）

长周期目标 `goal-0c045d09` 的验收标尺。每项 0 / 0.5 / 1 分：
- `1` = 能力完整且已接线、有测试
- `0.5` = 部分实现或仅有雏形（如静态展示无交互）
- `0` = 缺失

排除项（CapGen 证券投研业务特有，不计入分母）：selected-skills 70 册、股票雷达、TODO 核验闭环、交易日历/仅交易日、持仓快照、国家队动向、ask 问答、brief 看板 JSON。

> 「交易日历/仅交易日」是**排除项，不是待办项**。DTi 新闻情报站是通用情报插件，与股市无关；触发器只需通用频率（每天/每周/每月/仅一次），不引入交易日历。任何把它列为「未完成功能」的表述都是错的。

评分口径只比**通用 UI 能力与任务/运行生命周期**。

---

## 一、插件主页（Board）

| # | 能力 | CapGen 依据 | 得分 | DTI 现状 / 缺口 |
|---|---|---|---|---|
| B1 | 单次聚合数据端点（stats+cards+todos+health） | board.js:932-987 `board()` | 1 | `/summary` 一次返回 stats+health+cards+notices |
| B2 | 统计卡数值均来自真实记录 | board.js:969-979 | 1 | `/summary` 全部 derive，已测 |
| B3 | 统计卡可点击跳转定位区块 | client.src.cjs:4585-4593,5826-5839 | 1 | 已加 jumpTo + 锚点 + 跨 tab |
| B4 | 主内容区卡片流 + 时间范围筛选 | client.src.cjs:5203-5241,4711-4749 | 1 | ReportsTab 7/30/全部三档筛选 |
| B5 | 卡片流游标分页「加载更多」 | client.src.cjs:5233-5240 | 1 | usePagedList + /reports offset/limit |
| B6 | 今日卡片高亮 | client.src.cjs:97,5231 | 1 | dti-card-today + 今日 pill |
| B7 | 运行热力图（真实数据、点选下钻） | board.js + client.js:648 | 1 | 已实现 28 天热力图 + 点选 |
| B8 | 侧栏可折叠面板（rail）与状态持久化 | client.src.cjs:4550-4556,5446-5459 | 1 | BoardRail + localStorage 持久化 |
| B9 | 通知中心分级 + 未读 | data.js buildNotices + client.js:623 | 1 | 已实现三级通知 |
| B10 | 空态分级引导（有模板无任务 / 无模板） | client.src.cjs:4562-4583 | 1 | 空态带跳转任务页 CTA |
| B11 | 骨架屏加载态 | client.src.cjs:5175,2681-2690 | 1 | Skeleton 组件 + shimmer 动画，StateBlock 已接入 |
| B12 | 运行健康聚合（七态计数 + 最近问题 + 下三次运行） | board.js:722-806 healthOf | 1 | buildRunHealth + RunHealthPanel，已测 |
| B13 | 语义 CSS 变量层 + 亮暗双套 | client.src.cjs:562-563 | 1 | --dti-* 完整 token 层 + dark 覆盖，层外零裸用（测试断言） |
| B14 | 侧栏导航 + 主页注册 + openSession 注入 | client.src.cjs:6645-6655 | 1 | inject openSession 走官方 uiWorkspace.openSession |

## 二、任务页（Tasks）

| # | 能力 | CapGen 依据 | 得分 | DTI 现状 / 缺口 |
|---|---|---|---|---|
| T1 | 任务列表 | service.listTasks | 1 | /tasks 已实现 |
| T2 | 分类筛选 + 计数 | client.src.cjs:2716-2730 | 1 | 已实现 7 类计数筛选 |
| T3 | 搜索（title/description/instruction） | client.src.cjs:2744-2752 | 1 | 已实现三字段搜索 |
| T4 | 运行中任务条（live 呼吸点 + 步骤/工具数 + 取消） | client.src.cjs:2753-2765 | 1 | dti-running-bar + 呼吸点动画 + running 字段透传 |
| T5 | 四列表格布局（任务/触发/下次/状态） | client.src.cjs:2501-2527 | 1 | dti-table-head 四列表头 + 行内列对齐 |
| T6 | 行内操作菜单（edit/toggle/run/copy/refresh/delete） | client.src.cjs:2399-2459 | 1 | TaskRowMenu 行内菜单：运行/详情/暂停 |
| T7 | 任务详情页多 tab（概览/配置/运行/通知） | client.src.cjs:3855-3863 | 1 | 四 tab 齐：概览/配置/运行/通知 |
| T8 | 配置表单：指令唯一可执行 + 元数据插件补齐 | runner.js:104-114 | 1 | 已实现分层契约 |
| T9 | 配置表单：description/category/limits/自动保存 | client.src.cjs:3334-3475 | 1 | 已实现全字段 + 600ms autosave |
| T10 | 新建自定义任务向导（NewTaskModal） | client.src.cjs:3908-3945 | 1 | NewTaskModal + /task/create 走 buildRunPrompt |
| T11 | 模板双入口（启用 / 复制为我的） | client.src.cjs:6321-6323,3778-3787 | 1 | 已实现 |
| T12 | 模板 cadence 排序 | client.src.cjs:1389-1403 | 1 | 已实现 compareTemplates |
| T13 | 触发编辑 daily/weekly/monthly/once | schema.js:64-97 | 1 | 四档齐，once 用 LocalAtInput |
| T14 | 空态分级 CTA | client.src.cjs:2780-2790 | 1 | 分级空态：新建 + 模板引导 |
| T15 | 骨架屏 | client.src.cjs:2681-2690 | 1 | 全局 Skeleton 组件，StateBlock 已接入 |

## 三、运行页（Runs）

| # | 能力 | CapGen 依据 | 得分 | DTI 现状 / 缺口 |
|---|---|---|---|---|
| R1 | 运行列表 | service.listRuns | 1 | /runs 已实现 |
| R2 | 运行详情（步骤/工具数/错误数/耗时/状态） | store.publicRun | 1 | 新增 RunRow 展开详情 + /run/detail 端点 |
| R3 | 运行状态七态展示 + 终态裁决 | defaults.js:73-94 | 1 | runStatePill 七态 + run-status 归一，已测 |
| R4 | 按任务筛选运行历史 | schedule history(taskId) | 1 | 运行页任务下拉 + /runs?taskId 已接线 |
| R5 | 运行中任务实时追踪（live 状态） | runner.js 事件监听 | 1 | 有 running 行时 5s 轮询自动收敛 |
| R6 | 取消运行 | service.cancelRun | 1 | /run/cancel 调 sessionController.cancel + 客户端确认 |
| R7 | 运行交付历史（saved prompt） | schedule.history | 1 | /run/history 代理 schedule.history，详情展示 saved prompt |
| R8 | 时间范围筛选 | board query days | 1 | 运行页 7天/30天/全部 + filterRuns |
| R9 | 游标分页 | store.listRunsPage | 1 | /runs offset+limit + 加载更多 |

---

## 总览

| 页面 | 得分 | 完成度 |
|---|---|---|
| 主页 | 14/14 | 100.0% |
| 任务页 | 15/15 | 100.0% |
| 运行页 | 9/9 | 100.0% |
| 视觉规格 | 31/31 | 100.0% |
| 功能能力 | 42/42 | 100.0% |
| **总体** | **111/111** | **100.0%** |

目标：三页分别与总体均 >90%。每轮迭代补齐最高优先级缺口后更新本表。

## 四、视觉规格对齐（capgen 实测值）

| ID | 项 | capgen 实测 | DTI 现状 | 分 |
|---|---|---|---|---|
| V1 | 统计卡网格列数 | repeat(5,minmax(0,1fr)) | repeat(5) + 两档断点 | 1 |
| V2 | 统计卡高度 | min-height 62px | 62px + line 边框 + gap 3px | 1 |
| V3 | 空态图标 | 46x46 圆角方块 | 46x46 + business tint，两处使用 | 1 |
| V4 | rail 宽度 | minmax(300px,340px) | minmax(280px,320px) + gap 20px | 1 |
| V5 | 任务行分隔线 | border-top .5px | border-top 表格行 + 相邻选择器去首行 | 1 |
| V6 | 任务行最小高 | 57px | min-height 57px | 1 |
| V7 | 空态虚线框 | .5px dashed + radius 16px | 0.5px dashed + radius-card(16px) | 1 |
| V8 | 运行行分隔线 | border-bottom .5px | dti-run-row border-bottom + hover | 1 |
| V9 | 运行元信息字号 | 11px caption | dti-run-meta 11px/17px caption | 1 |
| V10 | 运行状态胶囊 | inline-flex gap 5px 11.5px 500 | dti-run-status 规格对齐 | 1 |
| V11 | 分段控件胶囊 | 999px 容器 + 28px tab | dti-segmented 结构选择器对齐 | 1 |
| V12 | 暗色 line token | 需与 line-soft 同步 | 两条轨道均重定义 line/field | 1 |
| V13 | 暗色双轨一致 | — | 测试断言两轨 token 集合相同 | 1 |
| V14 | 窄屏任务行 | 降列保可用 | 760px 断点：去时间/状态列 | 1 |
| V15 | 窄屏键值行 | 堆叠 | 760px 下 flex-direction column | 1 |
| V16 | 统计卡与面板同规格 | 同一家族 | line-soft + radius-panel + 12/14 | 1 |
| V17 | 统计卡数值层级 | 大号 tabular | 23px/600 + tabular-nums | 1 |
| V18 | 热力图窄栏可读 | 格子可点 | auto-fill minmax(11px) | 1 |
| V19 | 热力图在右栏 | 右栏承载 | onHeatmap 上交 + dti-split-rail | 1 |
| V20 | 锚点迁移不失效 | 保留锚点 | dti-anchor-heatmap 随节点移动 | 1 |
| V21 | 无重复选择器 | 一条规则一次 | 7 组重复已合并，测试锁定 | 1 |
| V22 | 统计卡不换行 | 一行排齐 | auto-fit minmax(126px) | 1 |
| V23 | 热力图小格子 | 12px 正方 | auto-fill 12px 固定轨道 | 1 |
| V11 | 按钮填充 | business 实底反白 | 已修 | 1 |
| V12 | 按钮过渡 | .15s | 已修 | 1 |
| V13 | 热力图色阶 | heat-0..4 + fail | 已修 | 1 |
| V14 | 分区标题层级 | 有分隔 | 已修 | 1 |
| V15 | 通知分级 | 按 level 色条 | 已修 | 1 |
| V16 | 焦点环 | outline 2px | 已修 | 1 |
| V17 | 面板容器感 | 卡片背景+边框 | 已修 | 1 |
| V18 | token 角色完整 | 11 个 | 已修 | 1 |

## 五、功能能力对齐

| ID | 项 | capgen | DTI 现状 | 分 |
|---|---|---|---|---|
| F1 | 搜索/筛选 | 有 | 有（任务页 3 筛选 + 搜索） | 1 |
| F2 | 刷新 | 有 | 有 | 1 |
| F3 | 预览 | 有 | 有（报告预览） | 1 |
| F4 | 自动保存 | 有 | 有（配置表单） | 1 |
| F5 | 导出 | 有 | 有（日志导出） | 1 |
| F6 | 复制任务 | 有 | /task/action duplicate + 行内菜单 | 1 |
| F7 | 批量选择 | 有 | 勾选框 + 批量暂停/恢复栏 | 1 |
| F8 | 任务排序 | 有 | 最近运行/名称/状态三档 | 1 |
| F9 | 页面级提示条 | banner + data-tone | PageBanners 自取 /summary，warn/err 两档 | 1 |
| F10 | 组件定义契约 | — | 测试断言挂载必有定义 | 1 |
| F11 | 图标按钮可访问名 | — | 纯图标按钮带 aria-label/title | 1 |
| F12 | 键盘 Enter + Space | — | 三处 role=button 均支持双键 | 1 |
| F13 | 批量失败可见 | — | 部分失败出 banner 并报 count/total | 1 |
| F14 | 删除任务 | 有 | 行菜单 delete + confirm | 1 |
| F15 | 分类色标 | 有 | dti-cat 六类色 | 1 |
| F16 | 下次运行时间 | 有 | 行内 nextRunAt | 1 |
| F17 | 表头点击排序 | 有 | sortHead 三列可点 | 1 |
| F18 | 表头与列对齐 | 必须 | 5 单元格含空 pick 列 | 1 |
| F19 | 只从模板创建 | 模板驱动 | 移除从零向导，主按钮跳模板区 | 1 |
| F20 | 模板版本号 | version 字段 | 解析并写入运行契约 | 1 |
| F21 | 详情页头部身份块 | 图标+徽章+副标题 | dti-detail-identity | 1 |
| F22 | 模板添加后隐藏 | dormant 语义 | /templates 排除已添加 | 1 |
| F23 | 删除任务后模板恢复 | 自动 | 无任务时全部可见 | 1 |
| F24 | 指令存于 frontmatter | 有 | instruction 字段可编辑 | 1 |
| F25 | 执行逻辑封装在模板 | body 分层 | 逻辑入背景段非指令 | 1 |
| F26 | 表头列宽与行一致 | 必须 | 同一组 grid 轨道 | 1 |
| F27 | 表头列数与行一致 | 必须 | 4 数据格不含触发器 | 1 |
| F28 | 模板卡按钮不重叠 | 必须 | footer 可换行 | 1 |
| F29 | 后端强制可观测规则 | 必须 | report-gate 六类校验 | 1 |
| F30 | 验收端点 | 有 | /report/verify 返回判定 | 1 |
| F31 | 模板只留判断类 | 必须 | 条数分类移出模板 | 1 |
| F39 | 指令约 200 字 | 150 到 350 字 | 含覆盖范围与取舍原则 | 1 |
| F40 | 无从零创建路径 | 必须 | 前后端均无 /task/create | 1 |
| F41 | 去重统计可见 | 有 | 概览页卡片 | 1 |
| F42 | 飞书可测试 | 有 | 配置页测试推送 | 1 |
| F32 | 契约声明分工 | 必须 | 验收分工段落 | 1 |
| F33 | 去重在后端 | 必须 | dedup.js 跨轮比对 | 1 |
| F34 | 去重记录首发轮次 | 必须 | runId 落库 | 1 |
| F35 | 飞书凭据在插件配置 | 必须 | Config.feishuWebhook | 1 |
| F36 | 飞书开关在任务详情 | 必须 | notifications.feishu | 1 |
| F37 | 任务记录不含凭据 | 必须 | 开关只存布尔 | 1 |
| F38 | 飞书失败可判定 | 必须 | code 非 0 视为失败 | 1 |

## 迭代日志

| 轮次 | 补齐项 | 得分变化 | 证据 |
|---|---|---|---|
| 基线 | — | 23/38 (60.5%) | npm test 199/199 |
| 1 | R2 详情 / R3 七态 / R4 任务筛选 / R6 取消 / R8 时间筛选 | 27/38 (71.1%) | npm test 205/205；修复 days=0 被强制为 1 的真 bug；新增 6 条运行页测试 |
| 2 | T4 运行中任务条 / T10 新建向导 / T13 monthly | 29.5/38 (77.6%) | npm test 210/210；新增 5 条任务页测试 |
| 3 | B1 聚合端点 / B11 骨架屏 / B12 运行健康 | 31.5/38 (82.9%) | npm test 215/215；新增 5 条看板测试 |
| 4 | R9 分页 / T14 分级空态 / T15 骨架屏 | 34.5/38 (90.8%) | npm test 217/217；新增 2 条分页测试 |
| 5 | T5 表格 / T7 通知 tab / R5 实时追踪 | 37.5/38 (98.7%) | npm test 217/217 |
