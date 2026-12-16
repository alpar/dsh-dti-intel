# Changelog

本文件记录 DTi 新闻情报站（DTi Intelligence）插件的可见变更。版本号遵循语义化版本。

## [1.5.0] - 2026-12-16

一次结构性重构，几乎全部是「让事实只有一份」与「让守卫真的能判负」，对外行为保持不变。

**任务行功能菜单改用宿主 `Menu`。** 原先的菜单是手写的 div 列表，只有点击自身按钮或选中菜单项才会关闭——点页面任何其他地方都会让它留在原地。现在改用宿主 `Menu` 原语（`trigger.js` 一直这么用），外部点击、`Escape`、焦点归还、portal 全部由宿主负责。菜单状态提升到任务表，因此同时只会展开一个。同时删掉了手写的字形表与 5 个失效 CSS 类名。这是本轮唯一直接改动用户可见交互的一项。

**报告格式契约收敛为单一 JSON。** 此前 TS 侧的 `report-contract.ts` 与 Python 侧的 `lint_report.py` 各写一份格式规则，并且已经漂移：TS 列了五个研究小节标签，Python 只要求四个；15/25 的条数上下界只有 TS 有。现在两侧都读 `config/report-contract.json`。Python 侧保留内嵌兜底，因为 `dti-toolchain` 会把脚本复制进工作区，那里读不到包根；一个静默丢了规则的 linter 会让每份报告都通过。新增 `--bounds` 开关：条数策略默认不强制（手写报告与小夹具仍算格式正确），由 `run_pipeline` 显式开启，因此生产路径不会放行过薄的报告。

**新增四类守卫，均已做变异验证**（撤掉修复即失败，不是永远绿的摆设）：三份 schema 与真实输出对齐并接入 `pipeline/validate_packets.py`（纯标准库，超集关键字以退出码 2 响亮失败而非静默忽略）；`lib/` 与 `src/` 的一致性不再比对 mtime（`git checkout` 会压平它，旧断言靠运气通过），改为比对导出名；`storage-contract.test.mjs` 把同一组断言跑在三个存储后端上，其中「宿主域用 `table()` 形态」一条在注入历史 bug 后立即失败；`RUBRIC.md` 只允许总览表出现得分。

**修掉三个真实缺陷。** ① `json-domain.ts` 的 `env.DTI_STORAGE_DIR || env.DTI_STORAGE_DIR` 把同一变量写了两遍，注释声称可读的旧名 `DDI_STORAGE_DIR` 从来没生效过——只导出旧名的启动器会静默写进真实 `.dsh/storages`。② `pipeline/p5_switch_drill.py` 的 lint 步骤指向已改名的 `tools/`，因此从未真正运行，每次演练都被判失败；manifest 现在记录 `lint.ran`，让「没跑」和「跑了但不过」不再长得一样。③ `prepareRun` 在解析 `runRoot` 之前就写入单飞占用，而 `runRoot` 缺失时的抛出绕过了 `finally`，任务会被永久标记为运行中、之后每次触发都报「task is already running」；已在函数内释放并加守卫。

**目录与打包事实收敛。** `docs/layout.manifest.json` 成为顶层目录、构建复制项、打包必需/禁止项的唯一来源；`scripts/check-layout.mjs` 把它与 `package.json` 的 `files`、`docs/layout.md` 和实际文件系统双向核对，缺失与多余都报错。

**存储迁移有了注册表与水位。** 三个历史迁移原先是内联调用，各自靠 `existsSync` 自证幂等，因此**无法回答「这台机器跑过哪些」**——已完成的迁移永远不能删，因为从未升级过的机器还会需要它；每次启动也都要完整解析一遍 domain 文档。新增 `storage/migration-registry.ts`：迁移带稳定 id 与版本，执行后记入水位，已记录的跳过，失败的**不推进水位**并在下次启动重试，且永不抛穿启动。

水位存在**独立文件** `migrations.json`，而不是设计稿说的 domain 文档顶层键。后者不成立：`openJsonDomain` 只从 `unit`/`global`/`tables` 重建文档，第一次表写入就会把未知顶层键丢掉。这是实测结论（写入 `migrations` 后调用 `put()`，磁盘上只剩 `['unit','global','tables']`），并且已写成守卫——若将来有人「简化」回单文件，那条测试会立刻失败。实测边界：把一份 `ddi_automation.json` 放进临时 storages 目录，三个迁移按序执行、`dti_builtin_` 前缀正确去除、水位落盘，第二次启动 `ran` 为空、三个全部跳过。

