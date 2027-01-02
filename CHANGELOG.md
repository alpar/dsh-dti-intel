# Changelog

本文件记录 DTi 情报站（DTi Intelligence）插件的可见变更。版本号遵循语义化版本。

只保留有 GitHub Release 的版本条目，每个条目汇总该版本及其之前未发布 Release 的若干小版本的改动。完整逐版记录见 git 历史。

## [1.17.1] - 2027-01-02

修复定时任务在模型长流式输出期间被空闲看门狗误判 `IDLE_TIMEOUT` 中止的问题。

**流式输出续期空闲计时。** 模型流式产生 reasoning chunk 期间宿主不落盘持久化事件（assistant 消息在流结束后才写入），原空闲看门狗只认 `session/event` 与持久化事件轮询，把 2027-01-02 睡前故事任务持续 210 秒、约 1.1 万个 chunk 的正常输出判成无进展并中止。现订阅宿主 `agent/assistant-stream` 事件，按运行会话树过滤后为流式 chunk 重新武装空闲计时，并把最近流式活动时间纳入空闲重查判定；其他会话的流式不会错误续期。新增两条回归测试（长流式保持运行、无关流式仍按时超时），全量测试 1126 条通过。

## [1.17.0] - 2026-12-30

运行费用详情页把同一智能体多次派出的会话合并为一行，并补全失败运行的「已补跑」标记。

**同角色多次会话合并。** 同一 run 内一个角色可能被派出多个会话（如 collector 以 `max-tokens` 结束后主控新建会话重试），此前 `roleMetrics` 按会话分行，页面把同一个智能体显示成多行。新增 `server/role-merge.ts`，在 `attachRoleCosts` 读取时把 `role` 相同的行合并为一行：汇总墙钟、活跃时间、步骤、工具调用、回合数与费用，保留各会话的回合分段与 `sessionIds` 列表；不写回存储记录。全量测试 1124 条通过。

**已补跑标记。** `scanAutoResume` 除宿主的 `session-auto-resume` 外，还识别 `retry` 消息与同一 run 任务提示的重新投递（仅当上一回合以未完成态结束）；看板健康面板对续跑后完成的失败运行显示「已补跑」。

## [1.16.0] - 2026-12-29

运行列表「费用详情页」的时间线对多回合角色按回合分段显示；另含采集角色正文通道、步骤预算与角色工具面的一组修复。

**按回合分段。** 运行事件采集与回溯补全记录每轮 `turn/start` → `turn/end` 区间，写入 `roleMetrics.segments`；时间线每个回合渲染一段色块、回合间等待留白，悬停显示「回合 N · 时长」，旧记录无 `segments` 时回退整段墙钟。

**历史记录补段。** 旧运行记录没有 `segments`，读取时从会话日志（`scanTurnSpans` / `readTurnSegmentsFromLog`）解析每轮回合区间补齐，再裁剪到角色墙钟窗口；不写回存储记录，按 `mtime + size` 缓存。

**采集角色正文通道。** webfetch 源默认授予全部检索角色（collector-cn/en、verifier），gateway 直连抓取作为正文第一通道；新增一次性迁移 `2-webfetch-retrieval-grant`，并集补齐存量 `source_settings.webfetch` 的缺失角色并推进 revision，幂等且已授权或空配置不动。

**步骤预算与角色工具面。** `maxSteps` 只累加主会话 step/start（toolCalls 仍按全树合计）；verifier/analyst 硬拒绝宿主 PTC 程序工具 `cua_run_code`，且 `read` / `read_image` 只能读本轮 `runs/` 产物；`wait_for_agents` 默认等待窗口 30s→90s（上限 60s→180s）。

新增 11 条测试（授权迁移、角色工具面、主会话步骤上限、等待窗口、segments 归一化、会话日志回合解析与历史补段），全量 1119 条通过。

## [1.15.2] - 2026-12-28

监控报告版式与期号的一轮修复：看板按内容兜底选版式，运行收口对产物命名告警，报告期号在写作层与渲染层算出同一个数，状态条文案跟随真实统计口径。

**监控报告版式兜底。** 看板的报告版式由文件名推断（monitor 字样 → 监控画报），命名漂移的报告会落到报纸版式。新增 `monitorShaped` 按内容判定：条目里真实声明字段行不少于 2 个、这样的条目不少于 3 条，即按监控画报渲染；序号条目式的日报不受影响。

**报告命名告警。** 运行收口把任务声明的 output 路径与实际报告文件名比对，不符记 `REPORT_NAME_MISMATCH` 警告（不降级运行状态），命名漂移从此在运行记录可见。

**期号两层对齐。** prompt 侧从模板 output 提取系列前先替换 {{date}} 占位符——此前占位符让系列提取失败、回退到一个磁盘上不存在的系列名，期号恒为 1；期号数字同时注入写作规则的期号行，writer 与渲染层印同一个数，不再靠 writer 猜或省略。

**状态条文案。** 专利报告状态条「类型 / 频率：专利 · 每日监测」改为「类型 / 口径：专利 · 7 日窗口」——模板调度改为每周后旧文案不再为真，渲染层改按报告自身统计口径（报告日往前 7 天）陈述。

新增 6 条测试（内容兜底、命名守卫、期号注入），全量测试与 verify 五道门通过。

## [1.15.1] - 2026-12-27

修复运行记录被空闲看门狗误杀：会话与全部子代理正常完成、报告已产出，运行记录却定格为 failed（IDLE_TIMEOUT）。

**喂狗链路加固。** 运行空闲计时的三条重置路径（session/event 订阅、30 秒会话树轮询、turn 边界重摆）都是 best-effort，曾同时断档导致健康运行被误判空闲。现在树轮询的探针加 12 秒上限，挂起的 sessions 调用不再卡死轮询循环；watchdog 的 `fired` 去重标志允许复查重摆后再次触发，真挂死的运行仍能被兜底终结。

**开火前复查会话树。** 空闲看门狗触发时先复查会话树最新事件：空闲窗口内仍有事件视为真进展，重摆再等一轮而不终结运行；会话树（持久化事件）是进展的地面真相，不再依赖投递通道。运行终结时同步停掉会话树，消除「会话还在跑、记录已定格」的分裂。

**结算兜底仲裁。** 结算时若会话树在空闲窗口内仍有事件，IDLE_TIMEOUT 从 error 降为 warn，运行状态改记 `unknown_after_restart` 而非假报 failed。

新增 7 条测试（watchdog 重摆语义、复查判定、端到端误杀复现），全量 1102 条通过。

## [1.15.0] - 2026-12-26

报告内嵌图片完整性审计、运行费用按会话树汇总，以及运行列表的续跑标记与费用入口。

**报告内嵌图片审计。** 新增 `report-images.ts`：对报告里的 `data:` 图片解码校验（base64 往返、SVG 标签配对、位图签名）。`dti_report_publish` 在写入前先审计，坏图直接拒绝（`report_image_invalid`）；运行产物核验发现坏图记 `REPORT_IMAGE_INVALID` 并把运行判为 `failed`，`pictorial` 也纳入报告类产物检查。另提供 `dti_report_publish` 的 `sourcePath` 参数，从工作区已校验的合并稿直接发布，避免模型重抄大段 base64 被输出上限截断。新增 `run-image-audit.ts`，对旧的成功画报运行做一次幂等修复。

**运行费用按会话树汇总。** `/runs` 与运行详情在读取时从 dsh-cost-meter 账本按会话树（主会话 + 全部子代理）汇总 `run.cost`，旧记录没有 roleMetrics 也能显示费用；费用数值缺失时回退到角色行。

**续跑标记。** session-log 新增 `scanAutoResume` / `readAutoResumeEvidence`，从会话日志识别宿主重启后的自动续跑；运行列表与详情显示「已续跑」徽标。

**费用入口。** 运行列表的展开入口改为「费用 ¥xxx」金额文本本身（点击展开角色/费用面板），删除单独的「费用」按钮与「最慢」角色文案；`roleCount`、`slowestRole` 词条移除。

## [1.14.11] - 2026-12-23

补强 `session-log` 的输入兼容与报错边界，并把第二轮 QA 的运行踩坑沉淀进质检技能。

