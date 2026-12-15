# Changelog

本文件记录 DTi 新闻情报站（DTi Intelligence）插件的可见变更。版本号遵循语义化版本。

## [1.4.5] - 2026-12-15

触发器卡片里的选择值不再有 150px 上限（`13-css.js` 的 `.dti-trig-value` 只保留 `white-space: nowrap`），星期、时区这类长标签改为按内容自动撑开。此前选满多天时会拼成「周一、周二、周三、周四、周六、周日」并被截断成省略号。第二行顺序改为时间在前、时区靠右。新建任务弹框与任务配置页共用 `48-trigger.js` 与这条样式，两处一起生效。

## [1.4.4] - 2026-12-15

新建任务弹框改成与任务配置页同一套排版与组件：标题与任务分类同排、任务说明整行、任务指令用配置页的 `PlainTextEditor` 外壳配工作区/模式/触发器右栏、高级设置与通知沿用配置页样式，弹框宽度从 640px 加到 940px，使右栏宽度与配置页侧栏对齐。标题词条由「新建情报任务」改为「新建任务」。触发器卡片里时间控件移到时区之后（弹框与配置页共用 `48-trigger.js`，两处一起生效），并去掉节奏组的固定 270px 宽度——它会在大卡片里把时钟顶出卡片边界。工作区与模式仍是并排两列，列宽从均分改为 1.3:1，让最长的工作区名完整显示。弹框遮罩由 `position: fixed` 改为相对 `.dti-page` 的 `absolute`，此前它按整窗居中，在有左侧栏时看起来偏左。

## [1.4.3] - 2026-12-14

清掉重构遗留的死代码与误提交的运行产物。删除整块无人引用的旧编排模块 `subagent-orchestrator`（连同它的 12 项测试与顶层兼容 shim），以及 `workspace-root.ts`、`jsonDomainExists`、`listReportsAcross`、`cadenceLabel`、`renderTemplateBody` 等零引用导出与 `captureAgent` 整条死链。`tsconfig.json` 打开 `noUnusedLocals` / `noUnusedParameters`，此后未使用的导入与变量会直接构建失败。`.dsh-run-errors` 里两个被误提交的历史运行日志退出 git 跟踪（该目录本就写在 `.gitignore`），`automation/lib/dedup.js` 与 `runner.js` 两个目标已不存在的 shim 一并删除。文档同步：占位符清单补齐 `issue` / `issueNo` / `workspaceRoot` 并清掉已废弃的 `pipelineRoot` 写法，内置模板数改 14，README 测试数与失效的故障排查项更新，`report-format-and-error-pipeline.md` 补上 `REPORT_FORM_RULES` 与期号函数。

## [1.4.2] - 2026-12-14

子代理不再写死推理档位：`preset/dsh-dti-intel/agent.patch.yml` 删掉 collector-cn、collector-en 与 verifier 三处 `agentOptions.reasoningEffort`，改由宿主按本会话当前模型决定——未声明且路由不变时继承会话已生效的档位，路由变了则回落到目标模型默认档。此前写死的 `low` / `high` 会在换模型后直接失败（`hy4flash-free` 只支持 `high`，`deepseek-v4.1-flash` 不支持 `medium`）。lead 的编排说明补了委派时的分档口径：采集用最低档、核验用中间档或默认档、分析与写作优先质量，且只在工具暴露 `reasoning_effort` 时生效。配置卡的依赖检测结果改渲染在「环境依赖检测」框内，不再挂到整张卡片底部，与保存提示各自独立。

## [1.4.1] - 2026-12-14

报纸期号改由服务端按同系列已发布报告数计算：`report-contract.ts` 新增 `reportSeries` 与 `issueNoFor`，`prompt-builder` 的 `runVars` 注入 `issue`，`report-newspaper.ts` 覆盖期号行并补零三位，模板里写死的「第 001 期」不再出现。14 份模板 instruction 内的版式要求与 `{{issue}}` 占位符整段移出，形式约束改由 `prompt-builder` 的 `REPORT_FORM_RULES` 与 newspaper guidance 每轮注入，模板只留内容要求。