**修掉一个测试自身造成的污染。** `storage-contract.test.mjs` 用完临时目录后把 `process.env.DTI_STORAGE_DIR` 还原成原值；原值未定义时，赋值会写入**字符串 `"undefined"`** 而非清空变量，于是 `storagesDir()` 把它当成真实路径，后续迁移在仓库里拼出一个 `undefined/` 目录，直接打破了目录清单守卫。改为「原来没有就 delete」。这类问题是幂等的：只要那条守卫存在，它每次都会被抓住。

**拆开两个超长函数。** `runTaskInNewSession` 481→16 行、`scheduler.tick()` 253→37 行，导出名与字符串字面量集合与改前逐项一致；`state.ticking` 的抢占仍紧邻重入检查。`insights` 侧的 runs 表读取加了内容指纹 memo——按长度做 key 是错的，因为同一 key 会被「运行中→终态」覆盖写两次，实测第二次读取快约 7 倍且覆盖写能被正确感知。

**测试与 CI。** 新增 `.github/workflows/ci.yml`（Node 20/22，build + 五道门 + 未提交产物检查）。`check:pack` 的 `__pycache__` 偶发失败已根治：npm 不把根 `.npmignore` 应用到 `files` 里按名列出的子目录，需要在 `pipeline/` 内放一份。四个原本读 `shadow/`（被 gitignore）与仓外文件的测试改为读入库的 `test/fixtures/`，否则任何全新克隆都会 ENOENT。

全量 788 条测试通过，compat 8/8，layout 与 pack 检查通过，rubric 100%。

## [1.4.15] - 2026-12-16

修掉运行记录只记到部分角色的缺陷。一个运行里有几个 agent，取决于主会话在回合内派了几个子代理；但空闲看门狗只在两个粗粒度检查点重新计时（`prompt` 之后、`waitForTreeWork` 返回之后），而主会话等子代理时恰恰是阻塞在 `wait_agent()` 里、这段时间一条事件都不产生。于是「主会话在等、子代理在干活」被读成「无进展」，5 分钟一到就把整轮运行按 `idle_timeout` 封存。

后果比少记几条更严重：`session-8f71eaad` 那轮在 16:45:12 封存，而主会话 17:00:21 才结束，报告文件 16:59 才落盘。运行记录因此既缺了 verifier/analyst/daily-writer 三个角色（只留下 main 与两个 collector），又把已经产出报告的一轮标成 `NO_ARTIFACT`。

两处修改。其一，`session/event` 监听器对运行会话树里的**任意**事件都调用 `watchdog.armIdle()`——子代理的每一步本身就是进展，不该只有主会话的回合边界才算。其二，新增 `runs/run-role-backfill.ts`：定稿前按宿主会话索引枚举本轮会话树，把事件窗口关闭后才出现、因而漏记的角色补进 `roleMetrics`；已记录的角色保留原有计数，读不到事件的会话跳过而不是猜。

新增两条回归测试。空闲那条把阈值压到 600ms、让主会话阻塞 2 秒，只有子代理事件能续命——已验证撤掉修复即失败、恢复即通过，不是一条永远绿的摆设。补全那条从会话索引发现只在树里出现的 `dti-verifier`，断言其步骤与工具调用数。全量 753 条通过，compat 8/8，打包 242 文件。

前两条只对之后的运行生效。已落盘的历史记录用一次性脚本修过一次：读会话日志首行确认谱系（`parentSession` 必须指向本轮主会话），按事件重算该角色明细，只补缺失的、已记录的保持原样，没有 `roleMetrics` 的旧行不碰。实测那条 `session-8f71eaad` 从 3 个角色补到 6 个（步骤 143→229、工具调用 208→308），另有三条被同类问题截断的历史运行一并补齐。脚本跑完即删，不进运行路径——把它做成常驻启动任务要每次扫几千个会话日志，实测约 20 秒且结果恒为 0，代价远大于收益。

顺带清理了 `docs/archive/`：删掉 2026-12-04 的界面视觉层复查文档与其 9 张截图（4.8MB）。那份复查的结论早已被后续多轮界面重构取代，索引里也写着「截图与结论已过时」，图只被它自己引用。归档目录从 5.0MB 降到 152KB。同时补全了 archive 索引：删掉已删文件的条目、补上 `engineering-lessons-2026-12-15.md`，索引与目录双向核对一致。

运行详情的「角色耗时」表与时间轴改为按角色开始时间升序（主角色在前，子角色按启动先后），接口返回的角色指标顺序同步为开始时间顺序；旧记录缺少开始时间时保留原有顺序。