**session-log 支持纯 JSONL 输入。** 此前直接对未压缩的 `.jsonl` fixture 跑 `session-log`，`zstd -dc` 失败后逐帧解压得到空串，会输出 `events: 0` 且退出码为 0，容易误导 QA。现在 `decodeLog` 在非 zstd 帧头时按纯 JSONL 直接解析（`decodedBy: "plain-jsonl"`）；既非 zstd 又非非空 JSONL、或解出 0 条事件时报错并返回退出码 1。新增 2 条测试覆盖纯 JSONL 读取/CLI 输出与垃圾输入退出码。

**QA 踩坑沉淀。** `dti-release-qa` 技能与 `docs/release-qa.md` 新增 4 条实测经验：`session-log.toolErrors` 与 `run.errors` 口径差异（bash `isError:false` 带 `[exit code: 1]` 由运行管线记 `COMMAND_FAILED`）；隔离宿主收尾按端口 `lsof` 清理残留子进程；报告详情页要点「返回列表」回列表且标题定位加 `exact:true`；行为级停用探针参数名是 `shouldStop`（`true` 表示停止），`isDue` 判定需 `createdAt` 与 `lastFiredAt` 参照。

## [1.14.10] - 2026-12-23

新增 `scripts/session-log.mjs`（`npm run session:log`）：一条命令解压 DSH 会话日志并取出 QA 所需资料。

**为什么要它。** `session.v4.jsonl.zstd` 是追加式多帧 zstd，Node 22 的 `zstdDecompressSync` 与流式 API 都只解第一帧——真实样本 179 帧、1.6MB，单帧解压只得到 212 字节。此前 QA 只能手写按 magic `28 B5 2F FD` 切分的逐帧解压。

**能力。** 输入可以是日志文件、会话目录或 session id（默认按 `$DSH_HOME/sessions` 或 `~/.dsh/sessions` 查找）；优先调用 `zstd -dc` 解全部帧，没有 CLI 时按帧 magic 逐帧回退。默认输出可读摘要：会话 id/cwd/preset、`model`（provider/model/reasoningEffort）、最后一次 `turn/end`、user/assistant 消息数、tool 调用与错误数、最后一条助手文本；`--json` 输出结构化结果，`--full` 附全部助手文本，`--events` 输出原始事件。

**文档与测试。** `dti-release-qa` 技能与 `docs/release-qa.md` 的踩坑提示改为直接用这条命令，不再教手写多帧解压。新增 `test/session-log-tool.test.mjs` 5 条：字段提取、坏尾行不吞前文、双帧解压、三种路径解析、CLI 按 session id 读 JSON。

**首轮 QA 后的修正。** 真实宿主日志上没有 `model/selection` 事件（只有显式覆盖模型时才记），模型信息在 `request/header.header.config`、`request/context` 与 `assistant/message.data.message.source`；原工具只认 `model/selection`，真实日志会读到 `model: none`。现按 `request/header` → `request/context` → `assistant/message.source` 回退提取，显式 `model/selection` 仍优先。`tool/result` 的 `isError` 真实位置在 `data.message.isError`，原工具读顶层会漏计错误；现读 `data.message.isError`，并按 `toolCallId` 关联 `tool/call` 的名字，旧结构仍兼容。测试事件改用真实宿主结构，并新增「无 `model/selection` 仍能取到模型」「显式选择覆盖」「真实结构工具错误计数」「成功结果不算错误」4 条。同时修正 `docs/release-qa.md` 常见失败清单漏掉的 `--silent`，并把 1.14.9 的测试条数描述改为不带具体数字。

**监控报告补测与技能修正。** 首轮 QA 只测了报纸与画报两套版式，漏掉第三套 `monitor`（招投标与中标 / 专利）；`dti-release-qa` 技能与 `docs/report-format-and-error-pipeline.md` 的「两套」表述已改为三套并列出 `renderMonitorHtml()`，Stage 3 与 C2 检查矩阵要求三套都覆盖，另加守卫测试锁定。

## [1.14.9] - 2026-12-23

修掉 1.14.8 Release QA 报告里的两条非阻断观察项，并把该轮 QA 的运行过程备注沉淀进 QA 技能。

**报告索引按真实路径去重。** `workspaceRoots()` 此前直接用原始字符串做 Set，macOS 下 `/tmp/x` 与 `/private/tmp/x` 被当成两个工作区，索引把同一份报告存两行、列表出现重复。现在新增 `src/shared/paths.ts` 的 `canonicalWorkspacePath()`（`realpathSync`，路径不存在时退回词法绝对路径），工作区根集合、索引扫描与旧行清理都按规范路径比较，别名写法的旧行会被自动 prune。

**期号计数同步按规范路径匹配。** `publishedReports()` 用索引行 `workspacePath` 与任务工作区字符串严格比较，别名路径会匹配不到、期号从 1 重算。现在两侧都过 `canonicalWorkspacePath()`，同一工作区两种写法仍计入已发布篇数。

**QA 技能补运行踩坑。** `dti-release-qa` 技能修正迁移描述（全新安装首启跑三个 no-op 迁移并写水位、二启跳过），并补入本轮实测：多帧 zstd 会话日志需按 magic 逐帧解压、隔离宿主 `/workspaces` 为空需先 `cd` 到 `facts.work`、预览说明弹窗与 `inert` 侧栏入口的 Playwright 点法、`no-such-preset-qa` 构造失败链路、停用验证被审查拒绝时改用行为级脚本。`docs/release-qa.md` 的委派模板与常见失败清单同步。

**测试。** `test/report-index-sync.test.mjs` 新增 2 条：同一工作区两种写法索引只留一行、别名旧行被清理；`test/run-published.test.mjs` 新增 1 条：别名写法仍能匹配真实路径的已发布行。

## [1.14.8] - 2026-12-23

插件中文名从「DTi 新闻情报站」改回「DTi 情报站」，英文名 DTi Intelligence 与包名 `@alpar/dsh-dti-intel` 不变。情报范围已不限于新闻，还包含招投标与专利。

**改名范围。** 插件清单 `displayName` 与 `description`、`locale/zh.json`、页面侧栏与标题、配置卡词条、任务运行抬头、飞书卡片页脚、监控与报纸报告页脚、预设人设与角色技能、文档与测试守卫全部同步；`config-ui/client.js`、`plugin-page/client.src.js`、`plugin-page/client.js` 与 `lib/` 构建产物随 `npm run build` 重新生成。CHANGELOG 里的历史条目保留当时的名称不改。

**文档与材料。** README、插件详情页（中英文）、AGENTS、CONTRIBUTING、RUBRIC、工程复盘与 `dti-release-qa` 技能同步新名；README 首段与插件详情页补充「覆盖新闻、招投标与专利」的定位，插件详情页补上招投标与中标监测、专利监测模板说明；文档截图随新界面重新截取。

## [1.14.7] - 2026-12-23

把 Release QA 子 agent 的只读边界写进技能，明确禁止它自己创建 Release 页。

**背景。** 1.14.6 的 QA 子 agent 在回报时顺手执行了 `gh release create`，越过了「不得创建 Release」的边界；原技能只在执行环境段用半句话带过，委派提示也写得太轻。

**改法。** `dti-release-qa` 技能在「身份与边界」「执行环境与凭据边界」「禁止事项」「与 dti-release 的衔接」四处写死：QA 只读、交付物只有六段报告；禁止 `gh release create` / `gh release edit` / `gh release delete` 及任何 Release 写操作，也禁止其它 `gh` 写操作；`PASS` 只代表「可以发」，Release 页只能由主会话在记录 QA 回执后创建，越界即本次 QA 失效。`docs/release-qa.md` 的委派提示模板与 `scripts/release-flow.mjs qa` 打印的提示同步写明，避免照抄旧模板时漏掉边界；`dti-release` skill 内的 `release-flow.mjs` 副本一并同步。

**测试。** `test/release-qa.test.mjs` 新增守卫：技能与两处委派提示必须包含只读边界和禁止的 `gh release` 命令。

## [1.14.6] - 2026-12-22

配置页「数据源」面板适配暗色主题，使用记录表表头并入多语言词条。