## [1.4.0] - 2026-12-14

配置卡把「推送」页签改名为「环境检测」，依赖检测从单条 feishu-im 扩到三个（新增 `dsh-cost-meter`、`dsh-free-search`），每个缺失的依赖各带自己的安装说明。推送总开关与飞书群 ID 移到「通用」页签末尾，通用页改为分区标题加分隔线。修掉依赖全判缺失的根因：`pluginManager.listBundles()` 少了 `{}` 参数，远程抛 `expected 1 argument(s), got 0` 被 catch 吞成空清单。主页标题旁新增「插件设置」按钮，点击打开本 bundle 详情页并滚到配置卡。

## [1.3.2] - 2026-12-13

热力图档位从绝对阈值改成按窗口内运行量排名，色阶拉开后深浅分得出来，悬停能看到每档对应的真实次数。组件从 `40-board.js` 拆到 `42-heat.js`。相对时间词条的 `relDays` 在 zh / en 里各定义两次、占位符还不一致，删掉重复后统一成 `{count}`。页面内容区 `.dti-page-inner` 的上下内边距从 18 / 72px 收到 1px，顶部筛选行与头部贴合。运行页角色耗时的费用改按 dsh-cost-meter 的 `config.currency` 取对应金额（CNY 用 `costCny`、EUR 用 `costEur`，其余按汇率换算），符号与小数位跟随该插件，不再固定按美元显示。

## [1.3.1] - 2026-12-13

兼容 Cordis 4：根上下文改用 `installScopeOf()` 取，`package-lock.json` 的 `dsh-tools` 改按注册表解析。核验脚本支持多批合并与 `--decisions`，near 去噪后复核量从 35 条降到 2 条；运行记录新增 `roleMetrics`，运行页按角色列耗时与费用。

## [1.3.0] - 2026-12-13

通知中心改成圆点严重度的时间线，标题下给精确到秒的时间与相对时间，失败附错误条数，成功记录不再列出，通知新增 `runAt`。看板右栏开关移到筛选行，收起后报告列表单列铺满。运行错误详情删掉展开按钮。

## [1.2.0] - 2026-12-12

分类「复盘」改名「报纸」（`review` → `newspaper`），新增 `dti-newspaper-daily` 与 `report-newspaper.ts`，报告详情统一走报纸版式。采集侧支持跨语言单实体配对、新增 `collect_github.py` 取 release，候选带 `primary_url`；看板运行健康改三块布局，右侧栏改可折叠面板，stale 告警按任务自身周期判定。

## [1.1.0] - 2026-12-11

骨架屏改成复用真实行类的布局镜像，块底色取 `--dsw-alias-bg-skeleton` 统一呼吸，下线 18 条手抄样式并补 `aria-busy`。按钮统一胶囊化，主按钮改用 `--dti-business` 深色块，危险按钮改实心，页头「新建任务」走宿主原生 primary。

## [1.0.7] - 2026-12-11

`verify_candidates.py` 去重改成 dup / near / keep 三档，URL 归一化补 `www.`、实体匹配改词边界，分类 emoji 白名单统一为 🏭。运行错误详情收成一行（单条 95px 降到 37px），页面盒改整宽滚动，正文留 1080px 居中栏。

## [1.0.6] - 2026-12-10

预设显示名改为「情报专家」，`DDI` 全部改成 `DTI`。飞书卡片组装收进 `feishu-card.ts`，脚本移入 `dti-feishu-delivery` skill 只留传输层，测试推送按任务文件名族挑报告。卡片标题改取报告大标题，副标题带生成时间。

## [1.0.5] - 2026-12-10