运行列表里仍在进行的运行，在「取消运行」后面并排补上「↗ 打开 session」，运行途中也能直接进会话查看进度；列表提示同步改为运行中也可打开 session。

修掉运行被误判为空闲超时的缺陷：空闲看门狗原先只靠 `session/event` 推送续时，而运行中订阅可能静默（本次 `session-425118fb` 的三个会话就中途丢过事件），主会话在等子代理时于是被判无进展、写下 `IDLE_TIMEOUT` + `NO_ARTIFACT`，可会话其实继续跑完并产出了报告。现在额外按空闲阈值的三分之一周期轮询会话树里最新的持久事件时间，有新事件就重新计时；轮询直接持有宿主的 `sessions` 服务，不依赖可能随插件重载失效的旧 ctx。该运行记录已按会话日志的 `turn/end: completed` 与报告文件纠正为成功并补齐六个角色（main、两个 collector、verifier、analyst、daily-writer）。运行列表及其筛选计数同时不再展示 `skipped_overlap` 这类调度占位记录。

页面细节：`.dti-page-inner` 顶部内边距改为 5px；看板右栏「最近问题」的错误详情弹框在内部滚动或拖动滚动条时不再被误关（弹框内滚动事件不再触发外部 scroll 关闭，弹框内 mousedown 不再冒泡到 document）。弹框滚动改为只滚错误列表：原先整个弹框滚动，滚动条贴右缘从顶贯到底，尖角恰压进卡片右上角约 12px，常驻滚动条环境下轨道顶段会被盖住；现在标题、状态行与「打开 session」按钮固定不动，只有错误列表（调度器弹框长文本同理）在最大高度内滚动，滚动条起点比尖角底部低约 28px，全程可达，滚动时标题也一直可见。尖角保留原旋转方块但用 `clip-path` 裁掉朝向卡片内的半边，只留右向三角，底边压住卡片边线，投影改为与卡片同参数（12% 浓度、9px 模糊），不再出现压线重影。超过「最长运行时间」不再直接中止判失败，改为向主会话发送 `mode: 'steer'` 的催办话术（催子智能体回传、按已有结果收口、先交付主报告），运行状态仍由真实回合终态与产物判定，空闲看门狗继续兜底真正挂死的运行。另取消 600 行文件长度限制（保留 900 行红线），移除对应测试与文档约定。

## [1.4.14] - 2026-12-15

目录与模块按职责域重构，行为不变。借鉴 CapGen 的按能力分域布局，把 `src/automation/lib/` 的 36 个模块拆进 `scheduling/`、`runs/`、`tasks/`、`reports/`、`roles/`、`storage/`，`errors.ts` 与 `i18n.ts` 上移到 `automation/` 顶层。内置模板从 `automation/templates` 提到根 `templates/`，删除根 `automation/` 兼容 shim 层；Python 规范脚本 `tools/` 更名 `pipeline/` 并收编 `schemas/`，与 `src/automation/tools/` 的 TS 工具族区分开。删除测试专用的 `plugin-page/{data,prompt}.js` 与 `config/index.js` shim，`./config` 导出改指向 `lib/config/index.js`。同步 README、CONTRIBUTING、AGENTS、技能与脚本中的路径；旧重构计划与一次性日期报告移入 `docs/archive/`，新增 `docs/README.md` 索引。新增 `docs/layout.md`（目录与代码归属规范），写明模块归属决策、依赖方向、兼容入口与新增目录门槛；架构测试新增职责分域、顶层目录白名单与文档可达性守卫。

## [1.4.13] - 2026-12-15

深入优化一轮：公共守卫提取、死代码与孤儿样式清理、词条全覆盖。

**公共提取**：`isRecord` / `isObjectLike` / `messageOf` 此前在 16 个模块里各写一份。现统一到 `src/shared/guards.ts`，16 处本地定义删除改为导入。两种谓词语义有别——`isRecord` 排除数组、`isObjectLike` 不排除——按各调用点的原语义映射（原 `role-guard`、`role-tool-surface`、`index.ts` 用的是不排除数组版本，改为导入 `isObjectLike`），行为不变。`session-runner-support` 与 `tools/types` 保留 re-export 兼容既有调用方。

**死代码清理**：删掉客户端 `monthDayOptions` / `monthDayLabel` 死链（旧 day 选择器，已被 `trigger.js` 的菜单取代）及随之失效的 3 个词条；删掉 `formatCny`。共 5 个未引用函数与 6 个失效词条。相关旧测试改写为断言当前 `trigger.js` 菜单实现。