**暗色主题适配。** 数据源控制台样式里硬编码的浅色背景与边框（`#fff`、`#f7f9fc`、`#f2f4f8`、`#eef2f8`、`#e9f5ee` 等）换成宿主语义 token（`--dsw-alias-bg-base`、`--dsw-alias-bg-module-platform`、`--dsw-alias-interactive-bg-hover`、`--dsw-alias-tooltip-bg` 等），在宿主 `body[data-ds-dark-theme]` 下自动翻转。覆盖工具栏、分段筛选器、行悬停/按压、状态与角色标签、抽屉与遮罩、入口页卡片、进度条、凭据与入口页输入框；亮色主题外观基本不变。

**表头与提示词条。** 「使用记录（source_health）」表的表头（时间 / 结果 / 条数 / 说明）原先硬编码中文，现改走 `sct()` 并补齐 zh / en 词条（Time / Result / Count / Note）；同一文件里硬编码的启停提示、全部检测汇总、手动恢复提示、角色授权提示、`aria-label`、`新的 {ref}`、列表分隔符一并并入 `SOURCE_COPY`，`sct` 支持 `{name}` 占位符替换。

**测试与截图。** 新增两条守卫：记录表表头必须走词条且 zh/en 齐备；数据源样式块不得含浅色硬编码字面量并必须使用宿主主题 token。dti-web 实机验证：亮色/暗色主题下数据源列表与抽屉显示正常，英文 locale 下表头为 Time / Result / Count / Note。

## [1.14.5] - 2026-12-22

自定义任务不填 workspace 时改用插件配置页的默认工作区。

**根因。** `workspaceFor` 在 `task.workspace` 为空时直接取宿主注册表里的第一个工作区，注册表为空时退到进程 cwd——报告因此落到仓库根下的 `reports/`，而不是用户设定的默认工作区。运行侧与任务预览侧各有一份解析逻辑，两边都有这个回退。

**改法。** 任务未声明 workspace 时，先按插件配置页的 `defaultWorkspace`（工作区 id）去解析；显式 workspace 仍然优先；配置为空或指向已删除的工作区时，退回原有链路（第一个已注册工作区，再退回页面根路径），不再把报告写进仓库。页面侧预览路径 `workspacePathOf` 同步遵循同一规则，预览与真实运行一致。

**文案。** 配置页「默认工作区」提示与字段描述由「任务模板创建任务时使用」改为「任务未指定工作区时使用」。

**测试。** 新增 `test/workspace-default.test.mjs` 5 条：空 workspace 走配置默认、显式 workspace 优先、配置为空回退旧链路、配置指向不存在的工作区回退、`runTaskInNewSession` 在配置默认工作区里建会话。反向验证：撤掉修复后其中 2 条立即失败。

## [1.14.4] - 2026-12-22

把几轮 Release QA 反复踩到的流程坑固化进 `dti-release-qa` 技能，不改产品行为。

**隔离工作区先备好再谈 UI 冒烟。** `qa-env prepare` 把 HOME 钉到隔离目录后，宿主默认工作区尚未注册，页面会停在「选择一个工作区开始」、新建会话输入框是 `inert`。这会被误判成插件缺陷。技能现要求先读 `qa-env.json` 的 `facts.workspace` / `facts.work`，通过页面接口建工作区再冒烟，并注明「添加工作区」走 `webkitdirectory`、Playwright 不支持这条路。

**页面接口参数速查表。** `task/action` 用 `id` 不是 `taskId`、运行详情用 `key`、取消用 `sessionId`、列表是 `/runs` 不是 `/runs/list`、`mode` 必须是 `/modes` 里的 preset id。写错会空转好几轮，现在一张表列清常见错法。另记一条：`task/action run` 超时回 `503 UPSTREAM` 时运行其实已在跑，重试会重复触发。

**收尾必须复查工作区。** 冒烟第 7 步要求 `git status --porcelain` 为空、HEAD 与版本未变；宿主若不指定 workspace，报告会落到启动进程的 cwd 下的 `reports/`，从仓库根起宿主就等于往仓库里写产物。

## [1.14.3] - 2026-12-22

补齐 1.14.2 取消语义的两处边角。

**`not_running` 独立错误码。** 该响应原复用 `cancel_failed`（契约里映射 422）却返回 409，错误码与状态码语义不自洽。现新增 `cancel_not_running` 映射 409，并补齐中英文客户端文案。

**`status: null` 不再误拒取消。** 判空从 `!== undefined` 改为 `!= null`：宿主若用 null 表示未知状态，原写法会把它当成「不可取消」直接返回 409，真实取消被误拒。

新增 `test/session-tree.test.mjs`（8 条）覆盖 `stopSessionTree` 的各种形态：running 取消成功、idle 不算取消、`status: null` 仍取消、无 status 字段仍取消、无 cancel 方法、找不到 Agent、cancel 抛错不报成功、取消后仍 drain 子树。

## [1.14.2] - 2026-12-22

取消运行不再假报成功，并修正文档里遗留的监控报告旧名。

**取消运行如实返回结果。** `POST /run/cancel` 原先只要拿到 session 就返回 `{ok:true}`，但宿主的 `agent.cancel` 对不在运行态的 Agent 是空操作：用户点了取消，页面答「已取消」，运行却继续跑完并记为 succeeded。现在先读 Agent 生命周期状态，只在 `running` 时下发取消并回报成功；Agent 存在但已无活回合时返回 `409 not_running`，页面给出「这次运行已经结束，没有可取消的回合」而不是「取消失败」。`stopSessionTree` 的返回值从 boolean 改为 `{found, canceled, status}`，区分「找不到 Agent」与「Agent 已空闲」——限额停止路径同样受益，不再把「无需停止」记成「无法停止」。status 读不到的旧宿主仍按可取消处理，不会因缺字段拒绝真实请求。

**文档旧名修正。** README、`reports.ts` 与 `report-monitor.ts` 文件头注释里残留的「DTi 画报 · 监控报告」改为实际输出的「DTi 监控报告」。

## [1.14.1] - 2026-12-22

修复 `dti_task_list` 对自定义任务必然失败的问题，并统一监控报告的页脚文案。

**修复 `dti_task_list` 对自定义任务必失败。** 任务表里只要有任意自定义任务，该工具就返回 `INVALID_TOOL_OUTPUT: value is not lossless JSON`，模型取不到任务列表。根因是 `resolveTask` 无条件写入 `sourceBuiltinId` 与 `limits`，自定义任务上二者取值为 `undefined`；宿主对工具输出做无损 JSON 校验，任何一个 undefined 值都会让整次调用失败。现改为缺省即不写该键（与 `output`、`context` 同款条件展开），`ResolvedTask` 的两个字段同步改为可选，并在读取侧维持「缺省=继承设置卡」的既有语义。补回归用例断言自定义任务与内置任务两种形态都能通过无损 JSON 校验。

**监控报告页脚文案统一。** 画报系列监控报告的页脚由「DTi 画报 · 监控报告」改为「DTi 监控报告」，「DTi 专利监测，下期见」「DTi 招投标监测，下期见」去掉句尾的「下期见」，与页脚末尾既有的「· 下期见」不再重复。

## [1.14.0] - 2026-12-22

数据源控制台把「招投标URL采集」从占位渠道做成可维护的取证来源：入口页清单可编辑、逐页真实抓取检测、可选浏览器渲染。

**人工取证来源 `tender-urls`。** 数据源从 12 个增至 13 个：`tender-cn` 等 12 个是插件可直连的检索源，`tender-urls` 是人工取证来源（access=manual）。它不是检索源，持有一份可编辑的入口页清单（预置 16 条，含中国政府采购网各分网、省市公共资源交易平台、央企采购平台），调用固定返回 `error.kind=manual_access`——属设计如此，不是故障；采集端按清单用 `web_search` / `web_fetch` 取证。新增 `SourceGroup`（新闻/招投标/专利，按用途而非 adapter 类型分组）与 `SourceAccess`（auto/manual）。招投标主力源 `tender-cn` 的描述补齐覆盖渠道与反爬说明。