内部标识、工具名、路由与任务 id 前缀从 `ddi` 回退到 `dti`，内置任务 id 改为 `builtin_<模板id>`。新增 `namespace-migration.ts` 迁移 domain 表的键与记录前缀，`workspace-migration.ts` 把工作区指向切到 `~/.dsh/.dsh-dti-intel_workspace`。

## [1.0.4] - 2026-12-10

`dedup.ts` 到 `/dedup/stats` 再到统计卡的整条链路删除，看板统计卡从 6 张变 5 张，同时删掉没有调用方的 `runs.append`。新增工作区文件读写审计，写文件只剩租约、domain 兜底与报告 HTML 三处。

## [1.0.3] - 2026-12-10

删掉 `runner.ts` 与「没有 sessionController 时走 subagent launcher」的 fallback，运行记录只剩 `runTaskInNewSession` 写 domain 一条路径，`server/runs.ts` 的三个读函数只接 domain 表。`markSchedulerFired` 改写 scheduler 表，手动运行恢复推进水位。

## [1.0.2] - 2026-12-10

`session-runner` 直接读任务行的 `notifications`，为 `null` 时回退成 `{}`，绕过 `resolveTask` 已合并的 `feishu: true` 默认值，提示词因此误写成任务开关关闭。改用解析后的值，缺失按默认开启处理。

## [1.0.1] - 2026-12-10

模板添加成任务时前端只提交标题与指令，日程没进请求，而服务端 `fromTemplate` 只认 `trigger`；改为按配置页形状传 `timing`，两种形状都接受。日程摘要抽 `weekdayText()` 折叠工作日与周末，顺带修了星期编号错位与 cron `L` 泄漏。

## [1.0.0] - 2026-12-09

任务表、运行记录、调度状态、报告索引迁入宿主的 `ddi_automation.json`，删掉流水线根，domain 读取改用 `table(name)`。运行中的任务行补上取消运行与详情，会话 id 从运行记录补齐。

## [0.37.3] - 2026-12-09

运行中的任务改成一行一任务，右侧带取消运行与详情，取消走与运行页相同的 `/run/cancel`。取消按钮此前点不动，原因是会话 id 为空，现从运行记录补齐。

## [0.37.2] - 2026-12-09

提示词里的「流水线根目录：」标签统一改写为「工作区：」，旧运行日、run_id 与 `runs/`、`reports/` 下的日期改成本轮值。`promptFor` 注入 `workspacePathFor`，预览与真实运行同源。

## [0.37.1] - 2026-12-09

宿主 storageDomain 只暴露 `table(name)`，插件按 `tables.runs` 取值恒空，40 条运行记录在页面上显示 0，波次与调度状态改从 domain 读。页面存储拆到 `service/page-storage.ts`。

## [0.37.0] - 2026-12-09

任务表、运行记录、调度状态从流水线根迁入宿主 storageDomain，旧的 `tasks.json` 只作一次性升级来源，报告正文仍留工作区、由 domain 索引取。删掉 `DDI_PIPELINE_ROOT` 数据根与运行后的跨目录复制。

## [0.36.2] - 2026-12-09

自定义模板「每日 AI 新闻推送」改为随插件发布的 `dti-ai-news`，标题「每日AI新闻」，已有任务改绑并清掉 overrides 副本。`dti-daily-news` 升到版本 4，触发时间由 08:00 提前到 07:50。

## [0.36.1] - 2026-12-09

任务详情改按 `open.id` 从当前 `/tasks` 结果解析最新行，快照只作未添加模板的回落。此前切走再切回页签，表单会用旧快照初始化，值回退到修改前。

## [0.36.0] - 2026-12-09

运行列表与报告列表改为先全量过滤再游标分页，扫描上限提到 2000 并改名 `runScanLimit`。无效游标返回 `invalidCursor`，追加改用替换避免整页重复，加载更多加 ref 守卫与按钮禁用。看板预热与列表统一缓存键，`runs.history` 的总数改取匹配总数。

## [0.35.0] - 2026-12-09