**孤儿样式**：24 个仅存在于 CSS、JS 里已无引用的类（`dti-report-list` 等旧报告列表、`dti-task-main`、`dti-rail-row` 等）连同其规则删除；动态拼接的类（`dti-cat-*`、`dti-heat-l*`、`dti-stat-*`）保留。样式规则 604 → 569 条，注入的样式表 93974 → 90106 字节。

**词条补全**：服务端 25 个错误码此前只有 18 个在客户端 `ERROR_TEXT` 有对应文案，补齐 `unauthorized`、`forbidden`、`method_not_allowed`、`invalid_json`、`body_too_large`、`read_failed`、`report_not_found`、`run_not_found`、`task_not_found` 共 9 个（另清掉 4 个重复的 `no_report`/`send_failed`）。中英文键集、占位符、数组长度全部一致。

**新增测试**：`client-i18n.test.mjs` 锁中英文键集与占位符一致、每个服务端错误码有客户端文案、无未引用词条；`guards.test.mjs` 锁两个谓词的数组语义差异。

**文档**：修掉 `docs/engineering-lessons` 里对已删 `syncRunArtifacts` 的旧引用。

## [1.4.12] - 2026-12-15

写接口响应形状统一。此前三种外壳并存：`{result}`（6 处）、`{task}`（2 处）、`{id, carrierId, title, origin, state}`（4 处），客户端每调一个写接口都要单独记形状，新增接口只能抄最近的一个。现统一为 `{ok: true, task}`，`tasks.ts` 的 12 处与 `runs.ts` 的一处一并收口；`runs.ts` 最后一处 `message` 也清掉，服务端不再返回整句。

客户端 `task-create.js` 里的 `created.task || created.result` 兼容写法随之简化——契约固定后留着它只会误导。

新增一条契约测试：create / save / action / copy / from-template 五个写接口都断言 `ok === true`、任务在 `task` 下、且旧 `result` 键不再出现。实测经真实 UI 新建任务并暂停，返回体只有 `{ok, task}` 两个字段，控制台零错误。

## [1.4.11] - 2026-12-15

服务端不再返回整句，只回契约码。`tasks.ts` 的 7 处与 `feishu.ts` 的 2 处此前把 `errorMessage(error)` 或中文字面量发给前端，客户端再塞进 `t('loadFailed', {message})` 的模板里——这违反「服务端只返回结构化字段」的约定，且英文原句无法翻译。现在统一回 `{error: <code>}`，客户端新增 `errorText()` 按词条翻译，未知码回落到通用失败文案，不会露出原始枚举。实测：对自定义任务调 sync，修复前 422 加 `INVALID_ORIGIN` 加英文句子，修复后 409 加 `invalid_request`，响应体只有 `error` 一个字段。

`tasks.fromTemplate` 从 181 行降到 79 行：字段派生逻辑抽到 `server/template-fields.ts`（`titleFor` / `instructionFor` / `descriptionFor` / `categoryFor` / `timingKindOf` / `resolveWorkspace`），每一条优先级规则现在可单独测试，新增 9 条测试覆盖。

顺带修掉客户端 `constants.js` 里 `extractInstruction` 的同一处截断 bug——它是服务端修复的副本，此前仍是 `indexOf` 版本，表单回写会把含「执行要求:」的指令截短。

## [1.4.10] - 2026-12-15

对照 CapGen 审计业务代码，修掉七处实际缺陷。

**运行链路**：超时看门狗此前只 abort 了 prompt 准入用的 signal，`whenIdle()` 仍会永久挂起——挂死的任务会一直占用 `taskRunState.active`，此后该任务再也无法触发。现在让 `whenIdle()` 与 abort 竞速，超时即脱离等待。超时终态从通用的 `failed` 改为 `timed_out`（该状态此前定义了但全仓无写入点，看板与 insights 的超时桶永远是空的）。`run-reconcile` 的产物校验改为复用 `inspectArtifact`，此前它只判 mtime，重启恢复会把空报告判为成功，而实时路径判为失败。

**报告**：`extractInstruction` 用 `indexOf('执行要求:')` 找分段边界，指令正文含该短语时会被静默截断并在表单回写——改为按行首匹配。`reportSeries` 会把 `--legacy-pipeline` 副本后缀算进系列名，同一期报纸因此有两个期号——副本现归入原系列。`reportKindOf` 只认 `2026-W50-` 前缀，`policy-daily-2026-W50.md` 这种周期在后的命名被判成日报，连带门禁误杀周报——改为扫描全名。

**服务层**：`INVALID_ORIGIN` 不在错误码表里也无任何映射，会以 422 加原始枚举直透客户端。新增 `statusForServiceError` / `codeForServiceError` 收口，`tasks.ts` 五处手写三元式改用它；实测该错误现返回 409 加 `invalid_request`。同时删掉 `syncRunArtifacts`（生产零调用，且与「运行产物留在工作区」的约定矛盾）及其 `synced` 字段。