**入口页清单编辑。** 源设置记录新增 `entryUrls`（上限 20 条）。详情抽屉里可增删入口页地址，删除与添加走同一个 `commitEntries` 立即落库，不再只改前端草稿、需另点保存；保存反馈移到抽屉内部的 `entryNotice`，不再渲染在被抽屉遮挡的列表区。预置地址带人工站点名，用户新增的地址回退到抓取标题、再回退到主机名。

**入口页真实抓取检测。** 检测不再只看 adapter 是否可调：对每个入口页真实抓取并判定 ok / empty / fail。200 但正文为空判失败而非通过——验证码墙和纯 JS 外壳都会返回 200。单页 30s 超时、网络类失败最多重试 4 次（0.8/1.6/3.2s 退避），重试策略按「重试能否改变结论」分档：网络中断、超时、429/503、5xx 可重试；证书错误、404、412/418/451（下表为 blocked）一次判定不重试——412 曾归入可重试的 bad_response，反爬墙因此白等两分钟。正文阈值 200 字，并额外过拦截标记检查（`Method Not Allowed`、`网站安全防护`、`规则ID`、验证码类字样），避免把 WAF 拦截页当内容。检测后台运行、逐页回传进度（`onEntryDone` 已从首页层透传到 `probeEntryList`）。结果按 URL 存入 `source_probe.entries`，记录状态、正文字数、HTTP 状态、耗时、错误码与尝试次数。

**可选浏览器渲染。** Vue / 政采云这类单页应用纯 HTTP 取不到正文，检测会用 Playwright 渲染后再判，并在结果里标注 `mode=render`。Playwright 不进 `dependencies`，运行时按 `DTI_PLAYWRIGHT_PATH`、全局安装位置与常见前缀依次发现；缺失时退回纯 HTTP 并在 detail 写明原因，不崩溃也不误报。探测结果（含失败）缓存，避免每次检测都扫盘。

**报告版面加宽（1.13.2–1.13.4，此前只有 tag 未开 Release）。** 报纸左右内边距 42px；画报侧栏配图 250px → 450px，章节标题 1100px、正文容器 1200px 并补 10px 内边距；重生成报告 HTML 时保留画报版式。

## [1.13.1] - 2026-12-21

修复真实失败运行的通知被 skipped_overlap 记录掩盖的问题。

**补跑调度点与通知选择。** 从未运行过的任务补跑时，调度器改用本次已到期的触发点作为 scheduledFor 与 occurrenceKey，不再写入下一次未来时间；skipped_overlap 记录的 startedAt 因此不晚于 finishedAt，也避免未来调度点被提前占位后当日不再触发。通知中心选取每任务最近记录时排除 skipped_overlap，与热力图、运行列表保持同一口径。

## [1.13.0] - 2026-12-21

运行限额按 session tree 强制生效，数据源 HTTP 取数加固，/health 暴露宿主能力状态，运行页错误详情改为按需加载。

**运行限额树级取消。** 步数（maxSteps）与工具调用数（maxToolCalls）现按主 Agent 与子 Agent 的 session tree 合计；超限时记录 RUN_STEP_LIMIT / RUN_TOOL_CALL_LIMIT，取消根 session 并 drain 所有后代，运行记为失败且不再被迟到子结果唤醒。会话树停止逻辑抽到 session-tree.ts，手动取消与超限复用同一条路径；超限的取消结果与错误进入运行记录。

**数据源 HTTP 取数加固。** http.ts 现在把每个请求钉在已做 SSRF 校验的 DNS 地址上连接，重定向到其他 origin 时清除自定义请求头；响应体按流式读取，字节数超出上限即取消流并拒绝，不再整包缓冲后才判断大小，超时信号在整个 body 读取阶段持续生效，畸形重定向按无效参数拒绝。

**宿主能力诊断与数据源优化。** 运行页 `/health` 返回必需与可选宿主能力状态（configuredProfileHint、ok、required、optional），区分插件数据为空与宿主服务缺失；/health 不暴露服务内容。Source Gateway 健康率计算只读取并统计相关 source 的观测记录，避免每次成功调用排序全部历史。运行列表响应不再内嵌错误详情，错误面板展开时按 `runId` 请求 `/run/detail` 加载（该接口的查询参数名是 `key`，值是 runId）。文档补充 [重构计划](docs/refactor-plan.md) 与 [DSH 宿主兼容性记录](docs/dsh-compatibility.md)。

## [1.12.0] - 2026-12-20

数据源配置页、source adapter 扩展与宿主 web 工具切换；修复 gateway 工具面与 source_state schema 造成的启动无数据。

**数据源配置页。** config-ui 的「数据源」页签对接 Source Store：列表/筛选、开关、角色授权、检测与恢复、详情抽屉与凭据输入；凭据随 SourceDef.credentials 动态列表，并接管原 dsh-free-search 的搜索 key（ANYSEARCH_API_KEY、TAVILY_API_KEY、EXA_API_KEY）。「通用」「环境检测」沿用，环境检测页去灰框。

**子角色 gateway 工具面修复。** `dti_source_*` 原由根预设的 `dti-automation` 注册，子角色预设不继承另一预设的作用域，三个取数角色的白名单里有工具名、请求头里却没有工具（实际采集退回直连）。新增 `@alpar/dsh-dti-intel/source-gateway` 预设入口，挂到 collector-cn、collector-en、verifier 三个取数预设，按同一 storageDomain 的 source store 注册 gateway 三工具；同时把只读白名单的 `readImage` 改为宿主真实工具名 `read_image`。

**重启后整页无数据的修复。** 源检测写入的 source_state 记录里 `halfOpenOwner: null`，而 domainSpec 的 schema 只接受 string。宿主下次启动时 storageDomain 对全部记录做 schema 校验（invalid-record），整份 dti_automation 域打不开，主页与配置页都读到空。现在 `halfOpenOwner` 允许 null（与 `halfOpenLeaseUntil` 对齐），并加回归测试断言状态机各步输出都能通过 domain schema。

**数据源检测覆盖修复。** 「全部检测」原来只覆盖 `probe` 非空的 5 个源（其中 websearch 没有 adapter，必报失败）；hackernews、wechat、bilibili 有 adapter 却没挂 probe，所以列表 13 个里只测出 5 个。现在给这三个源补 probe（实测成功），probe-all 的 summary 增加 `skipped`，UI 提示「已检测 N 个可检测源 · 另有 M 个未检测（无直连检测方式）」，按钮加 tooltip。reddit（查询 422）和没有 adapter 的源仍未接检测。

**sogou、toutiao、webfetch adapter 接入。** 可检测源 8 → 11：sogou 解析 `vrwrap` 搜索结果（验证码页报 blocked）；toutiao 从 `cr-params` 的 gid 拼文章 URL（跳过视频卡）；webfetch 抓给定 URL、返回标题与正文摘要，`allowedHosts` 增加 `*` 通配（DNS 与私网 IP 校验仍在），ProbeSpec 增加 `url` 供 webfetch 探针使用。

**移除 reddit、weibo 两个数据源。** 数据源从 13 个定为 11 个：reddit 查询被 422 限流，微博无直连引擎且未授权。`probe-all` 的 skipped 改为基于 `listSources()` 统计，storage 中遗留的两条 source_settings 不再影响计数；11 个源全部有 probe。

**综合检索改回宿主 web_search 工具直调。** 上一版的 `websearch` gateway source 撤回（数据源 11 → 10，全部保留 probe）：综合网页检索现在由子智能体直接调用宿主的 `web_search` 工具，不再经 `dti_source_state` / `dti_source_call`。三个取数角色预设重新挂 `@deepseek-ai/dsh-tool-web`（search:true、fetch:false，抓正文仍用 gateway 的 `webfetch` source），`web_search` 加回 ROLE_TOOL_ALLOW。WebFetch 的 POST/body 扩展、hostSearch 接线与 websearch adapter 一并移除。

**collector-cn 增加宿主 web_fetch；config-ui 的宿主工具只读区块撤掉。** collector-cn 的 dsh-tool-web 开 fetch:true，ROLE_TOOL_ALLOW 加 web_fetch（其它取数角色仍只有 web_search）。config-ui 数据源页不展示宿主工具：web_search / web_fetch 由预设与 ROLE_TOOL_ALLOW 决定，不能配置也没有 probe，不属于可管理的数据源；之前临时加的 hostTools 只读区块与字段已撤。