`syncTemplate` 与 `hibernate` 保留工作区选择，复制任务补齐 `context`、`output` 与月报 `dayOfMonth`，JSON 模板开始解析 `output` 与 `version`。`describeCadence` 按 `dayOfMonth` 渲染排期，移除 `ddi_task_create` 的 `date`、`runId`、`week`、`month` 死参数。

## [0.34.0] - 2026-12-09

新增政策、科技、医疗健康三个领域各一套日/周/月模板，内置模板从 3 增至 12，frontmatter 加 `domain`，`report-contract` 加 `DOMAIN_CATEGORIES`。模板 `instruction` 改取 frontmatter，正文降为核验上下文，运行头不再重复。七个分类各配渐变与标签色。

## [0.33.0] - 2026-12-09

插件名统一为「DTi 新闻情报站」，包名和 dti- 前缀不变；任务指令换成 PlainTextEditor，按钮标签改用宿主 Button/Tag。分页统一为游标，收进 server/paging.ts 与 Pager，调度器加 isReady 就绪门，报告列表与运行历史按 mtime、size 缓存。

## [0.32.0] - 2026-12-08

模板合并成 dormant 任务记录，listTemplates 与 ensureDormant 共用一套数据，模板卡直接开 TaskDetail。触发器卡换宿主 Menu 行内布局，与新建弹框共用 48-trigger.js。重启对账 reconcileStaleRuns 按会话日志定终态并补产物同步，owner-lease 管跨进程单写者。

## [0.31.0] - 2026-12-08

模式下拉补上宿主 broken 过滤，剔除六个 ddi- 子角色，内置预设名走宿主键表映射。任务表单三处补 dayOfMonth 下拉，月末取值 'last' 排首位。新增 ddi-deslop 与 scan_ai_flavor.py。

## [0.30.0] - 2026-12-08

`bash` 超长报错改走 `error-digest`，压成退出码、行数与关键错误行；看板失败标签可点开明细卡，定位按 `pill.left` 减宽度算。

## [0.29.1] - 2026-12-08

配置页空白因为注入键仍写 `dtiCard`，组件已改用 `useDdiCard`，键改回一致；模板文件名补 `dti-` 前缀。采集窗口 24 小时改为下限，可放宽到 48 至 72 小时。

## [0.29.0] - 2026-12-07

内部标识从 dti 全改 ddi：CSS 类、Ddi* 组件名、ddi_ 工具族、/ddi-page 路由。迁移 4 个任务、52 条运行记录，包名与模板 ID 不动。

## [0.28.0] - 2026-12-07

显示名统一为「DTi 情报站」，mode 默认值前后端都落成 dsh-dti-intel。推送与测试改走老脚本 dsh_feishu_send.mjs。

## [0.27.0] - 2026-12-06

「浏览器打开」改走后端 /dti-page/report/open，绕开桌面层丢弃 blob: 的限制。tool/call 参数是 JSON 串，摘要统一解析 query/url。

## [0.26.0] - 2026-12-06

src/ 全量转 TypeScript，plugin-page 单体拆成 contract/route/service，新增聚合端点 /dti-page/board。配置卡改四分区并接飞书连接服务，页面拆 13 分片做懒加载。报告渲染统一。

## [0.25.0] - 2026-12-05

报告列表改成定时简报卡片，带分类图标、摘要与整卡点击，排序改按生成时间倒序。任务列表改四列加图标下拉菜单。运行页热力图铺 12 个月，失败日保留绿底加红描边。

## [0.24.0] - 2026-12-04

自建 schedule-calc 与 runner 替掉 36 处宿主 schedule。模板 roles 控制波次串并行，运行记录分 runs.jsonl 与 waves.jsonl。任务改在设定工作区新建会话，修掉取消误报。

## [0.23.0] - 2026-12-04

任务只能从模板创建，模板加 version 字段，建任务时把模板版本写进运行契约，prompt 出现「模板 vN」；任务页主按钮改为从模板创建，从零向导下线。