## [1.4.9] - 2026-12-15

按单一职责继续拆前端分片，修掉三处「为凑行数硬切」和「一文件多职责」。`styles-base.js` 与 `styles-panels.js` 原是同一个 CSS 模板字符串被切成两半（`const CSS = \`` 在 base 开头、闭合在 panels 结尾），切断的是语法单元而非职责边界；现按真实区块拆成 `styles-tokens.js`（令牌与页面框架）、`styles-components.js`（组件样式）、`styles-panels.js`（面板、骨架、表单），三者都是完整字符串，由 `styles.js` 组合成 `CSS`。911 条 CSS 规则逐条比对无变化。

`api.js` 混了 HTTP 层与 localStorage 离线快照，拆出 `snapshots.js`。`atoms.js` 混了通用原子与 10 个骨架屏组件，拆出 `skeletons.js`。`usePersistedFlag` 是被 `app.js` 与 `board.js` 共用的通用 hook，原放在 43 行的 `board-stats.js` 里，移到 `format.js`。

分片数 17 → 21，全部为语义命名，顺序由 `manifest.js` 决定。产物 `client.src.js` 经逐行比对，除拆分引入的声明行与函数换位外无逻辑改动；页面实测样式注入 93974 字节、令牌正常解析、控制台零错误。

## [1.4.8] - 2026-12-15

前端分片不再用数字前缀命名。`plugin-page/client-src/` 的 17 个分片改成语义名（`prelude.js`、`constants.js`、`styles-base.js`、`styles-panels.js`、`format.js`、`api.js`、`atoms.js`、`board.js`、`board-stats.js`、`heatmap.js`、`trigger.js`、`tasks.js`、`task-config.js`、`tasks-view.js`、`runs.js`、`task-create.js`、`app.js`），加载顺序改由 `manifest.js` 的显式清单决定。此前顺序靠文件名排序，加一个分片就得给后面所有文件重编号，`12-css`/`13-css` 这种同职责拆分也只能靠数字区分。现在构建会校验清单与磁盘一致：分片漏进清单或清单列了不存在的文件都直接失败，不会静默漏编译。重构后 `client.src.js` 与改前逐字节一致。

## [1.4.7] - 2026-12-15

对照 CapGen 源码审计后修掉六处运行期缺陷。调度器不再 `await` 整轮运行：此前一个长任务会把 `state.ticking` 占满整轮，同批其他任务与后续所有 tick 全部跳过、永久漏跑；现在登记即返回，租约保留到运行收口。运行器补上 wall-clock 与 idle 双看门狗（`run-watchdog.ts`），此前超时只写进提示词、没有任何 timer，任务挂死时租约过期会重发，两个 session 同时写同一个 `reports/`。`once` 触发器不再被降级成 `daily`（`task-model.ts` 的 `normalizeTrigger`），一次性任务不会再变成每天跑。产物校验从「有没有新文件」升级为内容判定（`run-artifact.ts`），空白文件判为失败而非绿色成功。期号改从持久化报告索引统计（`run-published.ts`），不再扫工作区目录——两处口径不同会让同一份报告出现两个期号。

报告索引键补上 workspace 维度，两个工作区各持同名报告时不再互相覆盖；旧格式的重复行由 prune 按存储键清理。任务写入收口：`create` 走与 `patch` 相同的字段白名单，未知字段不再落库；`patch` 改为从活表读当前行，页面与调度器两个 store 实例不会再互相回滚写入。

文件行数规则从硬性 600 行改为按单一职责判断：>900 行必须拆，>600 行且导出 >12 个需审视，职责单一的 600+ 行模块允许保留（详见 CONTRIBUTING 与 `docs/engineering-lessons-2026-12-09.md`）。

## [1.4.6] - 2026-12-15

从模板添加任务时，模板配置页选的工作区不再被丢弃：添加按钮不传 workspace，服务端此前只读请求体，读不到就退回插件默认值，导致每次添加都落到默认工作区。现在按「请求体 → 模板行已存值 → 插件默认值」取值。

「同步模板」改为保留真实修改：此前它只保留工作区、其余 overrides 全清，一次误点就会把改过的标题和指令还原成模板默认。现在对齐 CapGen 的 `migrateBuiltinRecord`——只清掉与模板默认相同的项（让模板更新能透传），用户真改过的内容保留。「恢复默认」仍是回到模板原样，但工作区选择同样保留。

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