## [1.11.0] - 2026-12-20

数据源取数统一走 Source Gateway：新增 source 设置、状态与观测，上线 gateway 三工具与首批 source adapter，旧检索工具退出白名单。

**Source Gateway 三工具。** 新增 `dti_source_state`、`dti_source_call`、`dti_source_call_batch`：按角色返回可用 source、预算与 blocked 原因；每次调用经 source/action/授权/凭据/预算/源健康闸门，成功与失败都写 observation 并驱动 source 状态机（冷却、半开、恢复）。sourceSettings、sourceObservations、sourceState 等存 storageDomain。

**首批 source adapter。** 接入 Google News、Bing News、Hacker News、arXiv、GitHub、微信公众号、Reddit、Bilibili；统一 SSRF 校验、超时与响应大小限制、日期过滤和字段归一。旧 `web_search` / `web_fetch` / `advanced_search` / `multi_search` / `platform_search` / `domain_search` / `research` 移出角色白名单，collector preset 的 `tool-web` 与 `dti_script_run` 的 `collect_github` 同步下线。

**文档同步。** `dti-news-protocol` 增 §0 Source Gateway 入口规范并改写 §1–§9；README 配置卡改四页签，环境检测去掉 `dsh-free-search` 依赖。

## [1.10.0] - 2026-12-19

画报摘要与分块修正、配图格式放开，GitHub 采集接入宿主凭据库。

**画报摘要恢复故事开头。** `reportSummary` 的导语分支曾把文末 `> 插画：DSH 画报组 · 日期` 当成全篇结论，看板卡片只显示一行署名。现在导语扫描跳过插画署名与 `插画位` 占位，落到真正的故事开头；`syncReportIndex` 比较 summary/title，旧索引行下次扫描自动刷新。

**画报分块按故事时间自拟。** 故事模板升 v6，删掉写死的「今晚的故事／故事的转折／天亮以前」四节要求，改为按故事时间进程自拟小标题；最后一节固定为「故事寓意」。画报技能与画师人设同步。

**配图不再限 SVG。** 画报可选用 SVG、PNG、WebP、GIF、JPEG 并必须内嵌页面；`dti_artifact_write` 新增 `image` 类目，接受 `data:image/...;base64,...` data URL 并解码为真实二进制。`dti-report-pictorial`、painter 人设与主控指导语同步放开格式限制。

**GitHub 采集可配令牌。** 设置卡新增「凭据」tab，经宿主凭据服务只写不读地保存 `GITHUB_TOKEN`（页面只读状态与掩码）；新增 `/dti-page/credentials*` 路由。`dti_script_run` 调 `collect_github` 时从凭据库解析 token，通过 `--token-stdin` 的 stdin 一行传入（不走 argv、临时文件或环境变量）；脚本把 401、403 限流与权限不足区分成原因并回带 `authenticated` 状态。

**验证与文档。** 补画报摘要、索引刷新、时间分块渲染、多格式内联、image artifact 与凭据路由回归；补 `dti-web` 的 `/dti-page/*` 鉴权必须先以 `?token=` 换 `dsh-auth-*` Cookie 的经验文档。

## [1.9.1] - 2026-12-19

通知中心补齐取消与超时，QA 隔离环境工具化。

**取消与超时不再在通知中心静默。** 运行列表的 `RUN_STATE_BUCKETS.failed` 把 `canceled`、`timed_out`、`blocked_requires_user` 等计入失败，但 `buildNotices` 只对 `failed` 发通知，两处口径不一致。现在 `timed_out` 以 error 级通知并遵循任务 `onFailure` 开关，`canceled` 以 info 级通知并遵循 `onSuccess` 开关（取消不是错误，不涂红）；前端 `noticeText`/`noticeLabel` 与中英词条同步补齐，并新增 5 条回归测试。

**QA 隔离环境工具化。** 新增 `scripts/qa-env.mjs`（`prepare` / `probe` / `clean`）：一键准备隔离 DSH_HOME，固定隔离模型 `provider: magpie / model: auto/deepseek-v4.1-flash`，只读复制凭据 0600，`probe` 探活网关。启动必须同时设 `HOME` 与 `DSH_HOME`——只设 DSH_HOME 时插件默认的 `os.homedir()` 仍指向真实 `~/.dsh`，会导入真实旧任务表并让调度器补跑内置任务。`docs/release-qa.md`、`dti-release-qa` skill 与 `release-flow qa` 提示词同步写明该要求，并补充 UI 选择器、飞书开关与失败注入经验；QA 报告需附「运行过程备注」。

## [1.9.0] - 2026-12-19

子智能体落盘收归宿主工具层，7 个子角色移除 bash，工具面与运行记录补强。

**工具链从「复制到工作区」改为「包内直跑」。** 四个规范脚本（`verify_candidates.py`、`build_analysis.py`、`lint_report.py`、`scan_ai_flavor.py`）与 `collect_github.py` 不再由角色 `cmp -s || cp -f` 复制进工作区 `tools/`，改为先定位安装包再直接调用 `$PKG/pipeline/<脚本>.py`；`dti-toolchain`、`dti-news-protocol`、`dti-deslop`、`dti-report-templates` 四个技能、`agent.patch.yml` 的采集/核验/分析/写作 persona 与相关文档同步改写。等待子 Agent 改用 DTi 自持的四态工具 `wait_for_agents`（all_settled/message/user_input/timeout + running 存活列表），只对主 Agent 开放，子 Agent 调用被拒；提示词与 `dti-orchestration` 按四态语义改写。

**主预设也做工具面收敛。** 新增 `ROOT_TOOL_ALLOW` 与 `restrictRootAgentTools`：主会话创建或切换预设时按白名单裁剪继承的全局工具，`agent/created` 与 `agent-preset/selected` 双入口生效，缺 `restrict`/`view` 面时 fail-open；`role-tool-surface` 的探针同时记录主预设与角色。

**运行记录带脚本指纹。** 新增 `src/automation/runs/script-fingerprint.ts`：每个运行把包内四个规范脚本的 sha256 与集合摘要写进运行记录 `runtime.scripts`，并探测 `python3 --version` 记入 `runtime.python`；改脚本一个字节指纹即变，旧产物不会被当作同口径复用。指纹模块同时声明 `MIN_PYTHON_VERSION = '3.8'`，低于最低版本时在 `runtime.pythonTooOld` 标记（不中断运行，由脚本自己报错）。

**随包技能补来源清单。** `preset/dsh-dti-intel/skills/provenance.json` 登记 11 个随包技能的来源、归属与许可，测试守卫它与技能目录一一对应；将来引入外部 vendored 技能时按同一清单登记 upstream/commit/reviewBy。

**子智能体落盘收归宿主工具层（方案 C）。** 7 个子角色预设移除 `tool-bash`，`tool-fs` 只留只读（`read`/`readImage`，write/edit/applyPatch 全关），新增 `dti-run-tools` 入口挂载三个宿主工具：`dti_artifact_write`（按 kind 白名单写 `runs/<runId>/` 并返回 `{path,sha256,bytes}` 引用，拒绝越界路径与 `reports/`）、`dti_script_run`（在调用者工作区用 `execFile` 跑白名单规范脚本，参数只接受每个脚本的允许 flag，不接受 shell 命令）、`dti_report_publish`（仅主 Agent 落盘 `reports/<stem>.md`）。`ROLE_TOOL_ALLOW` 的子角色从 `bash/read/write/edit` 改为 `read/readImage + 三个宿主工具`；`role-guard` 的 `SUBAGENT_WRITE_DENIED_TOOLS` 扩到 `write/edit/apply_patch`，新增 `SUBAGENT_SHELL_DENIED_TOOLS`（bash/pwsh/run_code）调用期拒绝。技能与 persona 的脚本调用改为 `dti_script_run`，报告草案写 `runs/<run_id>/_work/` 由主 Agent 用 `dti_report_publish` 落盘。

## [1.8.2] - 2026-12-18

飞书投递改为原地更新、模板调度调整与文档补齐。