## [0.22.0] - 2026-12-03

热力图移到右栏，网格改 auto-fill minmax(11px,1fr)，窄栏不再挤成 6.8px；统计卡并入面板家族，统一边框、圆角与 tabular-nums。

## [0.21.0] - 2026-12-03

三页对齐 CapGen 2.35.0，补复制任务、三档排序、批量暂停和 PageBanners；修掉 `--dti-err` / `--dti-warn` 指向空值、暗色分隔线消失。

## [0.20.0] - 2026-12-03

新增 `score-rubric.mjs` 从明细行算分并回写总览；补时间筛选、可折叠 rail、行内菜单与 `/run/history` 代理，修掉 token 自引用。

## [0.19.0] - 2026-12-03

建立 `RUBRIC.md` 标尺，`/summary` 一次返回 stats、health 等四块，新增 `buildRunHealth` 七态计数与 `/runs` 分页，任务页补新建向导。

## [0.18.0] - 2026-12-03

补 `/run/detail`、`runStatePill` 七态、三筛选器与 `/run/cancel`；修掉 `filterRuns` 把 `days=0` 当 1 误滤旧运行。

## [0.17.0] - 2026-12-03

统一运行状态口径：`normalizeRunStatus` 把 success / passed 归一为 succeeded；主页接宿主 locale。

## [0.16.0] - 2026-12-03

详情页、配置卡、子智能体与任务页对齐 CapGen：配置卡接宿主 locale，17 个字段补 description，新增 `role-guard.js` 限制子角色可用的工具。

## [0.15.0] - 2026-12-03

任务子系统按 CapGen 三层重构，新增 task-model、task-store、task-service、run-status，模板卡改双入口；编辑器改防抖自动保存。

## [0.14.0] - 2026-12-03

提示词改分层契约，五层：元数据、任务描述、分类要求、任务指令、执行要求，元数据经 promptData 转义；修掉 monthly 降级和 cron 错序。

## [0.13.0] - 2026-12-03

看板顶部新增通知中心，按失败、超 48 小时未运行、从未运行等推导；热力图可点某天下钻，/heatmap 加 taskId，templateTiming 补 monthly。

## [0.12.0] - 2026-12-03

任务行开关、模板添加、运行热力图三处空壳接上真实端点，详情页补删除入口。模板新增 `templateTiming()` 从 trigger 反解时钟与星期，并修掉 prompt 被丢弃、时区读错层级导致 UTC 被替换。

## [0.11.0] - 2026-12-03

任务创建、保存、动作、运行记录四个写端点接到宿主 schedule 服务，详情配置页签改为可编辑，标题上限 120 字，头部补立即运行与暂停启用按钮。修掉时间显示毫秒、任务行重复拼时区、错误状态码被吞成 500 等问题。

## [0.10.2] - 2026-12-03

页面容器改为 min(1080px, 100%) 并居中，内边距取 clamp(20px, 3vw, 36px)，描述行与分区间距按 CapGen 的 .capital-automation-container 数值对齐。

## [0.10.1] - 2026-12-03

模板列表从独立页签移到任务页下方区块，卡片改成两列网格、摘要两行截断，页签回到看板、任务、运行三个；任务为空时模板区块照常显示。

## [0.10.0] - 2026-12-03

导航扩到看板、任务、运行、模板四个视图，详情拆三个页签，新增 /summary、/runs、/templates 端点。修掉 apply() 提前取 schedule 服务致任务视图永久不可用，运行记录改按 startedAt 排序。另修客户端括号不匹配导致的整页语法报错。

## [0.9.0] - 2026-12-03

六个内部角色从新会话的预设选择器隐藏，仍可被主预设委派调用：包装 roster 的 remoteExportList，过滤时保留预设声明，卸载时用 ctx.effect 还原原方法。

## [0.8.0] - 2026-12-03