**飞书卡片不再重复投递。** `dsh_feishu_send.mjs` 新增 `--update <msgId…>` 与 `--delete <msgId…>`：报告在投递后又有改动时，用 `--update` 把重新组装的卡片 PATCH 到原消息，保留原位置、表情回应与回复串，群里只看到内容变化；发错了用 `--delete` 撤回。此前「保证卡片与文件一致」的做法是再发一条，会在群里留下两张同一报告的卡片（2026-12-17 政策情报日报真实发生过）。SKILL.md 补上「投递放在报告定稿之后」与两个新参数的说明，运行提示词同步加一条投递顺序约束。

**模板调度。** 11 个任务模板调整了默认触发时间与频率（如科技周报 17:15→01:00、AI 新闻由每周改为每日 20:00），`version` 递增以让已建任务识别新模板；部分模板重写了 `instruction`。`lib/automation/templates/` 构建产物同步。

**画报排字。** 正文 24px→25px、注音 `.44em`→`.46em`，长段落更易读。

**README 模板清单补上 `dti-story-daily.md`。** 该模板自 v1.4.15 加入后一直没进 README 的自动任务模板列表（15 个模板只列了 14 个），按领域分组补在「报纸」之后，注明其分类为「画报」、由画师配插画后渲染为画报版式。现在 README 与 `templates/` 目录逐一对得上，没有遗漏项、也没有引用不存在的文件。

## [1.8.1] - 2026-12-18

报纸版式的栏数与旁注渲染修复。

**版面改为三栏。** `.paper-columns` 由 `columns:4 240px` 改为 `columns:3 300px`，栏宽更宽、每栏可容纳更多正文；骨架屏按新栏宽重算容器查询断点（952 / 626px 分别为 3 / 2 栏），占位由固定四列改为三列，加载时不再与真实报告错位。文档版式表同步。

**栏目级旁注终于走引用路径。** 没有编号条目的栏目（如「信息缺口与明日关注」）里，`>` 行原先被塞进 `section.body` 并保留字面量 `>`，渲染时被转义成 `&gt;` 打印在页面上；同时 `.cite` 的权重低于 `.story p`，导致同一页里条目中的旁注与栏目末尾的旁注字号、缩进都不一致。现在解析阶段用标记把「这是引用」带到渲染阶段，旁注统一输出 `<p class="cite">`；样式改为 `.story p.cite,.paper-col p.cite` 共用一条规则，靠选择器权重而非书写顺序压过 `.story p` 与 `.section-note`，两处旁注在计算样式上完全一致。补了回归测试，锁死「不得出现 `&gt; 旁注`」。

## [1.8.0] - 2026-12-17

运行时可维护性、兼容退场与画报体积上限。

**运行器与启动入口按职责收薄。** `session-runner.ts` 的事件订阅、会话血缘、角色累计、指标转换与终态写失败告警外提到 `runs/run-observability.ts`，`finalizeRun` 的四步顺序不变；启动时的遗留运行结算与会话指针修复外提到 `runs/startup-repair.ts`，通过注入的运行表和会话根目录覆盖有 turn/end 证据、无证据、死指针与 skipped_overlap。两个模块都有行为/结构守卫。

**兼容退场完成。** 只读审计真实 `dti_automation`（16 条任务）、旧 `ddi_automation`（13 条）及备份域（13 条）均无非空 `carrierId`，各 profile 无显式 `useOwnScheduler:false`，生产 carrier 映射恒空。据此删除 `carrierId` 的任务解析/复制/调度视图读写、dual-write 比较分支与 `useOwnScheduler` 开关，调度器统一为 own 模式；`docs/deprecations.md` 记录了审计与移除依据。

**preset 与画报。** 8 个 preset 的公共必需段与 7 个委派角色的 guard/记录器/隔离技能段有一致性守卫。画报修复未匹配段落的图片在 `order` 与 `leftover` 中重复输出的问题；实测 0/1/2/3/5 张 2MB 图的 HTML 为 0.23/2.89/5.56/8.23/13.56MiB，因此设置所有内联 data URI 合计 6MiB 预算，超出保留原引用，最终 HTML 保持在预算加页面 chrome 的上限内。

## [1.7.0] - 2026-12-17

正确性修复、契约清理与运行护栏的第一批集中落地。

**任务表与调度不再漏掉事实。** 任务表改为每次从宿主表实时读取，去掉每实例缓存与 `loaded` 竞态；调度派发只在 Session 创建前的 prepare 失败时释放 claim，同一 occurrence 最多重试三次，耗尽后保留 claim、计数并写最小失败运行记录。终态记录写入失败改为可观测计数与告警，但仍推进调度水位且只推进一次；分类覆盖只认标题或条目的行首结构，不再被正文提及绕过。

**契约、渲染与模板收敛到单源。** 删除旧单栏渲染器与空转发，只保留报纸/画报两种生产版式并补危险链接 scheme 回归；报告契约删除 `lead.lineRe`，Python 由 `lead.prefixes` 动态生成并用无 JSON 临时工作区验证 fallback。两处 frontmatter 解析合并到 `tasks/frontmatter.ts`，保留 roles 块与引号/数组能力；`TASK_PREFIX`、产物分类、角色技能键与共享守卫完成去重，角色清单补上画家并同步文档。

**配置、发布与飞书测试推送。** JSON Schema 默认值、`cordis.patch.yml` 已写值、发布脚本双副本 SHA-256 与 QA 边界表都有窄守卫；发布脚本不再依赖整篇文档快照。飞书测试推送优先按模板 `output` 派生的稳定 family 找本任务报告，旧 `REPORT_MARKERS` 仅作旧任务 fallback，三个原先缺 marker 的模板不再退回全局最新。

**护栏与退场。** CI 覆盖三个已跟踪客户端 bundle；hook 安装遇到不同内容先备份并保留原文件，`--force` 也先备份；报告内联图片用 `path.relative` 拒绝前缀兄弟目录；`backfill:runs` 与旧 `runs.jsonl` 回填文档移除，旧脚本路径只保留明确非零退出的退役提示。

## [1.6.3] - 2026-12-17

任务列表行去掉固定最小高度，行高改由内容与内边距决定。

**任务行不再被 57px 撑住。** `.dti-task-row` 原写死 `min-height: 57px`，标题单行、无描述的任务也会占满这一高度，列表看上去疏密不齐。现改为 `min-height: 0`，行高由内容与 `padding: 11px 16px` 决定。

**QA 闸门只管 GitHub Release。** 此前把 QA 挂在 `merge` 前，导致打 tag、合并 PR 都要跑一轮完整质检。现改为：只有开 GitHub Release 页前才启动 `dti-release-qa` 子 agent；合并 PR 与打 tag 只等 CI，`merge` 不再校验 QA 回执。

## [1.6.2] - 2026-12-17

强制 QA 闸门落地，并把发布流程的术语与确认规则写清。

**GitHub Release 前强制 QA 闸门。** 新增 `dti-release-qa` 质检 skill：主会话在**开 Release 页前**用 `subagent` 启动独立子 agent，按该 skill 跑完一轮测试与质检并返回六段报告。`scripts/release-flow.mjs` 新增 `qa` / `qa-record`；`BLOCK` 与未获用户接受的 `CONDITIONAL PASS` 被拒绝。合并 PR、打 tag、升小版本都不需要 QA，CI 通过即可。同步补齐 `docs/release-qa.md`、CONTRIBUTING 第 11 节与 AGENTS.md 的发布约定。

**发布术语与确认。** 明确「推送、打 tag」只打 Git tag，「发布、发版本」才是 tag + GitHub Release；发 Release 前先判断再向用户确认。报告版式文档同步为 newspaper / pictorial 两套生产版式。

**报纸标题喂进 HTML 未转义。** `renderNewspaperHtml` 把 markdown 的首个标题与期号行直接拼进 `<title>`/`<h1>`，标题来自汇总的网页内容，含 `<img onerror>` 时会在报告页执行脚本。现统一走 `escapeHtml`，并补标题含 HTML 的回归测试。

**停用插件后调度器仍在跑。** 插件页关掉 DTi 后页面已 404，但调度器仍每 60 秒 tick 并续写 owner 租约，到期任务可能继续触发。根因是自动化插件挂在 agent preset 作用域，`ctx.effect` 的清理只在 fiber 卸载时执行，而停用开关只拆 bundle。现新增 `bundle-probe`：每次 tick 读 profile 的 `package.json` 判断本包是否仍启用，停用即 `stop()` 并释放租约；桌面宿主经 argv 传 profile 路径、不设 `DSH_PROFILE`，故同时从 `DSH_PROFILE_DIR`、`--profile` 与 argv 目录推导。

**报告契约 fallback 缺字段无声明。** `pipeline/lint_report.py` 的 `_FALLBACK` 只内嵌 12 个键，比 `config/report-contract.json` 少 8 个且无显式说明，谁新增契约字段都可能静默漂移。现加 `_FALLBACK_ABSENT` 白名单逐条写明为何不内嵌，并新增对拍测试：未声明的缺键、过期白名单、共有键值漂移都会失败。

## [1.6.1] - 2026-12-17

修掉运行页热力图「今天明明跑了、日历却是空的」的统计缺陷，并让未来日期不再看着像空白。

**热力图按本地日分桶。** 运行记录以 `toISOString()` 存 UTC，热力图却直接截取 `startedAt` 前十位当日期：北京时间凌晨到早间的运行因此落到 UTC 前一天，日历上「今天」长期为零。全量 283 条记录里有 98 条踩到这个错位。抽出 `localDateKey`，解析后取本地日；概览「今日运行」同病同修。

**热力图只认真正的运行失败。** 日历上的红点只代表运行失败：已取消（canceled）、超时（timed_out）与调度跳过都不标红，避免把主动停止的一天当成错误。运行列表的筛选 chips 仍按宽口径归桶，两者职责不同，互不冒充。

**出错信息数量不再是热力图维度。** `errors` 被聚合进单元格却从未展示，现从类型、聚合、汇总与接口一并移除。

**排除调度记账行。** `skipped_overlap`（上一轮仍占着任务）从未真正运行，却被计入热力图与概览；现与运行列表同一规则排除。

**未来日期方块加深并分档。** 未到的日期原先透明只剩淡边框，远看如空白；现给 4% 浅底，并刻意比「已过但无运行」的 10% 更浅，三档灰阶（未来 245 / 已过空格 231 / 有运行绿色）肉眼可分。

## [1.6.0] - 2026-12-16

画报（绘本）版式与画师协作流程落地，并修掉调度任务无视推送开关的缺陷。

**画报分类与画师角色。** 新增 pictorial 任务分类与 `dti-painter` 画师子代理：写手只写 md 正文并留 `> 插画位：…` 占位，画师只产插画 SVG 与排版说明，主会话合成落盘；画师波次仅对 pictorial 任务触发。内置模板新增「每日儿童睡前故事」（v3，含插画内嵌与方位标记规则）。

**绘本注音渲染器。** 画报报告渲染为绘本页：暖纸噪点底、楷体大字、逐字 ruby 注音（pinyin-pro，含一/不变调、助词轻声、儿化合并规则）、对话橙色、章节圆图标、寓意卡、深蓝落款卡与随包分发的大肥鱼矢量资产；工具条带拼音开关（localStorage 记忆）与月亮阅读进度。插画落点由画面说明与段落的相关性决定：插进段落前 20% 处、文字环绕，寓意插画固定在正文最前，无匹配时回提末段之前；支持 `|左`、`|通栏` 方位标记；正文中的 `**` 星号残留自动剥除；body 边距无条件清零；阅读页与落盘文件共用同一渲染器。

**修复调度任务无视推送开关的缺陷。** 调度视图组装任务字段时漏了 `notifications`，运行器拿不到该字段就按「开」兜底——任务配置里关掉「推送到飞书」的定时任务照样推送，而手动运行路径不受影响。字段组装抽成 `schedulerTaskView` 纯函数补齐字段，并加回归测试锁住。

## [1.5.0] - 2026-12-16

一次结构性重构，几乎全部是「让事实只有一份」与「让守卫真的能判负」，对外行为保持不变。

**任务行功能菜单改用宿主 `Menu`。** 原先的菜单是手写 div 列表，只有点击自身按钮或选中菜单项才关闭，点页面其他地方会留在原地。改用宿主原语后，外部点击、`Escape`、焦点归还由宿主负责；菜单状态提升到任务表，同时只展开一个。

**报告格式契约收敛为单一 JSON。** 此前 TS 侧 `report-contract.ts` 与 Python 侧 `lint_report.py` 各写一份规则且已漂移：TS 列五个研究小节标签，Python 只要求四个；15/25 条数上下界只有 TS 有。现在两侧都读 `config/report-contract.json`，Python 侧因 `dti-toolchain` 会把脚本复制进工作区而保留内嵌兜底。新增 `--bounds` 开关，条数策略默认不强制，由 `run_pipeline` 显式开启。

**发版流程脚本化。** 新增 `scripts/release-flow.mjs`，把五个易错点写进逻辑：推分支不触发 CI（必须先开 PR）、等待用阻塞而非 sleep 轮询、合并前查 mergeable、合并后复验 main、`npm test` 已含 build 不重复跑。配套 `pre-push` hook 在推送时跑 `build + test`。发布流程本身写进随仓库分发的 `dti-release` skill。

**目录守卫收紧。** 顶层目录白名单、模块职责分域、文件长度红线都有测试守着；`docs/layout.manifest.json` 成为目录、打包与文档三方的唯一来源。

## [1.4.13] - 2026-12-15

深入优化一轮：公共守卫提取、死代码与孤儿样式清理、词条全覆盖。本条目也收录了 1.4.14 与 1.4.15 两个未发 Release 版本的改动。

**按职责域重构（1.4.14）。** 借鉴 CapGen 的按能力分域布局，把 `src/automation/lib/` 的 36 个模块拆进 `scheduling/`、`runs/`、`tasks/`、`reports/`、`roles/`、`storage/`，`errors.ts` 与 `i18n.ts` 上移到顶层。内置模板从 `automation/templates` 提到根 `templates/`，Python 规范脚本 `tools/` 更名 `pipeline/` 并收编 `schemas/`。新增 `docs/layout.md` 写明模块归属、依赖方向与新增目录门槛。

**修掉运行记录只记到部分角色的缺陷（1.4.15）。** 空闲看门狗原先只在两个粗粒度检查点重新计时，而主会话等子代理时阻塞在 `wait_agent()`、期间不产生事件，于是「主会话在等、子代理在干活」被读成「无进展」，5 分钟即按 `idle_timeout` 封存。后果是一轮已产出报告的运行被标成 `NO_ARTIFACT`，且只留下部分角色。两处修改：`session/event` 监听器对运行会话树里任意事件都调用 `watchdog.armIdle()`；新增 `runs/run-role-backfill.ts` 在定稿前按会话索引补记漏掉的角色。空闲看门狗另加按阈值三分之一周期的轮询，不再单靠事件推送。另取消 600 行文件长度限制（保留 900 行红线）。超过「最长运行时间」不再直接判失败，改为向主会话发 `mode: 'steer'` 催办。

**公共守卫提取（1.4.13）。** `isRecord` / `isObjectLike` / `messageOf` 此前在 16 个模块各写一份，现统一到 `src/shared/guards.ts`。两种谓词语义有别——`isRecord` 排除数组、`isObjectLike` 不排除——按各调用点原语义映射。

**死代码与孤儿样式清理。** 删掉客户端旧 day 选择器死链与 5 个未引用函数、6 个失效词条；24 个仅存在于 CSS、JS 里已无引用的类连同规则删除，样式规则 604 → 569 条。

**词条补全。** 服务端 25 个错误码此前只有 18 个有客户端文案，补齐 9 个；中英文键集、占位符、数组长度全部一致，新增 `client-i18n.test.mjs` 锁定。

## [1.3.2] - 2026-12-13

热力图排名分档、角色耗时面板与 Cordis 4 兼容。本条目还收录了 1.3.0、1.3.1 与 1.4.0 至 1.4.12 的改动。

**界面与交互（1.3.0、1.3.1）。** 新增通知中心时间线，按失败、超 48 小时未运行、从未运行等推导；右栏开关移位。骨架屏占位改为可见，按钮与导航对齐宿主反色。

**环境检测与插件设置入口（1.4.0）。** 配置卡新增环境检测页签与插件设置入口，17 个字段补说明文案。