六个内部角色的 order 改为正数 10 到 15、主预设改为 -1，想让内部角色从预设选择器消失。实测无效，真正的隐藏由 0.9.0 的 roster 过滤器完成。

## [0.7.3] - 2026-12-03

定论是宿主层不支持让子角色不出现在预设列表。预设 Config 只有 id、name、description、order、plugins 五个字段，没有 hidden；注册表 list() 全量返回、只按 order 排序；dsh-tool-subagent 明确拒绝内联角色，只认 agentPreset。

## [0.7.2] - 2026-12-03

exports 补上 "./locale/*.json"，插件列表的中文别名真正生效。宿主的 readPluginMeta 经 resolvePluginResource 读 locale/en.json，走 exports 映射，缺这条通配导出时 meta 为 undefined，客户端回退到包名。

## [0.7.1] - 2026-12-03

locale/zh.json 与 en.json 补齐 meta 块，含 title、description、detail。实测宿主当前只读 meta.detail，列表卡片标题仍回退包名，中文别名暂由 package.json 的 description 承担。

## [0.7.0] - 2026-12-03

主预设改名「数字孪生情报」，侧栏入口与页面标题由「数字孪生日报」同步改名，日报撰写角色另起名字避免同名。六个内部角色 order 改为 -6 到 -1，沉到用户预设之下。

## [0.6.0] - 2026-12-03

配置页改用宿主 Switch，字段行统一 0.5px 分隔线与 12px 三级色提示，两个界面共用一套设计 token。导航标签改 SegmentedControl，日报详情改为 markdown 渲染（先转义再建元素），移除自绘保存按钮。

## [0.5.1] - 2026-12-03

页面取数拿到 404 时不再显示裸的 HTTP 404，改为提示宿主端还没加载新版本路由、重启 DSH 后即可读取。原因是客户端 bundle 刷新即更新，宿主插件只在启动时加载。

## [0.5.0] - 2026-12-03

新增 `plugin-page/data.js` 纯函数层与 `/dti-page` 的五个端点，授权器 fail-closed 返回 401；修掉 `pipelineRoot` 读到 `.volatile()` 包装对象、路径变成 `[object Object]/reports` 导致端点全空。日志读取上限 512KB，超出只读尾部。

## [0.4.0] - 2026-12-03

新增侧栏入口「数字孪生日报」与主面板，含列表、任务、日志三个标签；plugin-page 拆 host 与 browser 两半，dsh.client 声明 platform: 'web'。配置页改为 SegmentedControl 四个分区。修保存失败时多写的 + + error.message 让 catch 自身抛错。

## [0.3.0] - 2026-12-03

加 i18n：locale 的 zh/en 两份文案覆盖 7 个分区 80+ 条，automation/lib/i18n.js 提供 translate、translator、resolveLocale，缺失 key 回退到 key 本身。配置项 locale 默认 zh。工具描述与错误消息改走 t()，客户端内嵌同一套查表逻辑。

## [0.2.1] - 2026-12-03

修发布与可移植性：`files` 补上 `scripts/` 与 `CHANGELOG.md`、排除 `__pycache__` 字节码、`pipelineRoot` 改用 `join(homedir(), ...)`、删掉死配置，裸 throw 改 `invalidInput`，并新增 `scripts/check-pack.mjs` 与 `npm run check:pack`。

## [0.2.0] - 2026-12-03

新增 `automation/lib/errors.js`，分 `INVALID_INPUT`、`NOT_CONFIGURED`、`UPSTREAM` 三类错误码并附 `guardUpstream`；17 个配置字段补范围约束（如 `reportLimit` 15–25、`dedupWindowDays` 1–7），schema 同步补 `x-storage`。

## [0.1.0] - 2026-12-02

首个可用版本，交付插件骨架与 7 个 Agent 预设的角色树、日报周报月度深挖三个任务模板、详情页配置与密钥落 DSH credentials，以及候选到报告的四段流水线数据契约。