**子代理与采集（1.4.2、1.4.6）。** 子代理 effort 随会话模型继承，环境检测结果归位。报纸期号改为按期次计算，版式要求移出模板。

**触发条与新建弹框（1.4.4、1.4.5）。** 新建任务弹框改用配置页排版，时间选择移到时区之后。触发器选择值去掉 150px 宽度上限，长标签自动撑开；第二行改为时间在前、时区靠右。

**写接口形状统一（1.4.12）。** 此前 `{result}`、`{task}` 与 `{id, carrierId, ...}` 三种外壳并存，客户端每调一个写接口都要单独记形状。现统一为 `{ok: true, task}`，`tasks.ts` 的 12 处与 `runs.ts` 一并收口；服务端不再返回整句。

**删掉无调用方的模块（1.4.3、1.4.11）。** 清掉重构遗留的死代码与误提交日志；`dedup` 库、`runs.append` 写文件链路、`workspace-root` 等无调用方的模块连同测试一并删除。

## [1.2.0] - 2026-12-12

报纸版式、采集核验与看板运行健康重构。

**报纸版式。** 报告渲染改为报纸版式，期号按期次计算；新增 `newspaper-render.test.mjs` 锁定版式结构。

**采集核验。** 采集结果增加核验环节，`pipeline/schemas/` 的四个数据契约在流水线里逐个校验，新增 `toolchain.test.mjs` 覆盖规范脚本的行为。

**看板运行健康。** 看板新增运行健康视图，`buildRunHealth` 按七态计数；运行页错误详情收成一行，页面布局改为整宽滚动。

**去重三档判定与技能拆分。** 去重改为三档判定；角色技能与飞书投递从主预设中拆成独立 skill，新增 `role-skills.test.mjs` 与 `role-tool-surface.test.mjs` 守卫角色可见的 skill 与工具面。

## [1.1.0] - 2026-12-11

骨架屏占位可见化，按钮与导航对齐宿主反色。

**去重与技能。** 去重改为三档判定；`dti-deslop` 与 `scan_ai_flavor.py` 上线，AI 味评分不再对 emoji 扣分。

**技能拆分。** 角色技能与飞书投递拆为独立 skill（`dti-feishu-delivery` 等），主预设只保留编排协议与模板指引。

**运行页。** 运行页错误详情收成一行，布局改整宽滚动。

**预设与称谓。** 清掉 `leaf` / 叶子 / DDI 残留，层级说明统一为「子节点」；角色称谓统一为「子 Agent」。

## [1.0.7] - 2026-12-11

去重三档判定、角色技能拆分、错误详情单行。本条目汇总 1.0.0 至 1.0.7 整条线。

**数据层迁入 storageDomain（1.0.0）。** 任务表、运行记录、调度状态、报告索引迁入宿主持久层，删掉流水线根，domain 读取改用 `table(name)`。运行中的任务行补上取消运行与详情，会话 id 从运行记录补齐。

**运行路径收敛为单一实现（1.0.3）。** 两套运行器并存导致记录分叉：`session-runner` 写 storageDomain，旧的 `runner.ts` 写 `runs.jsonl`；手动触发走后者而页面读前者，手动运行的任务因此在列表里看不见。处理方式是删掉 `runner.ts` 375 行与两个走不到的 fallback 分支，改为明确报错；`server/runs.ts` 三个读取函数只接受 domain 表，删掉 JSONL 解析与 mtime 缓存。

**命名空间回退（1.0.5）。** 命名空间从 ddi 回退为 dti，配套工作区迁移与标题周期修复。

**预设更名（1.0.6）。** 主预设改名「情报专家」，与插件名区分；层级用词与 DDI 残留收口。

**其他修复。** 添加模板时保留日程修改（1.0.1）；星期按工作日/周末折叠；推送开关不再误判未改过的任务为关闭（1.0.2）；清理死代码并补工作区文件盘点（1.0.4）。

## [0.37.2] - 2026-12-09

0.x 阶段的收官版本，本条目汇总 0.1.0 至 0.37.3 的全部迭代。

**插件骨架与三任务模板（0.1.0）。** 交付插件骨架、7 个 Agent 预设的角色树、日报/周报/月度深挖三个任务模板、详情页配置与密钥落 DSH credentials，以及候选到报告的四段流水线数据契约。

**错误码与配置约束（0.2.0、0.2.1）。** 新增 `INVALID_INPUT` / `NOT_CONFIGURED` / `UPSTREAM` 三类错误码与 `guardUpstream`；17 个配置字段补范围约束。`files` 补上 `scripts/` 与 `CHANGELOG.md`，排除 `__pycache__`，新增 `check-pack.mjs`。

**i18n 与页面骨架（0.3.0、0.4.0、0.5.0）。** locale 的 zh/en 覆盖 7 个分区 80+ 条；侧栏入口与主面板上线，plugin-page 拆 host 与 browser 两半；新增 `plugin-page/data.js` 纯函数层与五个端点，授权器 fail-closed 返回 401。修掉 `pipelineRoot` 读到 `.volatile()` 包装对象、路径变成 `[object Object]/reports` 的问题。

**宿主集成探查（0.6.0 至 0.8.0）。** 配置页改用宿主 `Switch`，导航改 SegmentedControl。locale 的 meta 块与 `./locale/*.json` 通配导出补上，插件列表中文别名才真正生效。尝试用 order 让六个内部角色从预设选择器消失，实测无效——定论是宿主预设 Config 只有 id、name、description、order、plugins 五个字段，没有 hidden。

**内部角色隐藏（0.9.0）。** 真正的隐藏由包装 roster 的 `remoteExportList` 实现：过滤时保留预设声明，卸载时用 `ctx.effect` 还原原方法。

**页面导航与端点（0.10.0 至 0.12.0）。** 导航扩到看板、任务、运行、模板四个视图，详情拆三个页签，新增 `/summary`、`/runs`、`/templates`。修掉 `apply()` 提前取 schedule 服务导致任务视图永久不可用。模板列表移到任务页下方，卡片改两列网格。任务行开关、模板添加、运行热力图三处空壳接上真实端点。

**任务子系统（0.11.0 至 0.16.0）。** 四个写端点接到宿主 schedule 服务，详情配置页签改为可编辑。任务子系统按 CapGen 三层重构，新增 task-model、task-store、task-service、run-status。提示词改分层契约：元数据、任务描述、分类要求、任务指令、执行要求。统一运行状态口径，`normalizeRunStatus` 把 success/passed 归一为 succeeded。新增 `role-guard.js` 限制子角色可用的工具。

**运行状态与看板（0.17.0 至 0.20.0）。** 补 `/run/detail`、`runStatePill` 七态、三筛选器与 `/run/cancel`；修掉 `filterRuns` 把 `days=0` 当 1 误滤旧运行。建立 `RUBRIC.md` 标尺，`/summary` 一次返回四块。新增 `score-rubric.mjs` 从明细行算分并回写总览。

**模板扩到 12 套（0.31.0 至 0.36.2）。** 新增政策、科技、医疗健康三个领域各一套日/周/月模板，内置模板从 3 增至 12，frontmatter 加 `domain`。模板合并成 dormant 任务记录，模板卡直接开 TaskDetail。自定义模板「每日 AI 新闻推送」改为随插件发布的 `dti-ai-news`。

**运行状态七态与就绪门（0.30.0 至 0.33.0）。** 看板失败标签弹窗与运行记录报错可读性改进。插件名统一为「DTi 新闻情报站」。分页统一为游标，收进 `server/paging.ts` 与 `Pager`；调度器加 `isReady` 就绪门；报告列表与运行历史按 `mtime`、`size` 缓存。

**存储迁入 storageDomain（0.37.0 至 0.37.3）。** 任务表、运行记录、调度状态从流水线根迁入宿主 storageDomain，旧的 `tasks.json` 只作一次性升级来源。宿主 storageDomain 只暴露 `table(name)`，插件按 `tables.runs` 取值恒空、40 条运行记录显示 0，改从 domain 读后修复。运行中的任务改成一行一任务，右侧带取消运行与详情；取消按钮此前点不动，原因是会话 id 为空。
