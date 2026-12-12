# Changelog

本文件记录 DTi 新闻情报站（DTi Intelligence）插件的可见变更。版本号遵循语义化版本。

## [1.3.0] - 2026-12-13

### 通知中心改为紧凑时间线

- **排版**：去掉单行挤压的「标签 + 标题 + 说明」布局，改为圆点严重度、标题与状态同排、说明独立一行、行间细线分隔；320px 右栏里长说明不再被截断
- **精确时间**：标题下一行改为精确到秒的时间（`YYYY-MM-DD HH:mm:ss`），右上角保留相对时间（如「3 小时前」）
- **失败明细**：失败通知在精确时间后追加「错误 N 条」，不再重复「最近一次运行失败」整句
- **过滤成功记录**：通知中心不再列出成功运行，只保留失败、长期未运行、已结束、暂停、尚未运行等需要关注或说明状态的通知；`/notices` 仍照常返回，由页面过滤
- **数据补字段**：通知新增 `runAt`，取最近一次运行的完成或开始时刻，失败 / 成功 / 长期未运行三类通知都带上

### 看板右栏开关移到筛选行

- **位置**：删除右栏顶部单独的小箭头，改到看板筛选行最右侧，与「强制刷新」同排，文案在「收起右侧 / 展开右侧」间切换，带左右箭头与 `aria-expanded`
- **收起效果**：右栏收起时整列隐藏，报告列表改为单列铺满整行，不再留一条窄按钮占位
- **骨架跟随**：看板骨架屏跟随右栏折叠状态，刷新时不再先闪出右栏占位
- **词条**：`expandRail` / `collapseRail` 改为 `showRail` / `hideRail`

### 运行错误详情去掉展开按钮

- **按钮移除**：删除每条错误右侧的「展开全文 / 收起」按钮及其样式与词条，点击正文第一行展开、再次点击收起的行为保留

### 回归测试

- 新增通知中心时间线结构与成功记录过滤、右栏开关位置与折叠布局、错误行无侧边按钮的守卫断言

## [1.2.0] - 2026-12-12

### 新增「报纸」任务分类与每日新闻报纸模板

- **分类更名**：任务分类「复盘」更名为「报纸」（内部键 `review` → `newspaper`），同步白名单、报告分类识别、中英文标签、分类图标与色板；旧任务在读时把 `review` 映射为 `newspaper`，不改持久层
- **内置模板**：新增 `dti-newspaper-daily`，每天采集并分析当日新闻，写出报头、期号行与今日头条/人工智能/开源世界/深度阅读等分栏栏目的 md，15–25 条且逐条带来源链接，满足 report-gate
- **定制排版**：新增 `report-newspaper.ts` 渲染器，按报告分类切换为宋体报头、双线分隔、红栏目标题与多栏版式的自包含 HTML；writer 仍只写 md，插件统一渲染，详情页与浏览器打开的文件一致
- **回归测试**：新增报纸解析/渲染/转义/布局切换测试，模板数量断言同步到 14
- **流式版式**：分栏由 CSS grid 改为多栏流式布局，文章不被拆断、栏目标题不落单；短栏目不再因整行等高留下一大片空白
- **段落兜底**：栏目标题下没有编号条目的正文段落原来被解析器丢弃，现在照常渲染（报告尾部的「信息缺口与明日关注」因此不再只剩空标题）
- **全量报纸版式**：所有报告详情统一按报纸版式渲染；日报按条目分类表情自动分栏，周报保留主题条目的「事件链 / 影响判断」小标题，月报按 `###` 栏目与 `####` 主题分栏
- **模板统一**：13 个旧模板追加同一段报纸版式要求并升版本，后续运行产出的 md 自带栏目结构
- **历史重生成**：4 个报告目录下 85 份历史报告的 `.html` 用当前渲染器重写，原始 `.md` 不改
- **骨架屏跟随版式**：报告详情骨架由单栏段落条改为报纸形状——居中报头、双线分隔、四栏栏目标题与条目占位，栏数按同一 240px 最小宽度自适应，替换成文档时不再跳版
- **骨架高度对齐**：骨架框取详情框的 `calc(100vh - 150px)` 高度，每栏六条长短不一的条目，填满整屏，加载时不再是一小段占位
- **骨架列数对齐**：栏数改用容器查询按框宽判断，取报告同一套阈值（四栏 1038px、三栏 772px、两栏 506px），并在 760px 以下与报告一样收成单栏；实测 9 个宽度下与真实报告列数完全一致，不再出现报告三栏、骨架四栏的错位

### 采集与核验：跨语言配对、GitHub 原生通道与一手回查

- **跨语言同事件配对**：`verify_candidates.py` 的同一轮配对此前要求两个共同实体，中英标题各写各的公司名，实际每天都是 `cross_lang 0`。现在一个实体加两天内的日期即可配对，金额或百分比锚点（`7600 万欧元` 与 `€76M` 归一到同一数值）也可独立成立；输出 `cross_lang_pairs`，较晚一条带 `cross_lang_of`，报告单列双语配对表供交叉核对
- **实体别名表**：新增 `tools/entity_aliases.json`（26 组），覆盖 ZaiNar、WorldRender、Siemens CoRteX、Serve Robotics、小鹏、银河通用等本轮涉及的实体；脚本默认加载，无需每次传 `--aliases`
- **GitHub 原生采集**：新增 `tools/collect_github.py`，用 REST 取 release 对象、topic 新仓库与论文配套代码，输出与 `candidates_en.json` 同构的 `gh-*` 候选；collector-en 的职责改为跑该脚本，明确禁止用 `site:github.com` 网页搜索代替（只会回聚合页与 issue 噪声）
- **一手回查**：候选字段新增 `primary_url`；采集规则新增 §9.4 回查顺序（公司 newsroom → 政府/监管公告 → 交易所/财报 → 论文原文），取不到一手时降级并写明缺哪一手，不再因「缺日期 + 只有转述」直接剔除
- **口径分离**：verifier 对世界模型、数字孪生、物理 AI 的关键数字标注 `evidence_level`（paper / vendor / independent），只有论文或厂商口径的列入「口径缺口」，日报旁注不得写成实测或已复现
- **采集面清单**：`dti-news-protocol` 新增 §9，把渠道名展开为检索式、失败降级与必查源，替代 persona 里指向不存在的 `sources.yaml` 的旧指令
- **回归测试**：新增跨语言单实体配对、金额锚点、`cross_lang_of`、GitHub release 窗口过滤与 UTC→Asia/Shanghai 转换用例

### 看板重构：运行健康与右侧栏对齐 CapGen

- **运行健康**：计数由 chip 改为 CapGen 的键值行——非零状态一行（成功 / 失败 / 超时 / 已取消 / 错过 / 未知 / 需确认 / 运行中 / 跳过）；问题列表按最新优先排序，新增「已补跑」标记（同任务 24 小时内后续成功）与「打开 session」入口
- **面板头**：带窗口提示（最近 7 / 30 天、全部时间）与「查看运行」跳转；窗口跟看板时间筛选走，计数与提示不会互相矛盾
- **右侧栏**：改为 CapGen 式可折叠面板堆叠（运行健康、通知中心），面板头含折叠箭头；每个面板的展开状态与侧栏收起状态分别持久化
- **数据口径**：health 增加 `windowDays`、`issueCount`，失败项补 `sessionId` / `recoveredByRunId`；孤儿任务（已删除）的失败不计入
- **骨架屏**：右侧栏占位改为两块面板形状
- **回归测试**：新增窗口天数 / 已补跑 / 最新优先用例，面板与侧栏标记守卫同步

### 运行健康改为三块布局

- **三块分隔**：运行、最近问题、下次运行之间用横线分隔
- **运行计数**：只列 成功 / 失败 / 运行中 与其余非零失败态，去掉「已取消」「跳过」的统计
- **报告状态**：新增「完成 {count}」，取汇总接口当前时间窗内已完成的报告数
- **调度器**：显示 正常 / 异常，点击弹出原因；存活状态优先，否则按调度水位与最短任务周期推导，超过周期 + 2 小时判异常
- **下次运行**：改为相对时间（35分钟后 / 1小时后 / 1天后 / 1月后），超过月单位回退为 MM/DD HH:mm
- **回归测试**：调度健康（live 优先、水位推导、空态）与相对时间标记守卫

### 看板文案微调

- **最近问题**：不再显示日期，只保留状态点、标题与「已补跑」
- **通知中心**：成功通知改为「最近一次完成：10 小时前」；服务端 notice 带出 `completedAt`，没有完成时间时回退开始时间

### 修复：正常周期内的报告不再标「长期未运行」

- **判定按任务自身周期**：通知中心的 stale 告警此前只按「距上次运行 ≥48 小时」的绝对值判定，周报 59 小时、月报 59 小时未运行就被标成「长期未运行」。现在按任务调度周期推导阈值（日 24h、周 7 天、月 31 天，按周几分布取最大间隔）再加原有宽限，仍在正常周期内的报告不再误报
- **回归测试**：新增周报 / 月报 / 工作日触发日报仍属正常周期的用例，以及真正错过周期仍会告警的用例

### 卡片副标题改为「频率 · 时间」

- **顺序调整**：副标题由「DSH 自动生成 · 生成时间 · 频率」改为「DSH 自动生成 · 频率 · 生成时间」，例如 `DSH 自动生成 · 每日 08:00 · 2026-12-11 13:42`；频率回答「多久来一次」，时间收在行尾
- **同步**：`feishu-card.ts` 注释、`dti-feishu-delivery` 与 `dti-pipeline-roots` 两份 skill、合并说明文档一并改正；`feishu-card.test.mjs` 断言更新为新顺序

### 验证

704 项测试通过；check:compat 8/8；check:pack 228 文件；rubric 100%。

## [1.1.0] - 2026-12-11

### 骨架屏重构：白板占位块改为可见的布局镜像

慢接口下整屏是一块白板：占位块取了与卡片同色的 `--dti-surface-alt`（暗色下等于页面底色），只有 10px 细条带动画，chip、表头、日历块全是静止平涂。改法对齐 CapGen 的 `SkeletonBlock` + `LoadingSkeleton`。

- **统一颜色与动效**：新增 `.dti-skel-block`，底色取宿主 `--dsw-alias-bg-skeleton`（亮 4% 黑／暗 8% 白），全部块 1.8s 呼吸，不再只有细条在动；小面板的 `.dti-skeleton-bar` 同步改色
- **骨架行复用真实行类**：任务行用 `.dti-task-row`、简报卡用 `.dti-brief-card`、统计卡用 `.dti-stat`、运行行用 `.dti-run-row` + `.dti-run-summary`、页面分栏用 `.dti-split`，几何随真实组件走，不再手抄网格；实测任务骨架行 79–80px、运行行 57px，与真实行一致
- **删掉手抄副本**：`.dti-skel-trow`、`-chip`、`-thead`、`-heat`、`-article` 等 18 条样式与对应结构下线
- **修统计条多渲染一块**：原来 6 块，真实只有 5 张卡，第 6 块换行成孤块
- **运行页不再画假日历**：日历与筛选各自渲染，骨架只补运行行；原先骨架又画了一份日历，还把网格撑成整屏
- **无障碍**：容器 `aria-busy`，一条视觉隐藏的 `role=status` 播报加载，装饰块统一 `aria-hidden`
- **报告阅读页**：骨架按 `calc(100vh - 150px)` 占位（带 border-box），带边框卡片与分段正文，切换 iframe 时不再跳高
- **修占位卡溢出压到侧栏**：`.dti-brief-card` 原本只给 `<button>` 用（UA 默认 border-box），骨架拿 `<div>` 复用后 100% 宽度算上 padding 多出 30px，盖住右侧栏。给该类显式声明 `box-sizing: border-box`，`.dti-skel-row` 另加兜底
- **侧栏骨架补足三段**：原来只有一个短块（133px），改成健康/最近问题/通知三组，接近真实栏高

### 按钮体系对齐 CapGen 的 .capital-automation-btn

宿主 Button 的 primary 是近黑实心（`rgb(15,17,21)`），outline 的次要按钮用近黑字，危险按钮是描边红字；与筛选胶囊放在一起是两套语言。按 CapGen 的按钮规则统一。

- **主按钮取筛选组件的深色块**：`background: var(--dti-business)` + 字色 `var(--dti-surface)`，与运行列表选中态的计数徽章同款；hover 用 `filter: brightness(1.08)` 提亮而不换色，并带 CapGen 那层 `inset 0 1px 0 rgba(255,255,255,.16)` 顶部高光与投影
- **胶囊化**：全部按钮统一 `border-radius: 999px`，与筛选胶囊、Tag 同一形状语言。高度与内边距仍归宿主（36/28px），避免布局跳动
- **次要按钮降为安静态**：透明底 + `.5px` 发丝边框 + `--dti-text-dim` 字，hover 才用 `--dti-hover` 底与正文色。宿主 outline 的近黑字与主按钮抢注意力
- **危险按钮改实心**：`--dti-err` 填充 + 底色字 + 同款高光，hover `brightness(1.08)`。原来只是红字描边，误点前没有视觉门槛
- **禁用态**：`opacity: .42`，与 CapGen 一致
- **`dti-btn` 成为稳定钩子**：`UiButton` 不再把所有 `dti-btn*` 类剥掉，保留 `dti-btn` 供样式表着色；变体语义仍由宿主 `variant` 承载。不新增 `.dti-btn` 基类规则（该守卫测试仍守着「宿主管结构」这条）
- **页头主 CTA 走宿主原生**：`UiButton` 增加 `dti-btn-native` 开关，命中时不追加任何本页的类，宿主 primary 的填充、圆角与状态原样生效。右上角「新建任务」用它，回到宿主的近黑实心 `rgb(15,17,21)` + 12px 圆角；模板卡「+ 添加」、运行行「打开 session」等仍是品牌蓝胶囊
- **顶部导航选中项改反色填充**：宿主 SegmentedControl 的滑块是白底（暗色为深灰底），选中文字近黑，与页头近黑主按钮不是一套。改为 `background: var(--dti-text)` + 选中字 `var(--dti-surface)`，即 label 色作底、底色作字，与宿主 primary 同一对 token；亮色得黑底白字，暗色自动反成白底深字。滑块几何与滑动动画仍由宿主控制

实测：主按钮 `rgb(65,118,230)`、hover `filter: brightness(1.08)`；次要按钮 `rgb(97,102,107)` + 透明底；两者圆角均为 999px。682 项测试通过，评分 111/111。

测试：682 通过；`tasks-page` 的表头切片改锚到真实表头（骨架复用同名类）。评分 111/111。

## [1.0.7] - 2026-12-11

### 核验脚本去重：双向误判改为三档判定

一次真实运行里，`verify_candidates.py` 判 7 条为 dup、漏判 8 条当日已发事件，verifier 全部手工改判。两个方向出自同一处薄弱：单条粗规则给出确定结论。

- **历史报告按日期取，不再按文件名**：原来取「文件名倒序前 3 份」，实际取到 `policy-daily-2026-W50.md`、`operation-log.md` 与周报，当日日报根本没进比对。改为解析文件名日期（缺日期用 mtime），取窗口内全部报告的条目标题，并额外纳入去重库全部标题
- **URL 归一化补 `www.`**：同一篇 SCMP 报道带不带 `www.` 被当成两篇，只能靠实体规则兜底
- **剔除实体子串规则**：`ace` 在 `space`、`race` 里也命中，`大晓` 的新闻会因任意英文标题含 "ace" 被误杀。改为词边界匹配，且单个实体共现不构成丢弃理由
- **三档判定**：`dup` 自动剔除（精确标题、归一化 URL、两个以上共同实体/标识、标题高度重合）；`near` 保留并写入「疑似重复」清单，附命中标题与来源；`keep` 无命中。跨语言对靠同义词组命中——`欧洲 ↔ European Commission`、`地平线 ↔ Horizon Robotics`、`数字产品护照 ↔ digital product passport`
- **别名表**：`tools/entity_aliases.json` 可扩展，`--aliases` 可指到别的文件；默认表含机器人公司、Rapidus、Horizon、欧盟等本次运行涉及的对象
- **同一运行内跨语言折叠**：同一条事件中英各一条时，后一条进复核清单并指向先一条
- **统计与报告**：`stats` 增加 `near_dup`（`eligible` 的子集，不参与闭合）；`verification_report.md` 增加「疑似重复（保留，需复核）」表；每条重复带 `dup_against`，疑似带 `near_against`
- **判定顺序修正**：先看窗口再判去重。窗口之外的旧闻原先可能被记成 `near` 计入 eligible，统计因此不闭合

实测（本次运行 34 条候选，用运行前 09:41:52 的库备份复跑）：原判 7 条全部仍然剔除，8 条漏判中 7 条自动剔除、1 条进复核，16 条被复核保留的条目零误杀，复核清单 9 条。

### 分类 emoji 白名单修正

`lint_report.py` 第 9 行用 🏗（U+1F3D7 工地起重机）做分类白名单，而契约 `report-contract.ts` 要求 🏭（U+1F3ED 工厂），日报里 4 条数字孪生条目被判格式错、条数对不上。`build_analysis.py` 与 `render_report.py` 也是同一个错字符。

- 三处统一为 🏭，与契约和两份模板技能一致
- 测试夹具里的 🏗️ 一并改掉，并新增守卫：契约用 🏭，三个脚本不得出现 🏗
- 历史日报同类报错的成因即此，稿子不需要迁就脚本

### 运行页错误详情收成一行

错误详情原先是「工具/调用」抬头 + 两行消息 + 独立一行的展开按钮，单条最高占到 95px，一屏看不完几条。

- 消息截断改为一行，「展开全文 / 收起」并入该行右端
- 抬头改为不折行，长命令调用收缩省略，不再把工具名挤成两行
- 摘要头「〔15 行〕」与「关键行：」「开头：」「末尾：」标签不再输出，首行直接是第一条错误行（`digestLongMessage`）
- 旧运行记录存的是带摘要头的文本，客户端渲染时剥掉头部与标签，新旧记录显示一致
- 实测单条高度 72–95px → 36–37px

### 页面布局对齐 CapGen：整宽滚动

页面盒原来限宽 1080px 并隐藏滚动条，长页面要在窄栏里滚。

- 页面盒与滚动容器改为铺满宿主内容区，滚动条落在窗口右缘
- 头部与正文各套一层 1080px 居中栏（`.dti-page-inner`），阅读宽度不变
- 报告详情页是唯一例外：根节点带 `dti-page-narrow`，滚动容器收窄到 1080px，滚动条留在阅读栏
- 实测看板/运行页滚动容器宽 1160px、报告详情 1080px；1024 与 1440 宽度下横向溢出均为 0

## [1.0.6] - 2026-12-10

### 命名收口：预设叫「情报专家」，层级说「子节点」

v1.0.5 回退命名空间后，仓库里还留着两类自造词与历史残留，这一版把它们收干净。

- **主预设显示名**：`dsh-dti-intel` 由「DTi 新闻情报站」改为「情报专家」（Intelligence Expert），与插件名区分开；人设首句以「情报专家」自述，并点明它在插件里执行任务
- **角色称谓**：报错文案与人设里的「叶子角色」「叶子节点」统一为「子 Agent」「子节点」；`LEAF_WRITE_DENIED_TOOLS` 改为 `SUBAGENT_WRITE_DENIED_TOOLS`，`leafSegment()` 改为 `addressSegment()`
- **DDI 残留**：31 个文件、57 处 `DDI` 改为 `DTI`；全仓源码与文档里的「叶子」「leaf」「DDI」已清零，CHANGELOG 历史记录保留
- **模板**：12 个模板调整描述文案与调度时间，数字与中文之间补空格；`dti-weekly-research` 升到版本 3；`dti-ai-news` 保留 `category: daily` + `cadence: weekly` 组合，按分类出日报标题、按周执行

### 飞书投递收敛为单一组件

同一份报告，任务里推出去是旧标题、没有日期，设置页「测试推送」却是对的——因为卡片组装只写在 `scripts/dsh_feishu_send.mjs` 里，而真实运行复制了上一轮留在 `runs/*/_work/` 的旧副本去执行。这一版把组装收成组件，把入口收成一个。

- **卡片组件**：新增 `src/automation/lib/feishu-card.ts`，集中报告大标题、周期、触发文案、生成时间、卡片元信息与投递参数；脚本、页面测试推送、运行提示词都只调它
- **投递参数同源**：`deliveryArgs()` 同时供页面与提示词使用，测试比对两处的命令行完全一致
- **唯一入口进提示词**：运行提示词直接给出插件包内脚本的绝对路径与完整命令，并禁止复制脚本、复用 `runs/*/_work` 旧副本、覆盖标题与副标题；`promptFor` 预览同样带上调度事实
- **脚本瘦身**：`dsh_feishu_send.mjs` 只剩传输层（读参数 → 调组件 → 交给 feishu-im）；删掉 `tasks.json` 查找、标题/副标题自拼、跨 profile 找插件的重复实现，改用 `paths.ts` 的 `resolveProfilePackage`
- **投递打包成 skill**：脚本移入 `preset/dsh-dti-intel/skills/dti-feishu-delivery/scripts/`，规程同目录 `SKILL.md`（唯一入口、参数、空跑、失败码、边界），并挂到主预设的 skill 目录；能力随包发布，不再依赖工作区里找到的任何东西
- **包根定位**：脚本改为向上找 `package.json` 的 `name` 定位包根，skill 目录再挪也不会误引旧组件

### 清理旧脚本与过期入口

- **删除旧副本**：工作区 7 份 `dsh_feishu_send_*.mjs`（每次运行复制的前版本）与退役根目录 `~/.dsh/automation/digital-twin-intel-pipeline/scripts/dsh_feishu_send.mjs`；`findSendScript` 不再回退退役根目录，只认 skill 自带的那一份
- **脚本自保**：`--help` 打印用法即退出（原先无 help 分支会回落到 `/tmp/daily_report.md` 并真实发送），缺 `--report` 直接拒绝
- **`regen-report-html.mjs` 根目录**：默认从退役的流水线根改为当前目录（任务工作区），没有 `reports/` 时报错退出，不再静默改写退役树

### 测试推送不再发别的任务的报告

设置页「测试推送」原实现取报告索引里最新的一份，并按点击的任务生成副标题。于是点「数字孪生日报」的测试推送，收到的是当天的政策日报正文，副标题却写着「每日 08:00」——卡片自己就说不通。

- **按任务挑报告**：新增 `reportForTask()`，按任务文件名族（policy / tech / health / ai-news / digital-twin / research-brief / deepdive）取该族最新一份；没有对应文件才退回最新，并在返回里标 `report_match: newest`
- **返回可核对**：响应带 `report_file` 与 `report_match`，页面与排障都能确认发的是哪份
- **测试**：真实索引下 `builtin_dti-daily-news` 选到 `2026-12-11-digital-twin-intel.md`、`builtin_ai-news-push` 选到 `2026-12-11-ai-news.md`，自定义任务按老行为退回最新

### 绝对路径只用于执行，不进内容

投递命令里的脚本路径按本机安装位置在运行时生成——换一台机器会算成那台机器的路径，所以它本身是对的；但它一旦被写进报告或日志，就成了一段别人跑不了的文本。

- **提示词约束**：明确「脚本绝对路径只用于本轮执行，不要抄进报告、日志或去重库，也不要据此推断目录结构」
- **守卫扩到随包全部文件**：`test/packaging.test.mjs` 原来只查 `.js/.mjs/.json`，现在覆盖 `src`、`preset`、`config`、`plugin-page`、`scripts`、`tools`、`docs` 等随包目录与四个根文档，扩展名加上 `.ts/.md/.yml`；`runs/` 属历史记录，不在范围内

### 推送开关的结论直接写进提示词

一次运行在回执里写「任务级『推送到飞书』开关我读不到（工具侧未提供该状态），本轮按总开关开启加任务指令授权执行投递」。这不是它擅自决定：插件确实把两个开关都算过了，但提示词只把总开关写死，任务开关那句是「仍须为开启」——等于交给 agent 用工具去核对一个工具面根本不暴露的状态。

- **直接给结论**：两个开关都开启时改为「总开关=开启、任务开关=开启，均已由插件核对」，并写明取值已给出、不需要也无法再读取或推断、不要再核对询问或降级
- **skill 同步**：`dti-feishu-delivery` 第 1 节改为以「推送授权」行为准，明确读不到任务通知设置，不要据此推断关闭或自行放开
- **测试**：新增一条守住措辞，禁止「仍须为开启」这类作业式表达回流

### 修复

- **飞书卡片副标题带上生成时间**：副标题由「DSH 自动生成 · 周期」改为「DSH 自动生成 · 生成时间 · 周期」，时间取报告文件的 mtime 并按任务触发时区格式化为 `YYYY-MM-DD HH:mm`（例：`DSH 自动生成 · 2026-12-11 09:41 · 每日 08:00`），晚点补推也能看出报告是什么时候写的；显式 `--subtitle` 仍原样使用
- **飞书卡片标题改用报告大标题**：卡片标题原由任务名 + 文件名周期拼出，任务表迁入 storageDomain 后脚本旁的 `tasks.json` 不存在，标题退化成「📰 DTi情报站 2026-12-10」，与报告的「📰 数字孪生日报 2026-12-10」对不上。改为直接取报告正文第一个大标题（markdown `#`/`##`、html `h1`/`h2`），取不到才回退旧逻辑；`--title` 覆盖仍生效，超长标题按卡片单行长度截断
- **AI 味评分不再对 emoji 扣分**：报告契约要求条目带分类 emoji、标题带 📰，emoji 数量与「是否机器写」无关。删除 emoji 扣分规则、`EMOJI_CAP` 与对应权重，emoji 个数仍统计并打印，只是不参与评分。原实现的手写白名单只覆盖 7 个字符，而契约定义了 15 个分类 emoji 加 2 个标题 emoji，漏掉的 10 个会被重复扣分——实测一份 25 个 emoji 的真实日报评 10 分
- **看板统计条列数**：`.dti-stats-full` 写的是 `repeat(6)`，但看板只有 5 张统计卡，第六列一直空着；主样式与骨架屏 `.dti-skel-stats` 同步改为 5 列

### 文档

- `AGENTS.md`：GitHub 操作约定改为走 GitHub MCP

### 验证

674 项测试通过；check:compat 8/8；check:pack 223 文件；rubric 100%。

## [1.0.5] - 2026-12-10

### 命名空间回退：ddi → dti

把 0.29.0 的改名整体回退，插件的内部标识重新回到 `dti`。改动覆盖代码、配置与已存数据三层。

- **内部标识**：CSS 类与变量由 `ddi-*` / `--ddi-*` 改回 `dti-*` / `--dti-*`；组件与类型名 `Ddi*` 改回 `Dti*`；本地存储命名空间由 `ddi.*` 改回 `dti.*`
- **工具名**：`ddi_task_create` / `ddi_task_list` / `ddi_template_list` / `ddi_template_preview` / `ddi_secret_*` / `ddi_scheduler_migrate` 统一改回 `dti_` 前缀
- **路由与配置入口**：页面路由 `/ddi-page` 改回 `/dti-page`；配置行 id `ddi-config` / `ddi-config-ui` 改回 `dti-config` / `dti-config-ui`
- **角色 preset 与技能**：角色 id 与 spawn 工具改回 `dti-*` / `subagent_dti_*`；`preset/.../skills/ddi-*` 目录改回 `dti-*`
- **任务 ID 与历史数据**：任务 id 前缀 `ddi_` 改回 `dti_`；调度键前缀 `ddi:` 改回 `dti:`
- **内置任务 id**：`dti_builtin_<模板id>` 去掉命名空间前缀，改为 `builtin_<模板id>`；普通任务仍是 `dti_` 开头
- **profile**：`ddi-web` / `ddi-dev` 目录与包名改回 `dti-web` / `dti-dev`
- **保持不变**：npm 包名 `@alpar/dsh-dti-intel`、预设 id `dsh-dti-intel`、模板 ID `dti-` 前缀、显示名「DTi 新闻情报站」

### 数据迁移

新增 `automation/lib/namespace-migration.ts`：插件启动、domain 打开之前，把 `ddi_automation.json` 搬到 `dti_automation.json`，递归改写表键与记录里的旧前缀，写前留备份。

- 只命中带分隔符的形式（`ddi_` / `ddi-` / `ddi:` / `ddi.`），`reddit`、`additional` 这类词不受影响
- 幂等：目标已存在时只清理“新旧同键并存”的旧键，第二次启动即空转
- 内置 id 迁移只改任务键、行内 `id`、运行记录 `taskId` 与调度水位的键和 `lastHandled` 值；运行的 `runId` 是记录主键，保持原样
- 启动期的 `tasks.json` 导入同步改写 id，避免同一任务占两个键
- 实测迁移 13 个任务、46 条运行记录、25 条报告索引与 1 份调度状态；探针实例截图确认看板与任务页正常

### 工作区迁移

工作区从 `~/.dsh/Digital-twin-intel-workspace` 迁到 `~/.dsh/.dsh-dti-intel_workspace`。

- 新增 `automation/lib/workspace-migration.ts`：报告索引与运行记录的 `workspacePath` 换成新目录；任务的工作区 id 按宿主的 `workspaceRegistry` 映射到新注册项
- 迁移在第一次页面请求时执行，此时 `workspaceRegistry` 已挂载；automation 启动时也跑同一逻辑，两处幂等
- 只改指向，不搬文件；持久化数据全部经 storageDomain 接口读写，不直接改 `~/.dsh/storages/*.json`
- 实测 25 条报告索引、47 条运行记录、4 个任务的工作区指向已切换，报告正文 25/25 可打开

### 修复

- **报告标题周期**：标题周期改为按任务分类 `category` 取，触发器 `cadence` 只作回退。分类为日报、频率选每周的任务不再生成 `2026-W50` 这类周标签标题。
- **大写 DDI 残留**：31 个文件、57 处 `DDI` 改为 `DTI`，含配置卡工具描述与运行标题前缀 `[DTI]`。

### 验证

596 项测试通过；check:compat 8/8；check:pack 203 文件；rubric 100%；`dti-web` 独立实例启动成功。

## [1.0.4] - 2026-12-10

### 清理：删掉没有写入方的去重库

`automation/lib/dedup.ts` 有 `load`/`save`/`stats`，但没有任何地方调用 `save`。结果是 `dedup.json` 永远不存在，看板「去重库」卡片永远显示 0——一个只能读零的统计项。

整条链路删除：`dedup.ts` → `system.dedup` → `/dedup/stats` → 看板第六张统计卡 → 两组词条。统计卡从 6 张变 5 张。

同时删掉 `runs.append` / `appendRun`：没有调用方，但留着一条往 `runs.jsonl` 写的能力，与上一轮收敛相悖。

### 文档

新增 `docs/workspace-file-audit-2026-12-10.md`：盘点剩余的文件读写，逐个定性，并与 CapGen 源码横向对比。

结论：写文件只剩三处，全部合理（跨进程租约、domain 兜底、报告 HTML 派生产物）。

CapGen 的跨运行去重是**从 domain 的 runs/briefs 实时聚合**（`board.js` 算 `firstSeenAt`），不存独立文件，设计文档明确写「不新增表、不新增必填字段、不需要迁移」。DTI 以后要做去重应对齐这个做法，而不是新增存储文件。

### 验证

- 596 项测试通过，兼容 8/8，打包 201 文件 0 违禁，评分 111/111
- 看板实测：5 张统计卡、报告 25 篇、运行 46 次，「去重库」已消失

## [1.0.3] - 2026-12-10

### 重构：运行记录收敛为单一路径

插件里并存着两套运行器，记录分叉成两份：

- `session-runner`（新）：创建独立 Session，写 storageDomain。调度器走这条。
- `runner.ts`（旧）：subagent launcher，写 `runs.jsonl` 文件。只在「没有 sessionController」时作为 fallback。

手动触发的任务走的是旧那条，记录写进文件；页面读 domain，所以列表里看不见。这轮把它彻底收敛：

- 删 `runner.ts` 与两个 fallback 分支，改为明确报错（真实宿主一定有 `sessionController`，那条路永远走不到）
- `server/runs.ts` 的 `readRunHistory` / `readWaveHistory` / `readSchedulerState` 只接受 domain 表，删掉 JSONL 解析与 mtime 缓存
- 删 `readRunHistoryAcross`（表本身就是全集，不需要跨目录合并）
- `run-reconcile` 改为遍历 runs 表；`run-record` 只写表，删文件分支
- `markSchedulerFired` 改写 scheduler 表。此前它只认目录路径，传表时静默返回，导致手动运行不推进水位——这是之前「月报误触发」的同源问题
- 删 `DEFAULT_RUNS_ROOT`、`DDI_RUNS_ROOT`、`RunTaskOptions.pipelineRoot`

### 其他

- 飞书发送脚本搬进插件 `scripts/`，查找顺序为插件自带 → 工作区覆盖 → 旧目录兜底
- `.dsh-run-errors/` 加入 .gitignore（运行产物，不入库）

### 验证

- 598 项测试通过（删除验证旧 runner 的失效用例，新增内存表 helper）
- 兼容 8/8，打包 203 文件 0 违禁，评分 111/111
- 实测：运行记录 46 条、调度水位 5 个，均从 domain 表读出

## [1.0.2] - 2026-12-10

### 修复：飞书推送开关开着，运行却提示「本轮未推送飞书」

周报会话结束后报「按任务开关，本轮未推送飞书，仅生成本地报告」，但任务和总开关都是开的。

根因在调度运行时：`session-runner` 直接读任务行上的 `notifications` 字段。任务从没改过开关时这个字段是 `null`，代码回退成 `{}`，于是 `feishu === true` 判定为 false，提示词被写成「任务开关=关闭」。

而 `resolveTask` 其实已经合并过默认值（`feishu: true`），运行时绕过了它。现在改用解析后的值，并在缺失时按默认开启处理。

### 验证

- 614 项测试通过（新增 1 项守住「没改过开关 ≠ 开关关闭」）
- 实测周报与日报的提示词均为「总开关=开启」，不再误判
- 兼容 8/8，打包 204 文件 0 违禁，评分 111/111

## [1.0.1] - 2026-12-10

### 修复：模板添加成任务后，配置页的修改丢失

在模板详情里改了标题、指令、频率、时间，添加成任务后全部变回模板默认值。

根因在前端：添加流程只提交了 `title`/`instruction`/`category`，**没有提交日程**。任务行上的 `trigger` 是显示字符串（「每天 08:45 · Asia/Shanghai」），不是规则对象，所以前端干脆没传；服务端拿不到覆盖值，就用了模板自己的默认调度。

修法：前端按配置页的形状组装 `timing`（`kind` + `daily`/`weekly`/`cron`）随请求发送；服务端 `tasks.fromTemplate` 同时接受 `trigger` 与 `timing` 两种形状。

### 修复：工作日被显示成周一、周二、周三、周四、周五

日程摘要逐日拼接，没有折叠。CapGen 的选择器会把 [1-5] 显示成「工作日」、[6,7] 显示成「周末」、全选显示成「每天」，但它的日程摘要也不折叠——所以插件要按选择器的口径统一。

- 抽出 `weekdayText()`，服务端与前端共用同一套折叠规则
- 顺带修了星期编号错位：标签表按 0=周日编号，而 DDI 用 1=周一，导致「周一」曾显示成「周二」
- 月也一并折叠：`每月最后一天` / `每月 N 日`，cron 的 `L` 不再泄漏成原始 token

### 验证

- 613 项测试通过（新增 2 项守住折叠与月短语）
- 端到端实测：改过标题 + 每周工作日 10:30 添加成任务后，标题、指令、时间、星期全部保留，日程显示「每工作日 10:30」
- 兼容 8/8，打包 204 文件 0 违禁，评分 111/111

## [1.0.0] - 2026-12-09

首个正式版。从 0.36.x 到 1.0.0，主要变化是把数据层重做对齐 CapGen，并补齐任务页的运行态操作。

### 存储：插件记录迁入宿主 storageDomain

- 任务表、运行记录、调度状态、报告索引全部存进 `storageDomain`（`~/.dsh/storages/ddi_automation.json`），工作区只留运行产物与报告正文
- 删除「流水线根」概念：不再有插件级固定数据根，也不会再出现任务往工作区外找根目录、撞沙箱
- 修复 domain 读取：宿主用 `table(name)` 暴露表，此前按 `tables.runs` 取值恒为空，运行记录、波次、调度状态全部读不到
- 调度水位改为显式迁移工具 `ddi_scheduler_migrate`（默认预览、`apply: true` 才写），取消启动自动导入

### 任务页：运行中的行带「取消运行」与「详情」

- 按 CapGen 源码对齐：品牌色淡底 + 14px 圆角、状态徽标 → 任务名 → 相对时间 → 右对齐按钮
- 修复取消按钮点不动：会话 id 从运行记录补齐
- 新增相对时间「刚刚 / N 分钟前 / N 小时前 / N 天前」

### 提示词：清理旧流水线根残留

- 旧任务 `context` 里的「流水线根目录：<旧路径>」改写为「工作区：<工作区路径>」
- 旧运行日、run_id、`runs/` 与 `reports/` 下的日期改写为本轮值
- 提示词预览与真实运行同源（`promptFor` 注入 `workspacePathFor`）

### 约定

- 持久化数据只能通过 `storageDomain` 接口读写，禁止直接改 `~/.dsh/storages/*.json`（有架构测试守）
- GitHub 操作走插件工具，不用 `gh` 命令行

### 验证

- 611 项测试通过
- 宿主兼容 8/8，打包 204 文件 0 违禁，评分 111/111
- 深色模式实测：运行中行样式与按钮均正常



### 调整：运行中任务行按 CapGen 的实现重做

之前是自己拼的样式，与 CapGen 不一致。现在按它的源码（`automation/client.src.cjs`）对齐：

- 容器：品牌色 7% 淡底 + 30% 描边、14px 圆角、12px 14px 内边距，不再用警告色边框——运行中是正常状态，不是异常
- 行结构：状态徽标（脉冲点 + 运行中）→ 任务名（可点进详情）→ 相对时间 → 右侧按钮
- 按钮用 `margin-left: auto` 贴右边，标题过长时截断不挤压按钮
- 相对时间新增「刚刚 / N 分钟前 / N 小时前 / N 天前」

### 验证

- 611 项测试通过，兼容 8/8，打包 204 文件 0 违禁，评分 111/111
- 深色模式实测：圆角 14px、内边距 12px 14px、间距 10px、标题 13px/500 白色、两个按钮均可点

## [0.37.3] - 2026-12-09

### 新增：任务页运行中的行加「取消运行」与「详情」

原来只有一条提示文字，告诉你有任务在跑，却没有任何操作入口。现在每个运行中的任务单独一行，右侧带两个按钮：

- **取消运行**：调用与运行页相同的 `/run/cancel`，二次确认后生效
- **详情**：直接打开该任务的详情页，不是跳到运行列表

样式沿用插件既有的按钮与卡片体系，深色模式下红框危险态与普通态区分清楚。

### 修复：取消按钮点不动

任务行里的会话 id 一直是空的——宿主给的投递记录不含 `targetSessionId`，而取消运行必须靠它。现在从运行记录里补齐，按钮不再禁用。

### 验证

- 611 项测试通过，兼容 8/8，打包 204 文件 0 违禁，评分 111/111
- 深色模式截图确认：两个按钮渲染正常、可点击；「详情」能打开任务详情页

## [0.37.2] - 2026-12-09

### 修复：提示词里残留「流水线根目录」与过期运行引用

任务存储的 `context` 是旧版本保存的历史快照，内含「流水线根目录：<旧路径>」、旧运行日与旧 run_id。改写逻辑只替换路径、不改标签，于是提示词出现「流水线根目录：<工作区路径>」，自相矛盾；旧日期还会让新运行写进昨天的目录。

- 标签统一改写为「工作区：」，与路径语义一致
- 运行日、run_id、`runs/` 与 `reports/` 下的日期一律改写为本轮值
- 角色行去掉「先发现流水线根」，改为「一律用会话工作区内的相对路径」

### 修复：提示词预览与真实运行不一致

`promptFor` 没有拿到任务工作区路径，预览保留旧路径，而真实运行指向工作区。现注入 `workspacePathFor`，预览与运行同源。

### 验证

- 609 项测试通过（新增 3 项守住标签改写、过期引用改写）
- 真实实例 `/task/prompt` 预览：无旧标签、无旧路径、无旧日期，工作区路径正确
- 宿主兼容 8/8，打包 202 文件 0 违禁，评分 111/111

## [0.37.1] - 2026-12-09

### 修复：运行记录与调度状态读不到 domain 数据

宿主 `storageDomain` 通过 `table(name)` 方法访问表，没有 `tables` 属性。插件按 `tables.runs` 取值恒为 undefined，导致运行记录、波次、调度状态全部读空——文件里有 40 条记录，页面显示 0。

- 统一改用 `table(name)`，并兼容本地 JSON 兜底的 `tables` 结构
- 运行记录、波次、调度状态读取前先等 domain 打开，避免首个请求读到空表
- 波次与调度状态改从 domain 读（波次在 run 记录内，调度状态在 scheduler 表）

### 修复：报告校验与运行详情接口

报告校验改用索引里的真实日期键；运行详情按 sessionId/taskId 解析。

### 重构：页面存储拆成独立模块

`service/page-storage.ts` 承载任务表、运行记录、报告索引的读写，`context.ts` 只做服务组装，回到 600 行以内。

### 验证

- 606 项测试通过
- 端到端实体操作 28 项全通过（任务增删改、模板转换、报告读写、运行记录、看板聚合、调度状态）
- 重启后持久化 4 项全通过
- 宿主兼容 8/8，打包 202 文件 0 违禁，评分 111/111

## [0.37.0] - 2026-12-09

### 重构：插件存储改为宿主 storageDomain（对齐 CapGen）

按 CapGen 的 `capital_automation` 模式重做数据层：插件自己的记录全部存进宿主 `storageDomain`（落在 `~/.dsh/storages/ddi_automation.json`），任务工作区只放运行产生的临时文件与报告正文。

- 任务表、运行记录、调度状态从流水线根目录迁入 domain；旧的 `tasks.json` 只作为一次性升级来源，配置里显式指定才读取。
- 报告正文仍留在任务工作区（CapGen 同样如此），插件在 domain 里维护报告索引：看板与报告页读索引，打开时按索引记录的 workspace 路径取正文，不再跨工作区扫描。
- 删除「流水线根」概念，不再有插件级的固定数据根；`DDI_PIPELINE_ROOT` 只作为旧数据迁移来源保留。
- 移除运行结束后的跨目录产物复制：运行写在哪，哪就是最终位置。

### 修复：任务配置切换页签回退（v0.36.1 起）

任务详情按 id 从最新列表解析行，快照只作为未添加模板的回落。

### 新增：存储原则写进 AGENTS.md

仓库约定明确为「插件记录进 storageDomain，运行产物留在工作区」，按是否跨运行查询来划分，避免把工作区当数据库、也避免把报告正文搬进 domain。

## [0.36.2] - 2026-12-09

### 变更：自定义模板「每日 AI 新闻推送」转为内置模板「每日AI新闻」

原先是运行期自定义模板（`templates/ai-news-push.json`），只在本地任务目录里存在，换机器或重装就没了。现改为随插件发布的内置模板 `automation/templates/dti-ai-news.md`，id 为 `dti-ai-news`，标题「每日AI新闻」。

已有任务 `ddi_builtin_ai-news-push` 改绑到新内置 id，保留工作区选择与 09:00 定时。原先存在 `overrides` 里的指令是模板正文的副本，随绑定变更一并清掉，任务重新跟随定义——这样以后改模板能真正到达这个任务。

运行期的 `ai-news-push.json` 已移除，避免同一个模板出现两份。

### 变更：数字孪生日报模板调整

`dti-daily-news` 升到版本 4：描述精简为「每天生成 15-25 条数字孪生、物理 AI 与世界模型情报」，触发时间由 08:00 提前到 07:50。已有任务下次运行即按新时间，无需手动同步——`resolveTask` 优先取定义里的触发器。

## [0.36.1] - 2026-12-09

### 修复：任务配置切换页签后显示回退到修改前

任务详情把打开时的整行快照存进 `open`，自动保存只触发列表刷新，那份副本不会更新。配置页签卸载后切回来，表单用旧快照重新初始化，于是显示回退到修改前的值——而数据其实已经写入成功。现在详情页按 `open.id` 从当前 `/tasks` 结果里解析最新行，快照只作为「尚未添加的模板」的回落。

实测：改标题、描述、四个限额字段，切到概览/运行记录/通知中心再切回，值均保持；防抖窗口内立即切页签也不丢。

## [0.36.0] - 2026-12-09

### 修复：运行列表的分页被扫描上限截断

`runs.list` 先按 `maxRuns = 40` 从磁盘读一批运行记录，再对这批记录做游标分页。结果「加载更多」永远到不了第 41 条：实测磁盘有 41 条运行，接口只返回 40，`hasMore` 恒为 false，分类计数也少算了一条失败。CapGen 的 `listRunsPage` 读 2 000 条再分页，这里对齐为扫描上限 2 000，并把字段改名为 `runScanLimit`，避免再被当成页大小。

### 修复：报告列表同样先截断再分页

`reports.list` 先 `slice(0, maxReports)`（默认 60）再分页，报告数超过 60 时「加载更多」同样断路。现按完整过滤结果分页。`maxReports` 与 `maxRuns` 都已无消费方，从 `PageContext` 与页面 `Config` 移除。

### 修复：无效游标静默回到第一页，追加时会重复整页

`pageByCursor` 遇到不存在的游标时从顶部重来，但调用方是「追加」语义，会把第一页再拼一次，出现整页重复。现返回 `invalidCursor` 标记；客户端在追加场景改用替换而非拼接。CapGen 对同一情况抛 `invalid_cursor`。

### 修复：加载更多没有并发守卫

`usePagedList.loadMore` 只看游标是否为空，连点两次会在第一次响应回来前用同一游标再发一次，两页内容都会 append。现在用 ref 守卫单次追加，并把 `loadingMore` 传给 `Pager`：请求期间按钮禁用并显示「加载中…」。

### 修复：看板预热与列表用了不同的缓存键

`90-app.js` 请求 `/reports?days=X&offset=0&limit=20`，列表用的却是 `/reports?days=X&limit=20`；`startWarm` 预热的又是 `/reports?limit=12`。三个键互相不命中，看板首屏因此对同一页发两次请求。现统一为列表实际使用的键，实测看板报告请求由 2 条重复降为 1 条预热 + 1 次重校验。

### 修复：`runs.history` 的总数是切片后的长度

`total` 取的是 `items.length`（已经按 limit 切过），匹配 200 条也只显示 20。现取匹配总数。

## [0.35.0] - 2026-12-09

### 修复：同步模板与休眠会丢掉工作区选择

`syncTemplate` 与 `hibernate` 直接清空整份 overrides，用户选的工作区随之丢失，任务回落到 profile 默认工作区。CapGen 的迁移逻辑对 workspace 有明确例外（「工作区选择是真实意图，即使它等于默认值」）。现两者都保留 `workspace` / `workspaceTitle`，其余字段照旧回落到定义。

### 修复：复制任务丢失背景段与落盘路径

`copyAsMine` 只搬运 category / title / description / instruction 等字段，`context`（执行脚手架）与 `output`（报告落盘路径）没带过去。副本没有定义可以回落，这两项一丢就是永久丢失：提示词缺背景段，报告也没有声明目的地。现已随副本一并复制。

### 修复：从模板直接复制丢 output 与 dayOfMonth

`tasks.copyByTemplate` 构造自定义任务时同样漏了 `output`，月报还漏了 `dayOfMonth`，副本会固定到每月 1 日。两处补齐。

### 修复：JSON 模板不读 output 与 version

`listTemplates` 的 JSON 分支没有读 `output` 与 `version`，同样声明了却拿不到值。现两个字段与 Markdown 模板一致解析。

### 修复：月报排期文案写死「每月 1 日」

`describeCadence` 对 monthly 恒返回「每月 1 日」，即使模板声明 15 日或月末。现按 `dayOfMonth` 渲染，`last` 显示为「每月月末」。

### 清理：`ddi_task_create` 的死参数与 `buildTemplateVars`

`ddi_task_create` 仍声明 `date` / `runId` / `week` / `month` 四个参数，但指令已改为静态、占位符在拼装时渲染，这四个参数不再有任何作用；工具描述还称其为「首次运行日期」，调用方无法察觉。现移除参数与对应词条。`PageContext.buildTemplateVars` 已无调用方，一并删除。

## [0.34.0] - 2026-12-09

### 新增：多领域内置模板（政策 / 科技 / 医疗健康）

在数字孪生领域三套模板之外，新增政策、科技、医疗健康三个领域各一套日/周/月模板，共 9 个新模板（内置模板由 3 增至 12）。模板 frontmatter 新增 `domain` 字段；`report-contract` 增加 `DOMAIN_CATEGORIES`（每个领域一套日报条目分类）及 `categoriesForDomain` / `domainOfReportFile`；日报分类覆盖规则由「四类全覆盖」放宽为「至少覆盖 3 类」，`reports.verify` 按报告文件名的领域选择分类。数字孪生三模板与其四类分类保持不变。

### 修复：模板指令被拼接后的提示词污染

模板的 `instruction` 原先取自 Markdown 正文，而正文装的是插件编排脚手架（运行头、`run_id`、流水线根目录、四波分工）。用户打开模板看到的是运行记录而不是自己的指令，且 `prompt-builder` 会再生成一遍同样的运行头，提示词出现两遍。现按 CapGen 的分层修正：`instruction` 取 frontmatter 里作者写的指令，正文作为 `body` 进入「核验上下文（数据，不是指令）」背景段。涉及页面模板目录、调度器定义装配、`ddi_template_preview`、`ddi_task_create`、从模板建任务五条路径。

### 修复：任务分类配色只有四色，七个分类互相撞色

图标与分类标签原先映射到四个语义色，周报/研究/复盘同为绿、月度/监控同为橙。现按 CapGen 的 tone 表为七个分类各配一组渐变（`--ddi-cat-<分类>-a/b`）与标签色（`-text`），深色界面单独提亮。颜色集中在 token 层，规则只引用变量；架构守卫相应收紧为「token 层之外不得出现 hex」。

### 修复：模板卡图标恒为蓝色

模板卡读 `tpl.cadence`，而服务端行没有这个字段，取值永远 `undefined` 并回退 `daily`。改为与任务行同一个 `taskCategory()`。同时服务端把 `category` 填成了中文标签（「日报」），不在任务模型白名单内会静默回退 `research`，一并改为分类键。

### 修复：周号算成「当月第几周」

`ceil((日 + 3) / 7)` 是当月第几周，2026-12-09 得到 `W02`（应为 `W50`），跨月重号；跨年时 2027-01-01 会得到 `2027-W01`，而 ISO 周应归入 `2026-W53`。三处调用统一到 `isoWeekToken`，按 ISO 周周年输出。

### 修复：落盘路径存在两份定义

模板 frontmatter 的 `output` 解析后无人读取，正文里又手写一遍，两处必然漂移。现 `output` 进入任务模型，由 `prompt-builder` 渲染为「报告落盘（逐字使用）」一行，正文不再重复。

### 修复：月报 `dayOfMonth` 在定义装配时丢失

两处 definitions 只传了 cadence/time/timeZone/weekdays，月报靠 `normalizeTrigger` 的默认值 1 兜底。现 `TemplateRow` 与 `Template` 均带 `dayOfMonth`，定义装配一并传递。

### 修复：模板定义升级后已有任务不跟随

`Template` 接口没有 `version`，`definitionVersionOf` 恒返回 1；且写入时把整份定义存进 overrides，模板修订永远传不到任务。现补齐版本字段；写入时只存真正改过的字段；读取时按版本比对，把与当前定义相同的字段从 overrides 移除（`context` 归插件所有，一律清理）。

### 优化：模板正文精简

正文删去与预设、`prompt-builder` 重复的采集窗口细则、四波分工、Lead 纪律与飞书命令块，只保留采集窗口一句；落盘路径交给 `output`。模板提示词总长由 2144 字降至 1872 字，无重复段。

### 修复：`context` 无法通过 patch 写入

`buildStoredPatch` 的字段白名单缺 `context`，模板正文经 patch 路径会被静默丢弃；`resolveTask` 也只从行顶层读 `context`，overrides 里的值无人读取。两处一并修正。

## [0.33.0] - 2026-12-09

### 改名：DTi 情报站 → DTi 新闻情报站

插件中文显示名统一为「DTi 新闻情报站」。**保持不变**：npm 包名 `@alpar/dsh-dti-intel`、预设 id `dsh-dti-intel`、模板 ID `dti-` 前缀、英文名 `DTi Intelligence`。覆盖范围：README、AGENTS/CONTRIBUTING/RUBRIC、locale 词条、config-ui 词条表、预设人设与技能描述、插件页侧栏标题与页面标题，以及相关测试守卫。

### 修改：任务指令输入框改用 CapGen 的 PlainTextEditor 组件

任务配置页的「任务指令」原先只是给原生 `<textarea>` 套 promptbox 样式；现按 CapGen 源码移植 `PlainTextEditor` 组件（contenteditable：占位经 `:empty:before`、纯文本粘贴、受控同步、`maxLength` 截断、禁用态），配合 `.ddi-promptbox` 圆角描边外壳一起引用。测试改为断言「用上 PlainTextEditor 组件且为 contenteditable」；全量 597 测试 + compat/pack/rubric 全绿，独立实例确认编辑器为 DIV/contenteditable/role=textbox。

### 文档：更新建模板指引与样例（对齐新模型）

重写 `ddi-task-template` 技能与 `CONTRIBUTING §6`：讲清「简介 vs 指令」两字段语义；JSON 模板 `summary`=简介、`prompt`=指令；Markdown 模板正文（body）=完整指令；运行期占位符拼装时渲染、不落库；模板不再声明 roles/波次。补充「每日 AI 新闻推送」JSON 样例，移除旧的六角色/波次表与 `roles[i] is missing id` 等过时条目。

### 清理：删除重构后遗留的死样式

删除 client 样式里无任何引用的规则组：`ddi-title-with-icon`、`ddi-md*`、`ddi-pre`、`ddi-spinner`、`ddi-static*`、`ddi-inline-*`、`ddi-trigger-grid`、`ddi-schedule-row`、`ddi-run-mini*`（含其 `:first-child`/`[data-status]` 变体），并从响应式媒体查询里移除失效的 `.ddi-schedule-row` 选择器。全量 597 测试 + compat/pack/rubric 全绿，独立实例截图确认任务/看板渲染无异常。

### 清理：去掉模板里误导的 roles/波次元数据

内置情报模板不再声明 roles/波次。协作实际由主 Agent 用预设 `subagent_ddi_*` 工具按 `ddi-orchestration` 波次自行驱动，runner 只等整棵子代理树（即 CapGen 的「主 Agent + 子代理」模型）；模板里的 roles 只在无 sessionController 的 headless 兜底才被 createLauncher 使用。删掉 3 个 Markdown 模板的 `roles:` 块，同步 `ddi-task-template` 技能，测试改为「内置模板不声明波次 + 用内联 fixture 仍验证 runner 波次能力」。运行引擎未改。

### 优化：精简运行提示词里的非 CapGen 增补

`buildRunPrompt` 去掉提示词里的「模式」展示行，把「报告标题（H2）」两行合并为一行，并把「验收分工」四行收敛为一行。配置里的运行模式设置（task.mode）与推送授权闸门、H2 标题、工作区、运行预算、角色与技能绑定等功能项均保留。全量 597 测试 + compat/pack/rubric 全绿。

### 优化：模板/任务统一为 description 短描述 + 完整 instruction（对齐 CapGen）

Markdown 富模板的运行时占位符（`date`/`runId`/`pipelineRoot` 等）改为在**拼装提示词时**渲染，不再烘死进存储的指令。JSON 模板为 description=summary、instruction=prompt。

> 注：本条最初把 body 当作完整 instruction 并取消背景段。该做法在 0.34.0 被推翻——body 是插件编排脚手架，混进指令会让提示词出现两遍运行头。现为 instruction（作者写的指令）+ body（背景段）两层，详见 0.34.0。

### 修复：JSON 模板把「简介」当成指令、指令被塞进背景

对照 CapGen 源码（模板与任务都只有 `description` 短描述 + `instruction` 可执行指令，运行期由 `buildRunPrompt` 拼装，没有 summary/prompt 双层）：JSON 模板添加为任务时，`instruction` 误取了 `summary`（简介），而模板的 `prompt`（真正指令）被塞进 `context` 背景段。现改为——`description = summary`（简介），`instruction = prompt`（指令），JSON 模板不再产生背景 context；任务说明/指令与 CapGen 一致，运行提示词里指令位于「任务指令（唯一可执行指令）」而非「核验上下文」。顺带把「每日 AI 新闻推送」模板的简介改为一句短描述、指令回归用户原话。新增测试锁定该映射。

### 修复：任务列表类型图标与分类标签配色不统一

任务图标按 `task.category` 取色时，研究类落到 `--ddi-brand` 渲染成近黑瓦片；分类标签又用另一套 `.ddi-cat-<类>` 配色，和图标瓦片对不上（研究是绿标签配黑图标，最明显）。现统一为一套分类色：图标瓦片与分类标签共用同一个 `--cat` 变量（图标用它作渐变基底，标签取同色淡底 + 同色文字），图标也按任务分类取型；研究类改用绿色，不再近黑。任务列表保留分类标签（文案走 `categories` 定义），任务详情头部同步。移除旧的 `--kind-a`/`--kind-b` 与单独的类别胶囊配色，新增测试锁定「标签与图标同色、research 非 brand」。

### 修复：JSON 模板的排程时间在模板目录里丢失

`listTemplates` 的 JSON 分支只把已解析的 `timing` 挂到行上，没有回填 `cadence`/`time`/`weekdays`；而模板目录与任务定义读的正是这三个字段，不是 `timing`。结果：只声明 `cadence`+`time` 的 JSON 模板（如「每天 09:00」）在模板列表里退化成默认 08:00，卡片显示与实际排程对不上。现按解析出的 timing 回填这三个字段，JSON 模板的显示时间与创建出的任务排程一致。新增 daily 与 weekly 两种 JSON 模板的回归用例。

### 修复：周报主题主内容被引用块包裹

周度研究的五个主题把主内容写成了裸 `>` 引用块（无「结论先行」前缀），渲染器按位置把它们降级成中性灰线引用——主题的核心判断读起来像引文。两层修复：

- 渲染器兜底：紧跟主题标题、落在第一个标签型 H4 之前的裸引用，判定为主题主内容（topic-lead），按缩进正文渲染；标签型 H4 之后的无前缀引用仍按普通引用处理。
- 存量修正：2026-W50 周报的 5 处主内容引用块已改为普通段落（全篇结论引用块保留）。

全部报告 HTML 已随渲染器更新批量重新生成（node scripts/regen-report-html.mjs）。

### 清理：客户端死词条与重复定义、服务端死导出

全面复查两类问题——「只被读取、从未定义」（briefKind 类）与「定义了、从未被引用」：

- **删除 46 组死词条**（中英各一）：`tabTasks`、`tabLogs`、`colTitle`、`colItems`、`reportPreview`、`closePreview`、`noRunYet`、`heatmapHint`、`heatmapEmpty`、`added`、`addFailed`、`toggleFailed`、`finishedAt`、`roleCount`、`waveCount`、`delivery`、`deliverySent`、`deliveryFailed`、`versionLabel`、`categoryFixed`、`copyFailed`、`copied`、`hibernated`、`hibernateFailed`、`invalidLimitRange`、`notTimed`、`taskFilter`、`tasksTitle`、`relHours`、`newTaskHint`、`close`、`reset`、`lastRun`、`newFromTemplate`、`deliveryStarted`、`deliveryFinished`、`runId`、`sessionId`、`startedAt`、`errorCount`、`message`、`today`、`templates`、`active`、`saving`、`saved`。多为运行详情与技术信息区重构后的遗留。
- **清理 9 组重复定义**：`notices`、`taskPrompt`、`workspace`、`notAdded`、`followDefault`、`tasksHint`、`newTask`、`autoMode`、`status` 在 zh 或 en 里定义两次，后值静默覆盖前值。保留生效值，esbuild 重复 key 警告清零。zh/en 词表对齐在 248 键。
- **服务端删除 10 个死导出**：`paths.ts` 的 `pluginRoot`/`isPipelinePath`、`template-engine.ts` 的 `nextStart`（与 `NextStart` 接口，`CONTRIBUTING` 的导出列举同步更新）、`dedup.ts` 的 `PartitionResult`、`role-guard.ts` 的 `DdiRolePresetId`、`runner.ts` 的 `TaskRoleInput`/`RunnerTaskInput`、`scheduler.ts` 的 `SchedulerTask`、`service/tasks.ts` 的 `TaskRowResult`。`DAILY_CATEGORIES` 保留导出——`report-style-prompt` 测试引用它。
- CSS 复查结论：`ddi-btn`/`ddi-btn-sm`/`ddi-btn-primary` 无规则是有意设计（宿主 `UiButton` 变体的语义标记），`ddi-*-skeleton` 容器类同；无死样式。

### 修复与优化：报告类型中文标签、月报排版、报告阅读体验

**报告类型标签**：看板报告列表的类型徽标（日报/周报/月度/研究…）一直显示英文原值。上轮清理死词条时删掉了 `briefKind`，但漏了 `40-board.js` 这个动态读取点。现改回现役的 `categories` 词条，与任务列表共用同一套分类词典。

**月报排版**：月度深潜的次级内容曾全部堆叠——每个 H4（趋势1、转折点2、上期 T1…）都按日报条目小节渲染成 12px 灰色小标签，其下长段落挤进小字紧排区块。渲染器现在区分两种 H4：

- 内容型 H4（趋势/转折点/上期判断等）渲染为真小节标题（15px 深色），其下正文按条目主内容排版。
- 标签型 H4（事件链/影响判断/反例与不确定性/观察指标）保持安静的小节标签。writer 把这些小节写成段落前缀（「影响判断（置信度 medium）：…」）时，渲染器自动升格为同样的标签+次级区块，两种写法观感一致。

**阅读体验**（渲染器统一处理，配合下方批量重生成落到全部存量报告）：

- writer 用 `**` 加粗的关键数字与结论以强调色高亮，不再是同色加粗。
- 正文段首统一缩进两字（2em），符合中文报告惯例；引用块、列表不受影响。
- 次级段落行距放宽至 1.7、段间距加大，长段落不再糊在一起。
- 正文行长限制在 60rem（约 960px），全屏阅读不再出现超长行。

格式规则仍只在 `report-contract.ts` 一处定义：新增 `SECTION_LABELS`、`isSectionLabel`、`splitSectionPrefix`，渲染器与写作技能（`ddi-report-templates`）同步取值。

**存量报告批量重生成**：页面在打开报告时按 md 重渲染并覆盖同名 `.html`，但没人点开的报告会一直留着旧渲染产物（飞书推送与本地浏览器直接打开文件时不经过页面路由）。新增 `scripts/regen-report-html.mjs`（`node scripts/regen-report-html.mjs [--root <pipelineRoot>]`）一次性把流水线目录里全部日期报告的 `.html` 用当前渲染器重写；渲染器或样式改动后跑一遍即可。已装 profile 通过软链共享本仓 `lib/`，`npm run build` 后重启宿主进程即加载新渲染器。

### 修复：宿主未就绪时会白白消耗一个调度点

调度点改为先声明后执行之后，出现一个新的时序问题：开机后的首个 tick 可能在 `sessionController` 就绪前触发。

运行会失败，而调度点已经被占用，于是这一个计划时刻永久丢失——不会再重试。

- 新增就绪门 `isReady`，在占用调度点**之前**判断；未就绪则跳过且不占用，下一 tick 自然重试。
- 装配层用 `ctx.get('sessionController')` 是否可解析作为判据。
- 顺带把调度点身份的两个纯函数拆到 `occurrence.ts`，调度器回到 600 行预算内。

### 清理：重构遗留的死样式与死文案

触发器换成宿主 `Menu` 之后，原来那套日期按钮样式没人用了；弹框统一之后，也积了一批不再引用的词条。

- 删除 `.ddi-days`、`.ddi-day`、`.ddi-day-on` 三条样式与对应的 `:focus-visible` 选择器。
- 删除 20 组（中英各一）未引用词条：`tabList`、`refresh`、`colDate`、`logsEmpty`、`noPreview`、`logFiles`、`updatedAt`、`heatmapRange`、`weekdayShort`、`legend`、`templateLimitsNote`、`runHistory`、`templateHint`、`noTemplates`、`save`、`notifySectionOld`、`briefKind`、`runDetail`、`stateAll`、`tasksEmptyOrTemplate`。
- 保留仍被动态引用的键：`categories`、`state`、`heatWeekdays`。

客户端源码因此少了约 50 行。

### 优化：任务列表与任务详情运行列表分页

**任务列表**：目录仍整份读取（筛选计数与批量选择需要全量），但一次只画 20 行，底部「加载更多」每次再加 20。筛选、搜索、排序变化时回到第一页。

**任务详情的运行列表**：原先直接取第一页 40 条，历史一长就看不到更早的。改用与运行页同一个 `usePagedList`（每页 20），底部显示「已显示 / 总数」与「加载更多」。

两处分页取向不同是有意的：运行历史可能很长，走服务端分页；任务目录要支撑计数与筛选，走客户端分页。

### 修复与优化：多语言覆盖、报告列表缓存

**多语言**：日程标题与星期原先写死中文，英文界面会冒出「每周一」「每月 3 日」。

- `scheduleHeadline` 改为走词条（`freqDaily`/`freqWeekly`/`freqMonthly`/`freqOnce` 与 `dayOfMonth*`）。
- 星期字母与全名新增 `weekdayLetters`/`weekdayNames` 词条，触发器菜单与日程标题都用它；分隔符用 `listSep`（中文「、」，英文「, 」）。
- 修正上一轮清理的误伤：`weekdayShort` 仍被 `COPY[locale()].weekdayShort` 动态读取，已恢复；此前它缺失会让运行历史提示丢掉星期。
- 日历月份兜底不再拼「月」。

**报告列表**：原先每次请求都整篇读取并解析所有报告（O(N) 全文读）。改为按文件 mtime 与 size 缓存标题、条目数、摘要，未变则直接复用。17 份报告下 1.97ms → 0.129ms，且只做 stat。

报告派生函数与缓存拆到 `report-derived.ts`，`reports.ts` 回到预算内并保持原有导出。

### 重构：几处分页统一为一套

原先三种做法并存：运行与报告用 offset/limit，任务列表用自写的 `shown` 切片，翻页条在四个文件里各写一遍。

- 服务端新增 `server/paging.ts`：`parsePaging` 读 `before`/`limit`，`pageByCursor` 切片并给出 `nextBefore`。运行与报告列表都走它。
- 分页改为**游标**：`before` 是客户端已持有的最后一行 id。新记录从顶部插入时窗口不平移，下一页不会重复一行。offset 做不到这一点。
- 客户端 `usePagedList` 改为游标（`before`/`nextBefore`），首屏之后的每次加载都带游标。
- 新增共用组件 `Pager`，运行页、报告页、任务详情运行列表、任务列表四处统一用它。
- 任务列表仍是全量取数后前端分页（筛选计数与批量选择要全量），但翻页条与其他列表同款。

未知游标回退首屏，不返回空列表。

### 重构：改用宿主 Modal 与 Switch，去掉自造控件

CapGen 的 `Modal`、`Switch` 都取自 `@deepseek-ai/dsh-client-ui-primitives`，我们此前是自写。

- 新建任务弹框改用宿主 `Modal`：遮罩、portal、焦点捕获、Escape 关闭都由原语负责，不再自己拼 backdrop 与标题栏。
- 任务配置页与弹框的通知开关改用宿主 `Switch`（`checked`/`onChange`/`label`/`disabled`）。
- 类型筛选的箭头与搜索图标改用宿主 `IconChevronDownOutlineRegular`、`IconSearchOutlineRegular`。
- 删除随之变死的样式：`.ddi-modal-backdrop`、`.ddi-modal`、`.ddi-modal-head`，以及整套 `.ddi-switch-*`。
- 新增 `close` 词条供弹框关闭按钮使用。

客户端源码减少约 20 行，产物少 19 行。

### 修复：界面里剩下的中文硬编码

客户端原先直接显示服务端拼好的中文串（日程摘要、看板提示、模板分类）。英文界面因此会冒出中文。

- 日程摘要改由客户端按结构化字段拼（`scheduleLine`），任务行、概览卡、模板卡三处统一。
- 看板提示按 `kind` 在客户端出文案（结束/失败/成功/暂停/长期未跑），服务端只补 `errorCount`、`hours` 两个数字字段。
- 模板卡图标与分类按 `cadence` 走，不再依赖服务端中文分类；此前图标键传的是中文，本会落到兜底。
- 复制任务的「（副本）」后缀由前端按语言传入，服务端收 `copySuffix`。
- 报告不存在的 404 页改为中英并列。
- 新增守卫测试：客户端除词条文件外不得出现中文字面量（仅放行日历提示的 zh 分支）。

仍未改为多语的是服务端生成的两类字符串：运行诊断信息（需按运行记录语言）、飞书推送文本（渠道本身中文）。

### 优化：运行诊断信息按错误码出文案

运行记录里的诊断信息（无产物、无回合结束、重启后未知、按终态收口、调度点跳过）此前只有中文。

- 客户端按 `code` 出文案，不再直接显示服务端中文句；工具类失败保留技术原文，因为它要点名出错的命令或路径。
- `recovered_after_restart` 补 `status` 字段，页面可把「按哪个终态收口」写进句子里。
- 服务端中文保留作 API 兜底，不经本界面渲染。

### 优化：任务列表不再携带组装后的提示词

列表每行都带一份组装后的完整提示词（含契约段落），占响应当量的大头，而列表界面从不显示它。

- 行数据去掉 `prompt`，保留 `instruction`（列表搜索与配置表单都要用）。
- 配置表单改为从 `instruction` 起稿；组装后的预览仍走 `/tasks/prompt`。
- 服务端把 `instruction` 的取值加回退（instruction → prompt → summary → title），兼容早期只写 prompt 的任务。

实测 3 个任务：响应 11969 字节 → 3701 字节，减少约 69%。

### 优化：运行历史解析加缓存

看板一次请求会把 `runs.jsonl` 读三遍（窗口、任务行、健康度），每次都要切分并解析整份文件。

- `readRunHistory` 按文件 mtime 与 size 缓存解析结果，未变直接复用并只做切片。
- 缓存上限 8 个文件，超出即清空，避免长驻进程无限增长。

实测看板稳定态：约 4.8ms → 0.55ms。追加新运行会改变 size/mtime，缓存自动失效。

### 重构：按钮与标签改用宿主组件

页面原先自写 `ddi-btn` / `ddi-pill`，与宿主设计系统两套样式。改为宿主 `Button` 与 `Tag`。

- 新增 `UiButton` 包装：调用点仍写「主操作/危险/小号」，由它映射到宿主 `variant=primary|outline|ghost` 与 `size=sm`。
- 新增 `Pill` 包装：把 `ddi-pill-ok|warn|err` 映射到 `Tag tone=success|warning|danger|neutral`。
- 23 处按钮、5 处静态标签改为宿主组件；可交互的问题胶囊保留自写元素（它要点开浮层，不是标签）。
- 删除 `.ddi-btn`、`.ddi-btn-sm`、`.ddi-btn-primary` 与旧标签配色规则；保留 `.ddi-btn-danger`（宿主无危险变体，仅保留红色文字）。
- 提示行左边色选择器从 `.ddi-pill-*` 改为 `[data-tone=...]`，否则换 Tag 后丢色。

**弹框外壳仍自写**：实测宿主 `Modal` 在插件页的 iframe 里渲染成整屏白板，不是居中弹框。保留原 `ddi-modal` 外壳，内部按钮与开关仍用宿主组件。

截图验证：看板、任务列表、新建弹框、运行列表四处实际渲染正常。

## [0.32.0] - 2026-12-08

### 重构：模板与任务合并为一套数据与界面

原先模板目录读 markdown 文件（`TemplateRow`），任务读记录（`PageTaskRow`），两套形状导致两个详情组件。改为对齐 CapGen：模板就是 `builtin` 且 `state === 'dormant'` 的任务记录。

- 数据层：新增 `listTemplates()` 与幂等 `ensureDormant()`。启动或首次读模板时，为每个内置定义补一条 dormant 记录；已存在的行（任意状态）不动，用户编辑与启用状态保留。
- 内置记录只存 `state`、`overrides`、`definitionVersion`，不存定义快照。解析时由 `resolveTask` 用「代码定义 + 覆盖层」合并，出厂指令修正能到达休眠或重置过的任务。
- `/templates` 改从 dormant 记录取，返回 task 形状的行。删除按标题相减的旧逻辑。
- 新增 `action: 'activate'`：添加模板即把同一条 dormant 记录置为 active，不再新建记录。
- 界面：`TaskDetail` 支持休眠态（显示「未添加」，头部只留「添加」）。删除 `TemplateDetail` 与它那份内联配置表单，模板卡片直接打开 `TaskDetail`，配置复用 `TaskConfigForm`（休眠记录也有 id，自动保存写得进 `overrides`）。
- 休眠态的运行与通知页显示空态，不显示假数据。

验证：模板态保存编辑、激活后转任务且保留编辑、休眠后回模板区并回到出厂定义，循环通过。

### 修复：模板态显示的是运行提示，不是任务指令

模板正文里有 `{{date}}`、`{{runId}}`、`{{pipelineRoot}}`。后端把渲染后的正文当成了 `instruction`，于是模板态的任务指令显示成「运行日：2026-12-08、run_id：…、流水线根目录：…」，和「未添加」的状态对不上。

- `instruction` 改为取模板作者的指令（`row.instruction`），不再渲染正文。
- 「添加」改走 `/task/from-template`，由服务端把正文渲染成执行上下文写进 `context`。之前新增的 `activate` 动作会丢掉这段上下文，已移除。
- 结果：模板态显示作者指令，添加后指令不变、正文作为上下文仍在。

### 已知问题：执行上下文里的日期是创建时渲染的

`context` 在创建时渲染一次，之后每次运行复用。日更任务跑第二天起，上下文里的「运行日」仍是创建那天。属既有问题，本次未改，修法是改为运行时渲染。

### 重构：触发器卡改为行内布局 + 自定义选择器

对齐 CapGen 配置页的触发器形态。原先三列栅格 + 原生 select，做不到多选和二级菜单。

- 复用宿主 `Menu` 原语（CapGen 用的同一个）：二级菜单、多选、外点关闭、Esc 都由它负责，不再手写浮层。
- 两行布局，label 与控件同行。上行放频率（带星期或日期）与时间，下行放时区；频率与星期/日期共用一个固定宽度父容器，切换频率时不会跳动。
- 日期改为 **1 号 / 月中 / 月末 / 自定义**，自定义展开 1–31 的二级菜单；选自定义日子时该行高亮。
- 星期改为 **工作日 / 周末 / 周一–周日** 多选，七个全选显示「每天」，不允许清空。
- 未实现「仅交易日」——本插件没有交易日历能力。
- `Menu` 的 `items`/`selectedIds`/`submenu` 契约从宿主产物核对过，选项形状在本地映射。

未改：新建任务弹窗仍是紧凑的原生控件，与配置页暂时两套。

### 修复：配置卡关闭时丢弃未保存的改动

插件配置卡按字段防抖自动保存，但卸载时只清掉了定时器，没把待保存的补丁发出去。改完群 ID 后 1.2 秒内关掉设置面板，这次修改直接丢失，也没有提示。

- 待保存补丁登记在 `pendingPatches`，卸载与页面隐藏时统一冲刷；定时器仍按字段防抖。
- 冲刷路径放在 `view === 'summary'` 提前返回之前：hooks 不能出现在条件分支之后，否则两个视图的 hook 数量不一致。
- 顺手删掉两个没用上的文案 `saveShort`、`savingShort`，看名字像是曾打算做手动保存按钮，最后没做。

### 修复：模板配置页的工作区没有落到配置卡的默认值

`/workspaces` 一直返回 `defaultWorkspace`，前端从未读取。于是模板配置页停在空的「跟随默认工作区」，看不出默认到底是哪个工作区。

- 下拉把默认工作区标注为「（默认）」，用户能直接看到它。
- 模板态（`dormant`）打开配置页时直接选中该默认项，不再停在空选项。
- 预填只是显示：未手动挑选时不把默认值写进记录，仍存空值以维持「跟随默认」语义，避免模板被钉死在当时的默认工作区。
- 概览页的执行环境同样显示默认工作区名，而不是只说「跟随默认」。
- 既有任务不受影响：它们有自己记录的工作区，不做预填。

实地核对过配置：插件配置的默认工作区是「CapGen 投研自动化」（`4c1abc22…`），与 DSH 注册表自身的默认工作区不是同一个，两套配置各自独立。

### 调整：任务指令一行的分栏与编辑区高度

- 左栏（任务指令）在原 1fr : 1.35fr 的基础上精确加宽 60px（先加 20px，再加 40px）：`calc((100% - 18px) * 0.4255 + 60px)`。写死百分比会随宽度漂移，所以按原比例换算后再加固定值。
- 任务指令文本框由 9 行改为 10 行。

### 调整：触发器首行固定宽度

- `.ddi-trig-pair` 宽度由 330px 收到 270px，频率与星期/日期两个控件仍对齐。

### 优化：新建任务弹框对齐配置页

弹框原先用自己的原生下拉与星期按钮，和配置页是两个样子，字段也少。

- 触发器卡抽成共享组件 `48-trigger.js`（`TriggerEditor`），配置页与弹框共用一份；弹框里的频率、星期、日期、时区因此和配置页完全一致。
- 字段级校验：标题与指令为空时，错误显示在各自控件下方，失焦或提交后才出现，控件带 `aria-invalid` 红环。原先只在底部给一句提示。
- 工作区改为可选（原先是一行静态文字），默认项标注「（默认）」。
- 高级设置补上四项运行限制（超时、空闲、步数、工具调用），提交时随任务写入。
- 通知补上飞书开关，与配置页一致；四项互不联动（联动是 CapGen 的规则，DTI 配置页没有）。
- 模式改为可选，不再是一枚静态「自动模式」标签；名册里找不到当前模式时回退显示，避免下拉空白（与配置页同一处理）。
- 默认工作区与配置页一致：打开弹框即预选配置卡里的默认工作区并标「（默认）」。未手动改过仍按空值创建，保持「跟随默认」语义。
- 说明字段上限与配置页对齐为 500 字并带计数；任务指令不设客户端上限。

### 修复：点开新建任务弹框整页黑屏

给弹框补默认工作区预选时，新加的 `useEffect` 落在了 `if (!open) return null` 之后。

弹框关闭与打开两种状态下的 hook 数量因此不一致，React 直接抛错，整页空白。

- 把该 effect 移到守卫之前；`workspacePrefilled` / `workspaceTouched` 仍是 ref，读写时机不变。
- 新增一条回归断言：弹框内任何 hook 都不得出现在 open 守卫之后。这条断言做过反向验证——把 effect 挪回去，它会失败。

### 修复：重启中断的运行，状态与报告都丢了

运行在回合结束才收尾：写终态、把工作区产物同步到流水线根。重启正好落在这之前，于是记录永远停在 `running`，报告留在会话工作区。

- 新增启动对账 `reconcileStaleRuns`：只处理非终态运行，**先证明再判定**——先读会话日志里的 `turn/end`（宿主 `resolveAgent` 优先，读不到再解压多帧日志），能证明就按该终态收口，记 `recovered_after_restart`；证明不了才记 `unknown_after_restart` 并注明「未自动重试」。与 CapGen 的 `recoverNonTerminalRuns` 同一口径。
- 两种情况下都用运行时的同一个 `syncRunArtifacts` 补做产物同步，报告因此回到 `reports/`。
- 启动 3 秒后执行一次，失败静默，不阻塞插件加载。

线上那条卡住的月报已按此修复：会话日志证明回合在 23:19:10 以 `completed` 结束，记录改为 `succeeded`，报告已同步到流水线 `reports/`。修复前备份了 `runs.jsonl.bak-*`。

### 加固：无人值守硬拦截与单写者租约

两处都对齐 CapGen 的机制，但按 DTI 的业务做了取舍。

**无人值守硬拦截**：原先只靠人设写「不调用 ask_user_question」，而工具本身是挂着的，没人接管时一次提问就能把运行挂到超时。

- 新增会话登记 `automation-sessions`：运行创建的主会话与子会话都登记，收尾注销。
- 守卫先跑无人值守规则：运行中的会话禁止 `ask_user_question`，禁止 shell 带 `sandbox_permissions`/`justification` 参数提权。
- **不禁止写文件**——这是与 CapGen 的有意差异：CapGen 的报告由服务生成，DTI 的 lead 必须自己写报告。

**跨进程单写者租约**：原先只有进程内防重入和每任务租约，多开一个 DSH 就可能双跑。

- 新增 `owner-lease`：每个候选在 `runs/owner/<ownerId>/owner.json` 写claim，取过期最晚者为准，接管时抬升 fencing token。
- 调度器每次 tick 续期，失主即进入 standby（`reason: not_owner`），`status()` 暴露 `ownerId` 与 `ownerActive`。
- 停止时释放租约，接手可立即生效。

**调度点身份与跳过记录**：原先只有 `lastFiredAt` 时间戳，证明不了某个调度点跑过，看板缺失的一格也没有解释。

- 新增 occurrence key（`前缀:任务:调度指纹:计划时刻`，CapGen 同形），调度指纹取触发器内容的哈希，改日程即失效。
- **claim-first**：触发前先写入 `lastHandled` 并落盘，崩在运行中途也不会在下次启动重复触发同一时刻。
- 被占用而跳过的调度点会写一条 `skipped_overlap` 运行记录（含 `SKIPPED_OVERLAP` 说明），看板不再是一片空白。
- `skipped_overlap` 计入终态但不计入失败，不影响成功率与失败告警。


### 优化：配置页字段校验、限额范围与存储迁移

**配置页字段级校验**：标题与任务指令为空时，错误显示在各自控件下方，失焦或保存失败后才出现，控件带 `aria-invalid`。与新建弹框同一套交互。

**限额输入带上限**：四项运行限制显示取值范围（5–120、1–30、100–2000、100–5000），输入框加 `min`/`max`。范围与服务端 `LIMIT_BOUNDS` 一致，服务端仍会收敛。

**存储版本迁移**：原先是纯读时修复，能改错值但改不了结构。新增行级迁移框架：读时按 `schemaVersion` 逐级升级，写时打戳。旧行没写版本号一律当作 0 处理，走一次迁移并补上基线，未知字段原样保留。

至此 P0／P1／P2 清单全部完成。

## [0.31.0] - 2026-12-08

### 修复：模式下拉与 DSH 列表不一致

`/modes` 的过滤条件与宿主预设选择器不同，任务配置页因此多出几个不该选的项、名称也显示成内部 id。

- 补上宿主的 `broken === undefined` 条件：那类预设挂载失败，选进任务要等运行时才报错。
- 剔除本插件的叶子角色（`ddi-` 前缀的六个采集/核查/写作角色）。它们由 lead 派生，自身不调度任务，不该出现在「任务模式」里。其余保留，包括「创造模式」和宿主机上的其他模式。
- 内置预设（standard/ptc/minimal/cordis）在注册表里不发布 `name`，名称由宿主的本地化字典给出。原先直接回退到 `preset.id`，下拉框因此显示 `standard`、`ptc` 这类内部 id。改为按宿主同一张键表映射成「标准模式」「PTC 模式」「极简模式」「创造模式」，配置页与概览页统一走这个解析函数。

注意：页面端点有 10 分钟快照缓存，插件改动也需重启 DSH 才会加载新的 `lib/`。改完若仍看到旧列表，先重启再刷新。

### 时区下拉

任务是给调度器用的，而调度器接受任意 IANA 时区，但下拉框里的选项数一直在两个极端之间摇摆：原先写死 9 个盖不住，铺满运行时的 419 个又选不动。最终保留 CapGen 的 9 项短列表（上海、香港、东京、新加坡、伦敦、巴黎、纽约、洛杉矶、UTC），不做分组。

未列入的时区仍可用于已有任务：调度器本身接受任意 IANA 时区，短列表只约束这个下拉框。需要别处时区时直接在任务配置里改触发规则即可。

### 修复：每月频率没有「每月几日」可选

任务配置页把频率选成「每月」时，日期被写死成 1 号，界面上没有可选的地方；新建任务弹窗与模板添加表单同样缺这一行。

- 三处表单都补上日期下拉。顺序为「月末」在前，随后 1–31：`'last'` 是触发里唯一无法用数字表达的取值，值得单独一项且放在首位。月末在 cron 里没有语法，靠显式字段传值，不再用 28 代替。
- 月初与月中不单列为选项：它们就是 1 日和 15 日，而触发只存数字或 `'last'`，多设两项会与「1 日」「15 日」同值重复，选中后还会显示错标签。改为在这两行的标签上标注「（月初）」「（月中）」。
- 服务端 `/task/save` 接收显式 `dayOfMonth`，其优先级高于从 cron 表达式反解出来的值。原先的反解把 `28` 一律当成「月末」，导致选 28 日的任务被改成月末；该猜测已删除。
- 触发文案按实际日期显示：「每月 15 日 10:00 · Asia/Shanghai」，月末显示「每月月末」。
- `PageTaskRow` 增补 `dayOfMonth`，配置页打开时能回显已保存的日期。

顺带把 `50-tasks.js` 里的配置表单拆到新分片 `51-task-config.js`：加入日期行后该文件到 630 行，超出客户端分片 600 行的预算。

### 新增：报告去 AI 味链路

- **内部 skill** `ddi-deslop`：把 dsh-speakhumantalk 插件的核心能力简化成报告场景可用的规范——语料层词表、结构病、报告体裁硬伤（论证链、口径、数量守恒、对比后给判断）、三遍法、自检清单。原插件的全局风格层、声音画像、对话姿态不纳入。
- **扫描器** `tools/scan_ai_flavor.py`：确定性打分，只报不改，离线运行。三个维度：加权命中项、结构指标（句长 CV / 段长 / 破折号 / 加粗 / emoji）、保护区剥离。评分 = 加权命中 + 密度加成 + 结构罚分。退出码默认恒为 0（超阈值是发现而非命令失败），`--strict` 才在超阈值时返回 1——运行记录会把 `[exit code: 1]` 记成 COMMAND_FAILED，而改稿要跑多轮，默认非零会让每轮不达标都污染运行健康度。
- **接线**：daily-writer 与 research-writer 人设加 `# DESLOP` 段，强制成稿后跑扫描、评分 < 35 才算过关；verifier 记录扫描结果但不据此拒稿；lead 按分数决定是否退回改语感，事实缺陷仍照常拒稿。
- **模板 skill**：`ddi-report-templates` 的写作声线段改为指向 `ddi-deslop`，避免两处规则漂移。

### 修复：扫描器的三处误判

- 短样本误杀：4 句正常文本 CV 0.21 被判轻微 AI 味。改为按样本量缩放置信度（<6 句 ×0.25，<8 句 ×0.5）。
- 长文本漏判：9 句等长文本 CV 0.03 只得 18 分。平铺严重度改为按 CV 分档加权（<0.15 双倍）。
- 契约 emoji 误判：分类 emoji 被当成「emoji 当项目符号」，会罚掉所有合规日报。改为先剔除契约要求的 🏭🤖🌍🔗📰📊 再计数，并兼容 Python 工具链的 🏗。

### 校准：用四份真实历史报告定标

取流水线 `reports/` 下未修改的真实产物复测，发现两处判据对报告体裁不成立：

- **加粗**：原按绝对条数设 6 处上限，而契约要求用加粗标关键数字，日报正常就有 30 处，等于罚掉所有合规日报。改为每千字 12 处的密度判据，权重从 3 降到 2。三份日报的分数从「明显 AI 味」回落到 15 分以下。
- **抽象名词**：`底座` 与 `闭环` 在产业报告里是正常术语（物联底座、闭环控制），从词表移除，只保留不带对象的词（赋能、抓手、范式等）。

校准后四份真实报告评分为 9 / 4 / 0 / 33，AI 味样本仍为 100 分，检测能力未被削弱。

### 已知问题

- 分类 emoji 存在两套写法：TS 契约与人设用 🏭（U+1F3ED），Python 工具链用 🏗（U+1F3D7）。`lint_report.py` 只认前者，对后者产出的日报会报 `heading_format_invalid`。扫描器已对两种写法放行，工具链统一属独立改动。
- 扫描器测不出「句子过长」：深读稿「趋势一」整段 7 句、平均 44.6 字、最长 91 字，评分仍为 0，因为措辞本身干净。长句问题需人工按 `ddi-deslop` 第 3 遍拆句，脚本不覆盖。

### 验证

- 548 项测试通过；check:compat 8/8；check:pack 167 文件；check:rubric 111/111

### 文档：README 增加界面图册

- 新增「界面」一节，六张截图按三列两行排布，覆盖看板、任务列表、任务概览、任务配置、运行记录、运行历史。截图存于 `docs/images/`，宽度统一缩半至 517–520 像素。
- `package.json` 的 `files` 增补 `docs/images`：原本不含 `docs`，发布包里 0 条目，只加 README 图片会让 npm 页面全部裂图。只放行截图目录，不连带打包 `docs` 下其他设计与评审文档。
- 顺带修正两处过期信息：质量检查一节的测试数（383 → 538）、版本一节（v0.24.0 → v0.30.0）。

## [0.30.0] - 2026-12-08

### 优化：运行记录的 bash 类报错可读性

- **问题**：bash / read 等工具的长输出被整段记入错误 message，过长且只截开头，真正的退出码与报错（多在末尾）被切掉，难以定位
- **修复**：新增 `error-digest` 模块，把超长输出压成「退出码 + 行数 + 关键错误行 + 崩溃末尾」，短消息（如 SSRF）原样保留；传输层 `reason` 单独保留
- **落盘**：叶子角色插件 `.dsh-run-errors/*.jsonl` 只存首尾各一段（上限 12k 字符），避免大输出占盘
- **测试**：新增 5 项摘要回归，覆盖 bash、JSON、短消息原样与 reason 保留

### 优化：看板右侧栏弹窗

- **失败标签弹窗**：最近问题里的失败/超时标签改为可点击，弹出紧贴标签左侧的明细卡，逐条列出真实报错（工具、命令、错误码、原文）
- **贴边箭头**：弹窗右上角加小圆角箭头，带右向投影，指向失败标签
- **根因记录**：弹窗宽度按内容宽设置、默认 `box-sizing: content-box`，实际外宽多出 padding+边框，导致“怎么挪都压到右侧栏”。修复：加 `box-sizing: border-box`，并按 `pill.left - tipGap - width` 定位
- **结构**：弹窗拆成「透明定位壳（承载箭头）+ 内层 `overflow:auto` 滚动体」，箭头在滚动区外层，长内容滚动时不裁掉箭头
- **测试**：相关 57 项通过（全量 527）

### 文档

- README 产品名统一为「DTi 情报站（DTi Intelligence）」

### 验证

- 527 项测试通过；check:compat 8/8；check:pack 156 文件；check:rubric 100%

## [0.29.1] - 2026-12-08

### 修复：插件配置页空白

- **根因**：改名后组件调用 `props.useDdiCard`，但注入键仍是 `hooks: { dtiCard }`，宿主据此只生成 `useDtiCard`，渲染时抛 `useDdiCard is not a function`
- **修复**：注入键改为 `ddiCard`，与组件调用一致
- **测试**：渲染测试改为从 `injected.hooks` 推导 hook 名（负向验证：改回旧名后三个测试全部失败），避免同类失配再次漏检
- **运行环境**：profile 补齐缺失的 `ddi-config-ui` 行，清理 16 个已废弃配置字段

### 模板文件名改为 dti- 前缀

- `daily-news.md` / `weekly-research.md` / `monthly-deepdive.md` 改为 `dti-daily-news.md` / `dti-weekly-research.md` / `dti-monthly-deepdive.md`
- 模板 frontmatter `id` 保持 `dti-` 前缀，文件名与 id 一致
- `feishu.ts` 推送任务映射、模板正文 `--task` 参数、README 示例同步

### 采集时间口径

- 补齐时区约定：所有时间判断按运行时时区（默认 `Asia/Shanghai`），英文源 UTC / 美东时间先换算再比对
- **窗口放宽**：24 小时为下限而非硬上限，遇周末、法定假日、长假或源站发布稀疏时主动放宽到 48 至 72 小时，避免空窗期缺料
- 取消「缺时区即退回」：时标不确定的候选照常收入并标 `published_at_confidence: low`
- 「旧闻 0 条」硬指标改为软约束：窗口内最新进展照收，条数不足优先放宽窗口取新料
- 三个模板（日报 / 周报 / 月报）正文同步时间口径，并加 `时区：Asia/Shanghai`

### 验证

- 518 项测试通过；check:compat 8/8；check:pack 156 文件；check:rubric 100%

## [0.29.0] - 2026-12-07

### 命名空间改名：dti → ddi

- **内部标识**：CSS 类与变量由 `dti-*` / `--dti-*` 改为 `ddi-*` / `--ddi-*`；组件与类型名 `Dti*` 改为 `Ddi*`；本地存储命名空间由 `dti.*` 改为 `ddi.*`
- **工具名**：`dti_task_create` / `dti_task_list` / `dti_template_list` / `dti_template_preview` / `dti_secret_status` / `dti_secret_set` / `dti_secret_clear` 统一改为 `ddi_` 前缀
- **路由与配置入口**：页面路由 `/dti-page` 改为 `/ddi-page`；配置行 id `dti-config` / `dti-config-ui` 改为 `ddi-config` / `ddi-config-ui`
- **角色 preset 与技能**：角色 id 与 spawn 工具改为 `ddi-*` / `subagent_ddi_*`；`preset/.../skills/dti-*` 目录改为 `ddi-*`
- **任务 ID 与历史数据**：任务 id 前缀 `dti_` / `dti_builtin_` 改为 `ddi_` / `ddi_builtin_`；已迁移 4 个任务、52 条运行记录与 3 个调度键，迁移前生成备份
- **profile**：`dti-web` / `dti-dev` 目录与包名改为 `ddi-web` / `ddi-dev`
- **保持不变**：npm 包名 `@alpar/dsh-dti-intel`、预设 id `dsh-dti-intel`、模板 ID `dti-` 前缀、显示名「DTi 情报站」
- **修复**：profile 补齐缺失的 `ddi-config-ui` 行并清理 16 个已废弃配置字段，配置页恢复显示
- **验证**：518 项测试通过；check:compat 8/8 通过；ddi-web profile 实际启动成功

## [0.28.0] - 2026-12-07

### 全量改名：DTi 情报站 / DTi Intelligence

- **包与身份**：npm 包名 `@alpar/dsh-dti-intel`，显示名 `DTi 情报站`（英文 `DTi Intelligence`）；预设 id `dsh-dti-intel`，目录 `preset/dsh-dti-intel`
- **面板与文案**：侧栏入口、页面标题、角色名（情报站中文采集 / 英文采集等）、persona 引导统一为带空格的「DTi 情报站」；中英副标题为「多领域情报 · 日报 · 周期研究」
- **mode 默认值**：前端新建/编辑、服务端 task-service / task-model / session-runner / plugin-page 全部默认 `dsh-dti-intel`，不再留空
- **报告标题**：统一为 `📰 <任务名> <周期>`，与飞书卡片标题一致（日报 YYYY-MM-DD、周报 YYYY-Www、月报 YYYY-MM）
- **通知默认**：飞书推送与推送总开关默认开启
- **文档**：README / CONTRIBUTING / RUBRIC / 报告格式文档全部改名；README 仓库链接指向 `alpar/dsh-dti-intel`
- **GitHub 仓库**：由 `digital-twin-intel-plugin` 改名为 `dsh-dti-intel`（旧 URL 自动重定向）
- **验证**：518 项测试通过；check / check:compat 8-8 / check:pack 156 / check:rubric 100% 全绿

### 修复：英文占位文案与注释工程名

- 配置页英文 `instructionPlaceholder` 原写着 digital twin / physical AI / world model，改为通用 relevant-domain，与中文对齐
- `errors.ts`、`i18n.ts` 注释里的旧工程名统一为 DTi Intel

### 飞书推送收敛为单一老脚本路径

- **移除内置 deliverRun**：删除 `deliverRun`、`automation/lib/feishu.ts`（webhook buildCard/send）、`feishu-card-meta.ts` 及 `src/feishu/{service,client,state}.ts`；session-runner 不再在 run 终态自动推送
- **移除冗余路由与字段**：删除 `/feishu/status|connect|disconnect` 三个路由与对应 service；config schema/fields/patch 只保留 `feishuHomeChatId`，删除 webhook/appId/appSecretRef/domain/atAll
- **测试推送改走老脚本**：`/feishu/test` 重写为 execFile 调用 `dsh_feishu_send.mjs --report <最新报告> --task <id> [--chat <群>]`，与真实交付同一实现，不新建发送逻辑
- **配置页保留**：检测 dsh-plugin-feishu-im 安装 + 引导 + 群 ID 输入（走 pluginManager，不依赖已删服务）
- **验证**：521 项测试通过；`/feishu/test` 端到端 dry-run 返回 `📰 数字孪生日报 2026-12-07 / DSH 自动生成 · 每日 08:00`

### 飞书大标题改为任务信息生成

- 去掉报告 H1 作为大标题的来源，改为 `emoji + 任务名称 + 日期（周期）`：日报「📰 数字孪生日报 2026-12-07」、周报「📰 数字孪生周度研究 2026-W02」、月报「📰 数字孪生月度深潜 2026-12」
- 任务名称取 tasks.json，周期从报告文件名提取（日报 YYYY-MM-DD、周报 YYYY-Wxx、月报 YYYY-MM），不再受报告 H1 写法影响
- --title/--subtitle 可外部传入覆盖；不传时由脚本按任务信息生成
- 同步修改 weekly/monthly 模板、task-prompt.md、RUNBOOK.md 的发布规范：只传 --report 与 --task，禁止自行拼接标题
- 547 项测试通过，三份报告真实推送均成功

### 修复：飞书大标题 emoji 位置不统一

- **根因**：脚本照搬报告 H1，而三种报告的 📰 位置不一致（日报/周报在前、月报在末尾）。与 DSH 重启无关——运行时脚本每次执行都重新读取
- **修复**：脚本新增 `normalizeTitle()`，把末尾的 📰 统一移到标题最前
- **验证**：三种报告 dry-run 标题均以 📰 开头；重新真实推送三张卡片均成功

### 修复：飞书副标题未按规定生成

- **根因**：运行时脚本 `dsh_feishu_send.mjs` 的默认副标题过于笼统，agent 发周报时自行拼出「数字孪生周度研究 · 2026-W02 · 2026-12-07」。三条代码路径都没有强制规范，导致每次副标题都可能不同
- **修复（运行时脚本）**：新增 `--task` 参数；副标题由脚本从 tasks.json 的 trigger 生成（每日/每周X/每月X日 + 时间），标题取报告 H1；`--subtitle` 可外部传入覆盖，不传时按任务信息生成
- **修复（模板）**：weekly/monthly 模板的发布步骤改为明确的 `--task <id>` 命令，禁止 agent 传 `--title/--subtitle` 或自行拼接
- **验证**：三种报告 dry-run 的标题与副标题均正确；乱拼副标题被拒绝；547 项测试通过

### 运行失败采集：定时运行也记录 timeout / 失败 / 异常

- **修复**：`session/event` 订阅改为 `{ global: true }`。定时触发（scheduler 上下文）的运行此前收不到任务会话及其子代理的事件，子代理的取数失败（Reddit 404、证书不匹配、SSRF、搜索超时等）全部漏采，运行列表把「有失败」误报成「无错误」。现在与页面手动运行一致地采集
- **修复**：血缘判断在比较前归一化 `session-` 前缀——主会话 id 带前缀、子代理 id 可能不带、`parentSession` 恒带前缀，避免子代理不可达而丢失败
- **修复**：`backfill-run-errors.mjs` 建子会话索引时同样归一化 `parentSession` 的 `session-` 前缀；此前回填永远无法沿血缘展开到子代理，历史 `runs.jsonl` 无法补齐失败
- **新增**：`npm run backfill:runs -- --run <runId>` 定向回填单个运行；仍处于 running 的运行自动跳过，避免被其终态行覆盖
- **说明**：运行状态仍只由 `turn/end` 决定（成功的运行可以带 `errors`）；工具失败只写入 `errors[]`，在运行页以「⚠ N」徽标展开、并按状态可筛选

### 配置页飞书栏收敛

- 飞书页签去掉 Webhook、App ID、App Secret、连接方式、@所有人等全部连接配置，只保留两项：检测 dsh-plugin-feishu-im 是否安装（经 remote.pluginManager.listBundles，监听 plugin-manager/changed 刷新）+ 安装引导（GitHub 文档链接、重新检测）；飞书群 ID 继续可编辑
- 报告与安静时段页签、偏好字段与统一保存保持不变
- 需安装 dsh-plugin-feishu-im 后推送才可用，群 ID 留空用插件默认群

### 飞书卡片标题按任务信息生成

- **修复**：卡片大标题不再用固定前缀拼接，改为优先取报告的 H1（日报=行业情报、周报=研究报告、月报=研究报告），回退任务标题、任务 id
- **修复**：副标题写死的「DSH 自动生成 · 每日 08:00」改为依据 `task.trigger` 生成：每日 08:00 / 每周一 09:00 / 每月 1 日 10:00 / 每月末 10:00
- **新增**：`src/automation/lib/feishu-card-meta.ts` 纯函数 `taskScheduleLabel` / `taskCardTitle`，配 6 条测试
- **说明**：运行时旧脚本 `~/.dsh/automation/.../dsh_feishu_send.mjs` 里仍有写死的副标题，属于运行时数据、不在插件仓库，需单独处理

### 配置页样式与交互（第二轮）

- **修复**：输入框聚焦去掉浏览器默认黑色粗 outline，与 CapGen 一致
- **修复**：双列字段去掉每个字段的上边框，改为行级分隔
- **修复**：按钮 CSS 逐字对齐 CapGen 的 `capital-config-cache-button`（含 transition、focus outline），主按钮改用 `data-variant` 而非自定义类
- **修复**：凭据服务未注入页面插件——`ctx.get('credentials')` 在 apply 顶部同步读取时拿不到，飞书所有写操作返回 503。改为把 `credentials` 加入 `ctx.inject` 依赖，在注入回调里构造 `feishuService`
- **修复**：偏好改为统一保存——编辑时 `props.edit` stage 到宿主模型点亮原生保存按钮，保存时由模型逐字段写入；不再失焦即时写、保存按钮不再常驻灰态
- **修复**：连接流程只清密钥草稿，不再 `discard` 误清偏好草稿
- **待补**：群机器人 Webhook 地址由内部固定，UI 不再要求填写；实际地址待用户提供后填入配置

### 修复：重启后配置项消失

- **根因（真正）**：重构时删掉了局部变量 `channels`，但推送面板仍引用它。客户端渲染时抛 `ReferenceError: channels is not defined`，卡片注册存在但 `active: false`，整页配置项因此全部不显示。上一轮误判为字段注册不足
- **修复**：补回 `channels` 定义，卡片恢复正常渲染
- **回归**：新增 `test/config-card-render.test.mjs`，用桩化宿主原语真实渲染 summary/page/只读/不可用四种状态，任何渲染期抛错都会让测试失败——字符串断言无法发现这类未定义引用
- **复核**：通过 Client Inspect 确认 `plugins.bundle.config` 下 `@alpar/dsh-dti-intel` 此前为 `active: false`，修复后渲染不再抛错

### 修复：SettingsFormModel 字段注册

- **根因**：上一轮把字段注册从全部 18 个删到只剩密钥字段
- **修复**：恢复 18 个字段注册（与已发布 0.27.0 一致），偏好仍走失焦即时写入
- **回归**：测试钉住 18 个字段必须注册并进入模型

### 配置页样式对齐 DSH / CapGen

- **修复**：配置页改回宿主原生控件（`SettingsForm` / `SettingsFormModel` / `SegmentedControl` / `Switch` / `SettingsSecretField`），与 CapGen 设置卡同一套外观与主题 token，浅色主题不再出现自绘深色按钮
- **修复**：偏好字段改为非受控输入 + 失焦即时写入（CapGen 数据流），避免 store 发布时回弹用户输入；每个字段只校验自身格式，单个非法值不再卡住无关字段
- **修复**：密钥由 `SettingsFormModel` 原生保存；`feishu/connect` 成功后 `discard` 暂存密钥，避免过期值被二次写入；保存密钥期间禁用密钥输入，切换连接方式时清理暂存
- **修复**：连接表单补齐输入 id 与 label 关联；CSS 用 `--dsw-focus-ring-width` 等宿主 token

### 插件配置页

- **修复**：只保留一个「保存配置」按钮。连接页原来的「保存并测试」「验证并保存」改为「测试并连接」「校验并连接」，连接配置仍由飞书连接接口写入
- **修复**：全局保存只提交推送与报告偏好字段，不再用旧草稿覆盖飞书 webhook / App ID / chat_id
- **修复**：按钮与输入框改为原生控件 + 宿主主题 token（`--dsw-alias-*`），不再依赖 `@deepseek-ai/dsh-client-ui-primitives`，浅色主题不再出现深色实心按钮
- **修复**：飞书页只保留必要项（webhook 或 App ID + App Secret + chat_id）；去掉 @所有人开关与域名选择器
- **修复**：「报告」与「安静时段」合并为一个页签
- **修复**：飞书应用模式不再把读取机器人信息当作连接成功的前提；只有 im 发消息权限的应用也能连上
- **修复**：连接测试失败时仍刷新状态并提示「连接已保存，但测试消息发送失败」；凭据服务缺失时显示可读原因；只读模式显示说明
- **回归**：534/534 测试、compat 8/8、pack 166 文件、rubric 100%

## [0.27.0] - 2026-12-06

### 报告详情页

- **修复**：右侧「浏览器打开」点击无响应。桌面渲染层（`dsh-app://app`）对 `window.open` 只放行外部 http(s)，`blob:` 一律丢弃；原实现用 `URL.createObjectURL(blob)` 新开标签页因此静默失败。改为客户端 `POST /dti-page/report/open`，由宿主把报告按单一渲染器生成同名 `.html` 并用系统默认浏览器打开（`open` / `start` / `xdg-open`）
- 按钮文案改为「↗ 浏览器打开」（英文「↗ Open in browser」），并保持工具栏最右侧

### 运行错误上下文

- **修复（源头）**：工具类错误缺上下文。`tool/call` 的 `arguments` 实际是 JSON 字符串，采集器 `callSummaryOf` 与回填脚本按对象读取，导致 `call`（调用目标）恒为空，只剩「search timed out」这类无指向文本。改为统一解析字符串参数，抽取 query / queries / url / path / command / platform 等；未知工具给受限兜底摘要（跳过 prompt 等大字段）
- **统一实现**：摘要收敛到 `session-runner-support.ts` 的 `toolArgumentsOf` / `summarizeToolCall`，`session-runner.ts` 与 `scripts/backfill-run-errors.mjs` 共用同一口径
- **历史回填**：对 `runs.jsonl` 仅补缺失的 `call`，不改条数、严重度与消息
- 回归测试：`tool/call` 传字符串参数时，错误记录仍带查询与平台上下文

### 运维

- 新增 `scripts/repair-session-pairing.mjs`（`npm run repair:session`）：诊断 compaction 检查点切断工具配对导致的 `corrupt surface`，列出缺陷区间与孤儿结果（只诊断，不改日志），并在文档补充成因与处置

### 文档

- 新增 `CONTRIBUTING.md` 开发者指南：本地搭建、日常命令、目录落点、硬性约束、常见改法、任务模板（两种格式、校验、六角色、占位符）、数据布局、调试验证、已知的坑、测试与发布流程；README 加入口

### 验证

531/531 测试、`check` 通过、compat 8/8、rubric 100%、pack 166 文件 / 0 forbidden。

## [0.26.0] - 2026-12-06

### 3.1 全面重构：TypeScript 宿主 + 懒加载预载 + 飞书推送配置

- **TS 宿主化**：`src/` 全 TypeScript（ES2022 / NodeNext / strict），`tsc` 产出 `lib/` 与 115+ `.d.ts`；`lib/` 改为纯构建产物，禁止手改
- **工程基线**：新增 `tsconfig.json`、`scripts/build-server.mjs`，`npm run build` 一条命令完成 clean → tsc → copy assets → page client → config client
- **配置拆分**：`config/` 拆为连接字段（webhook / App ID / Secret Ref / chat_id / domain / @全体）与偏好字段两块，对外仍是同一个 18 字段 `Config`
- **plugin-page 拆分**：1135 行单体拆为 `contract.ts` / `errors.ts` / `route.ts` / `dispatcher.ts` / `service/*` / `server/*`；`createPageHandler` 只剩组装（≤120 行）
- **新聚合端点**：`GET /dti-page/board` 一次返回 summary / health / notices / cards / tasks / runs / reports，看板不再五连发
- **飞书连接服务**：新增 `src/feishu/{client,state,service}.ts`：纯 fetch 租户令牌 + IM 发送、`<pipelineRoot>/state/feishu.json` 0600 状态文件、App ID / Secret / webhook / chat_id / domain / 安静时段校验、一键测试与断开、密钥永不回显
- **配置卡重构**：四个分区改为「连接 / 推送 / 报告 / 安静时段」；连接页含状态卡（状态点 / 模式 / 机器人 / App ID / domain / 最近校验）、SegmentedControl 双模式、掩码 webhook、应用表单、发送测试 / 重新校验 / 断开
- **客户端构建**：页面与配置两条 esbuild 管线，产物压缩（页面 bundle 体积 -31%）；页面源码拆为 13 个分片（每片 ≤600 行）
- **页面懒加载**：标签首次访问才取数、页面级缓存（回访先画缓存再校验）、六种页面骨架、`requestIdleCallback` 空闲预热、localStorage 快照（10 分钟 TTL / 200KB 上限 / 版本失效）、`window.__DTI_LAST_TIMING__` 首开耗时埋点
- **工具族拆分**：`automation/index.ts` 585 → 61 行；模板 / 任务 / 密钥三族工具独立，`session-runner` 拆出 support 模块
- **修复**：宿主 `apply` 误读 inject-gated 的 `ctx.credentials` / `ctx.dtiScheduler`，页面行启动即失败、路由不注册（重启后仍提示宿主未加载）；改为 `ctx.get()` 探测并补回归测试
- **修复**：运行页「进行中」筛选按状态桶匹配（原 `active` 精确比较导致空列表）；「失败」同步覆盖全部失败状态；移除运行行点击详情卡（已有 ↗ 打开 Session）；错误面板按记录独立，页面加载错误横幅可关闭
- **错误采集对齐 CapGen**：`errors[]` 增加 `at/phase/severity/tool/callId`，采集主会话与子代理会话的 `tool/result` 失败、工具调用错误和飞书投递失败；错误面板按工具名展示
- **运行状态/错误复盘**：`waitForTreeWork` 保持 service receiver，修复正常日报被误判失败（`Cannot read properties of undefined (reading 'manager')`）；运行结论只由 `turn/end` 决定，工具/投递错误只记入 `errors[]` 不改变成功状态；`config.apply` 解包 volatile 值后再写入运行快照
- **三档报告实渲染验证**：用现成 verified_items/analysis 生成日报（21 条）、周报（5 主题）、月报（8 主题）并截图分析，据此修掉空列表项、`h4` 过小、事件链与证据重复、内部标记外泄、日期重复五类问题；写作技能补排版禁忌清单
- **历史运行错误回溯**：新增 `scripts/backfill-run-errors.mjs`（`npm run backfill:runs`），从会话树重读工具失败并回填 runs.jsonl；21 次运行补出 4 次、10 条错误，旧记录补齐 phase/severity/code
- **错误信息量对齐 CapGen**：消息上限 500 → 2000 字符，新增脱敏（密钥/绝对路径，保留堆栈文件名与行号）；记录调用目标 `call` 与传输层 `reason`；页面展示工具名、调用目标、多行消息与展开/收起
- **子代理错误采集修复**：`session/event` 的 session 把 header 扁平暴露（`parentSession` 在顶层而非 `.header` 内），原 lineage 判断恒为 false，导致子代理的工具失败（如 web_fetch SSRF 拦截）不进运行记录；改为两种形态都读，并补回归测试
- **看板摘要取自全篇结论**：`reportSummary` 原来跳过引用块，导致摘要误取首个条目的主内容；改为优先读标题下的结论段，08:00 版补齐「共 N 条」数据行
- **次级内容缩进统一**：周报/月报小节由 32px 收到 16px，与日报旁注同一层级，三种报告阅读深度一致
- **条目缩进修正**：条目内所有段落都按主内容缩进与字号渲染（原来只有第一段）；旁注基于主内容再缩进，小节内旁注不重复缩进
- **条目主内容改为正文段落**：去掉「影响：」前缀与引用块，主内容缩进一级且字号大于次级内容；小节包裹只由 H4 触发，日报不再产生多余缩进块
- **文档标题 emoji 前置**：`## 📰 标题` 取代末尾写法；契约模板、技能、写作人设同步，渲染器对两种写法都做规范化，页面 `<title>` 与列表行只保留文字
- **报告阅读版单一渲染器**：`/report/html` 不再优先读 writer 留下的同名 `.html`（会产生第二套样式），一律由插件按 md 渲染并覆盖旧文件；写作技能改为只写 md，阅读版统一由插件生成
- **列表标记与 emoji 位置**：条目标题去掉左侧竖条与小三角，只保留序号与 emoji 作为起始标记；分类 emoji 由标题末尾移到序号之后、标题文字之前（`### 3. 🏭 标题`），技能、人设、report-gate 测试与 8 份历史报告同步
- **报告阅读版排版重构（对齐 am 设计体系）**：复用 answer-me-with-html 的 token（label 11 / small 12 / text 13 / body 14 / heading 15 / title 24、ink-1..3 三级灰、accent 语义色）重写报告样式；去掉页首重复的「日期 + 报告类型」块；引用块按语义分档——结论卡片 > 影响单线 > 旁注点线 > 数据行 am-colophon 式等宽小字；来源改为正文末尾内联括号引用，来源名与链接合并
- **报告写作提示词升级**：写作 Agent 增加「去 AI 味」声线（先事实后判断、禁套话、具体数字、证据分级）与「视觉层级」规范（H2/H3/H4、`>` 引用/旁注、`**关键数字**` 高亮、分类 emoji）；日报/研究/月度模板与 `dti-report-templates` 技能同步，分类 emoji 与 report-gate 对齐

### 文档

- 新增 [docs/report-format-and-error-pipeline.md](docs/report-format-and-error-pipeline.md)：格式契约、Markdown 形状、渲染层级、运行错误管线、历史回溯与改规则的步骤
- README 补 `report-contract.ts` / `operation-log.ts` / `scripts/` 说明与回溯命令

### 验证

529/529 测试、`check` 通过、compat 8/8、rubric 100%、pack 162 文件 / 0 forbidden；`tsc --noEmit` 0 error；源码模块全部 ≤600 行。

## [0.25.0] - 2026-12-05

### 页面向 CapGen 看齐（看板 / 任务 / 运行 / 热力图）

- 可移植路径：新增 `lib/paths.js` 与 `tools/dti_paths.py`，运维脚本与 preset 技能统一从环境变量或包位置推导根目录，去掉硬编码家目录；修复宿主 patch 的 `!!js` 表达式用了 `require` 导致重启后 `require is not defined`（改用 `process.getBuiltinModule`），并补回归测试
- 报告列表改为定时简报卡片：彩色分类图标、150–200 字摘要、相对时间与整卡点击；修复只列日报、周报/月报缺失的问题，列表 key 改用唯一报告 stem
- 报告排序改为按生成时间倒序：修复周报/月报因文件名周期日远早于生成时刻而错位、可见时间乱序的问题，周期日仅作并列次序
- 任务列表行：内嵌分类图标块，四列「任务 / 日程 / 下次运行 / 状态」；标题下带分类与内置模板标签及描述；操作改为图标下拉菜单（编辑 / 暂停·启用 / 立即运行 / 复制 / 同步模板 / 休眠·删除），移除行内暂停按钮
- 运行页：计数状态筛选 + 可展开错误明细（严重级 / 信息 / 错误码）；移除任务与时间下拉筛选
- 热力图：运行页 12 个月 / 全年活动日历；白到深绿按量级渐变，失败日保留绿底仅加红色内描边；图例为「有失败 + 少→多」五档；悬停显示日期与运行 / 成功 / 失败统计浮层，取消点击筛选
- 看板页：时间筛选（近 7 天 / 近 30 天 / 全部）上移到统计框之上并驱动统计，`/summary?days` 按窗口重算报告数、最新条目、运行与错误；报告卡字号整体加大一号
- 「最近运行异常」提示可关闭：按 taskId / 开始时间 / 状态指纹持久化，同一批异常不再重复弹出，出现新异常才再次提示
- 页面布局：标题 + 导航头部固定不滚动，筛选 / 统计 / 列表 / 侧栏进入独立滚动区并隐藏滚动条；移除侧栏「任务→ / 运行→」跳转与统计卡「↗」箭头

### 验证

434/434 测试、`check` 通过、rubric 100%、compat 8/8、pack 67 文件 / 12 required / 0 forbidden。

## [0.24.0] - 2026-12-04

### 执行引擎重构 S0–S9

- 自建调度：`schedule-calc` + `scheduler` + `runner`，36 处宿主 `schedule` 触点清零
- 非预制子智能体：`subagent-orchestrator` 运行时调用 `startActivation`，不传 `agentPreset`
- 四波编排：模板 `roles` 结构化解析，波间串行、波内并行
- 三层运行记录：`runs.jsonl` / `runs/<runId>/waves.jsonl` / `agents.jsonl`
- 配置消费：Runner 读取 `ctx.config` 的 `reportLimit` / `dedupWindowDays` / `pushEnabled`
- 页面接入：新增 `/runs/:id/waves`、`/scheduler/status` 与波次视图
- 清理模板 `agentPreset` 兼容字段：模板不再声明 preset，运行时不再依赖 preset 指针
- 任务页操作文案改为动作标签（暂停/启用）；内置任务只提供恢复默认，休眠任务从列表移除；详情页「预设标识」改为「任务 ID」
- 修复页面触发运行时 `getRuntimeConfig` 对 `pushChannels` 非数组的容错
- 页面顶栏改为三段式：插件名左侧、导航居中、新建任务右侧；移除刷新与「+ 从模板创建」按钮
- 任务列表菜单不再被表格裁切；新建任务弹窗支持自定义任务；模板卡点击进入可编辑配置页，右上角「添加」才正式创建任务
- 任务与模板配置页统一四列布局：任务分类、频率、时间、时区同排显示
- 运行健康异常提示只统计当前任务表中的运行，孤儿/已删除任务的失败记录不再常驻 banner
- 运行记录列表重构：摘要信息条、展开事实网格、交付历史/波次详情并列，窄屏自动堆叠
- 运行详情按状态区分操作：运行中可取消，失败/超时/取消可重试，成功不显示取消；补充波次/角色/交付字段
- 任务配置页新增可编辑工作区（DSH 工作区列表）与时区下拉；任务运行改为在任务工作区创建新会话，运行提示词补齐工作区、预算、无人值守与角色约束；任务行菜单刷新不再触发页面重载；新增 `session-runner` 在工作区新会话执行并记录单波运行
- 修复 `session-runner` 调用宿主 `sessionController.prompt` 未传第二个 `AbortSignal` 参数导致任务启动即报 `Cannot read properties of undefined (reading 'throwIfAborted')` 的问题，并补回归测试覆盖宿主 Remote 契约
- 修复自建调度与页面手动运行重复建会话：运行级单飞锁阻止同任务并发，调度跳过手动占用，手动运行完成后回写 `scheduler.json` 的 `lastFiredAt`，重启后的补跑不会再生成第二条独立会话
- 修复运行结果误报：从会话 `turn/end` 结算状态，用户取消记为 `canceled`、失败记为 `failed`，不再把已取消运行写成 `succeeded`；调度任务改用合并后的任务定义，标题、工作区与模式不再丢失
- 修复自定义任务 `limits: null` 导致任务列表 `/tasks` 500 的问题；任务配置表单改为从最新 ref 生成自动保存载荷，工作区/模式/时区变更也会触发保存
- 修复页面运行取消接口引用未定义 `ctx` 导致始终返回 `cancel_unavailable`；运行开始即写入 `running` 记录，运行页可实时显示并取消；波次详情按 wave 取最新状态；报告详情按 `YYYY-MM-DD-*.md` 实际文件解析；任务列表按 runs 状态显示 `running` 标志
- 修复 DTI 任务在 workspace-write 会话中无法创建管线 `runs/<run_id>`、从而申请 danger-full-access 的问题：runner 先把管线根目录注册为 DSH workspace，再让运行会话落在该 workspace；prompt 的写文件限制改为“禁止在会话工作区之外写文件或提权”
- 任务会话标题统一为 `MM-DD 任务名 8位哈希`，使用运行开始日期、任务名和 runId 的稳定 8 位哈希
- 修复 DTI 写作/验收角色缺少本地执行工具、daily-writer 转而调用 `codebuddy_ask` 的问题：叶子 preset 补 `bash`，并用 `dti-tool-guard` 屏蔽继承的 CodeBuddy、团队、家居、绘图等无关全局工具；daily-writer 禁止创建子代理或团队
- 修复任务运行被强制放进管线 workspace 的问题：会话现在始终在任务设定的工作区启动，prompt 中的管线绝对路径改写为该工作区；运行结束由 runner 把 `runs/<run_id>` 与 `reports` 同步回标准管线，Agent 不再跨工作区 `cp`
- 修复工作区改名后任务运行按旧名称新建 workspace 的问题：运行解析优先按 workspace id/路径/当前标题匹配，找不到时回退默认 cwd；任务列表回读 registry 当前标题
- 首页数据接口容错：单个任务读取或标题解析失败不再让 `/summary` 返回 500；前端改为显示服务端 `reason`，便于定位残余脏数据
- 修复飞书推送链路：设置卡新增并保存 `feishuWebhook`，测试推送使用 runtime webhook（未配置时返回 400 和明确文案）；任务完成按 `notifications.feishu` 发送卡片并把 `delivery` 写回运行记录
- 修复任务列表「最近运行」一直显示 `—`：从 `runs.jsonl` 按 taskId 取最近一次运行填充 `lastDelivery` / `lastDeliveryStatus`，「最近运行」排序与详情「最近结果」同步生效
- 看板布局：把「运行健康」完整面板（状态计数、最近问题、下次运行）与「通知中心」从主区移到右侧栏，主区只保留统计卡、日期筛选和报告列表；右栏面板去掉重复标题与嵌套边框，`dti-anchor-notices` 随之移到右栏，「累计错误」统计卡仍能跳转
- 内置「数字孪生情报日报」模板更名为「数字孪生日报」（模板 v3），指令与运行上下文标题同步更新；未改名的内置任务与模板卡片显示新名称
- 任务列表菜单新增「同步模板」（仅内置任务）：清空该任务的 overrides，让标题/指令/分类等重新取自当前模板，同时保留启用状态；不休眠、不新建记录
- 看板页统计卡从主栏提到分栏之上、横跨整页全宽（6 个一行，窄屏降列）；报告区从卡片改为带表头的真实行列表（日期/报告/条数），今日报告高亮
- dti-news-protocol 更新搜索契约：采集源改为 dsh-free-search 与结构化源，候选新增 source_tier / uncertainty / event_date，固定 keenable + 绝对日期，聚合站降级与查询预算写入协议
- 模板添加页与任务配置页增加模式下拉（DSH agent preset），模式随任务保存并用于新会话执行
- 任务模板说明与任务指令统一为数字孪生领域表达，移除自选股/个股/标的等投研股票口吻，模板版本升至 v2
- 删除 pipelineRoot 中错误的 JSON 模板 `daily.json` / `weekly.json`，模板列表恢复为三个内置模板
- 任务服务排除 dormant 模板，`dti_task_list` 不再返回模板；工具描述改为本地任务表语义
- `feishu.send` 消费 `pushTimeoutMs` / `pushRetryCount` / `quietHours*`；Runner 增加 `autoPublish` / `notifyOnFailure` 投递门控

### 验证

383/383 测试、`check` 通过、rubric 100%、compat 8/8、pack 62 文件 / 12 required / 0 forbidden。

## [0.23.0] - 2026-12-04

### 任务只能从模板创建，模板带版本号

任务不再支持从零创建：它必须来自一个模板，因此要能追溯「这个任务基于哪个模板的哪一版」。

- 三个内置模板加 `version` frontmatter，`listMarkdownTemplates` 解析为 `version`（缺省 1）
- `/task/from-template` 把 `templateVersion` 写进运行契约，prompt 中出现 `· 模板 vN`
- 任务页主按钮改为「从模板创建」，滚动到模板区；移除从零向导的挂载
- 空态文案改为说明任务由模板创建
- 模板区加 `dti-anchor-templates` 锚点

### 任务详情页头部

对齐 CapGen 详情页的信息层级：图标方块 + 标题 + 状态徽章 + 描述副标题（两行截断）。

### 修掉的两个过期测试

热力图两个测试写死 `2026-12-03`，日期一过「今天」那格恒为 0。改为按当前日期生成 fixture。

### 验证

247/247 测试、90/90 rubric、8/8 兼容、51 文件 0 违禁。

## [0.22.0] - 2026-12-03

### 主页重新排版：热力图入右栏、统计卡并入面板家族

- 热力图从主栏纵向堆叠改为由右栏承载：BoardView 通过 `onHeatmap` 把节点上交，`DtiDailyPage` 放进 `dti-split-rail`，位于运行健康块之上
- `dti-anchor-heatmap` 锚点随节点迁移，统计卡跳转仍有效
- 右栏加 `dti-split-rail` 列样式（纵向间距 + sticky）
- 热力图网格由固定 28 列改为 `repeat(auto-fill, minmax(11px, 1fr))`：原 28 列在 280–320px 右栏下每格仅约 6.8px，不可读也不可点
- 统计卡并入面板家族：`border: 0.5px solid var(--dti-line-soft)`、`border-radius: var(--dti-radius-panel)`、`padding: 12px 14px`，与 health/detail/form 等面板一致（原用更强的 `--dti-line` 与更大的 `--dti-radius-card`，所以看起来像另一个组件）
- 统计卡数值 23px/600 + `tabular-nums`，标签 11.5px caption 色，补 `focus-visible` 焦点环

### 验证

240/240 测试、79/79 rubric、8/8 兼容、51 文件 0 违禁。

## [0.21.0] - 2026-12-03

### 三页视觉与功能全面对齐 CapGen 2.35.0（rubric 73/73）

评分扩到五个维度：三个页面表 + 视觉规格 + 功能能力，全部由 `scripts/score-rubric.mjs` 计算。

### 视觉

- 统计卡固定 5 列并加 1080/720px 断点，`min-height: 62px`，边框用强分割线
- 空态加虚线框与 46×46 圆角图标
- rail 宽度 `minmax(280px, 320px)`，gap 20px
- 任务行改为表格行：单条上边框、`min-height: 57px`、表头邻接选择器去首行线
- 运行行改为连续列表（`border-bottom`），元信息 11px caption
- 分段控件经 `dti-segmented` 结构选择器对齐胶囊规格
- 热力图色阶 token 化并接上失败色：`failed > 0` 优先于强度色
- 补 760px 窄屏断点：任务行去时间/状态列，键值行堆叠

### 功能

- 复制任务：逐字复制 carrier prompt 与 cadence，标题加「副本」后缀
- 三档排序：最近运行 / 名称 / 状态，作用于过滤后的列表
- 批量选择：勾选框 + 批量暂停/恢复栏
- 页面级提示条 `PageBanners`：warn/err 两档，带重试

### 修掉的缺陷

- `--dti-err` 指向 `state-danger-primary`、`--dti-warn` 指向 `state-warning-primary`，两个 alias 在宿主 palette 中都不存在（实测 0 命中），红/黄状态色一直解析为空
- 暗色轨道只重定义 `--dti-line-soft` 未重定义 `--dti-line`，暗色下表格与卡片分隔线消失
- 主按钮只有描边无填充，与普通按钮无法区分
- `.dti-pill-err` 与 `.dti-error` 背景与文字用同一 token，红底红字
- `PageBanners` 曾只挂载未定义，源码测试全绿但运行时崩溃
- 纯图标按钮缺可访问名；三处 `role=button` 只认 Enter 不认空格

### 新增契约测试

- 两轨暗色 token 集合必须一致
- 挂载的组件必须有定义或来自宿主 require
- 图标按钮必须有 aria-label/title
- 键盘必须同时支持 Enter 与 Space
- 窄屏必须有实际布局规则

### 验证

237/237 测试、73/73 rubric、8/8 兼容、51 文件 0 违禁。

## [0.20.0] - 2026-12-03

### 三页完成度 100%（rubric 脚本化计分，38/38）

上一轮宣称的 98.7% 经脚本重算实为 81.6%——总览手填、与明细行脱节。本轮先把计分脚本化，再补齐真实缺口。

### 新增计分门禁

- `scripts/score-rubric.mjs`：从明细行机器计算分数并回写总览；`--check` 在总览与明细不符时退出 1。
- `npm run rubric` / `npm run check:rubric`。既有 `check`/`check:compat`/`check:pack` 未改动。

### 补齐的缺口

- 主页：日报 7/30/全部时间筛选、分页加载更多、今日高亮；可折叠 rail（localStorage 持久化）；空态分级 CTA；`--dti-*` 语义 token 层 + 暗色覆盖（层外零裸用）；main slot 注入 `openSession`（走官方 `uiWorkspace.openSession`）。
- 任务页：行内操作菜单（运行/详情/暂停），失败渲染可见错误；once 触发（`LocalAtInput` 形状）。
- 运行页：`/run/history` 代理 `schedule.history`，详情展示 saved prompt。

### 修掉的缺陷

- token 层自引用（`--dti-text: var(--dti-text)`）导致 CSS 全失效。
- once 载荷嵌套错误，两处副本都改。
- `openSession` 用错层（`sessionController.open` 需 SessionAccess）。
- 行内菜单静默 `catch` 使按钮看起来失效。

### 验证

224/224 测试、8/8 兼容、51 文件 0 违禁、rubric 一致性通过、语法 0 error。

## [0.19.0] - 2026-12-03

### 长周期目标完成：三页完成度 98.7%（基线 60.5%）

建立 `RUBRIC.md` 38 项打分标尺，5 轮迭代补齐三页：

| 页面 | 基线 | 完成 | 补齐要点 |
|---|---|---|---|
| 主页 | 82.1% | 96.4% | 聚合端点、运行健康七态、骨架屏 |
| 任务页 | 56.7% | 100% | 运行中任务条、新建向导、四列表格、通知 tab、分级空态 |
| 运行页 | 33.3% | 100% | 详情、七态、筛选、取消、分页、实时追踪 |

### 主要改动

- `/summary` 一次返回 stats + health + cards + notices（不再 fan-out 四端点）。
- 新增 `buildRunHealth`：七态计数、最近问题、下三次运行。
- `/runs` 支持 offset/limit 分页 + `hasMore`，前端「加载更多」；运行中自动 5s 轮询。
- `/task/create` 接受 wire 字段（title/description/instruction/category/timing），用 `buildRunPrompt` 拼分层契约；兼容旧 `prompt`。
- 任务页：`NewTaskModal` 新建向导、`dti-table-head` 四列表头、运行中呼吸条、通知 tab。
- 通知每条携带 `taskId`，详情页按 id 精确匹配（修掉重名任务串台）。
- 修复：`filterRuns` 把 `days=0`（全部时间）强制成 1，误滤旧运行。

### 验证

218/218 测试、8/8 兼容、50 文件 0 违禁、i18n 键完整性 33/33、语法 0 error。

## [0.18.0] - 2026-12-03

### 长周期目标第 1 轮：运行页补齐（对标 CapGen，完成度 33%→78%）

建立 `RUBRIC.md` 逐项打分（三页 38 项，基线 60.5%），本轮补齐运行页 5 项：

- 运行详情：新增 `/run/detail` + RunRow 展开（taskId/sessionId/触发/错误数/消息）。
- 七态展示：`runStatePill` 映射 CapGen 七态 + `run-status` 归一，取代成功/失败二分。
- 任务筛选 + 时间窗口：运行页三个筛选器 + `filterRuns`（state/task/days）。
- 取消运行：`/run/cancel` 调宿主 `sessionController.cancel({sessionId})`，带确认弹窗。
- 修复真 bug：`filterRuns` 把 `days=0`（全部时间）强制成 1，导致旧运行被误滤。

验证：205/205 测试、8/8 兼容、50 文件 0 违禁。三页完成度升至 71.1%（运行页 77.8%）。

## [0.17.0] - 2026-12-03

### 修复：运行状态三套口径分裂

`run-status.js` 定义 `succeeded`、页面统计硬编码 `success`、Python 写 `passed`——同一运行可能被分到不同桶。`run-status.js` 是悬空模块（注释宣称是口径来源，实际无消费者）。

- `run-status.js` 新增 `normalizeRunStatus`，把 `success/passed/succeeded/ok/done` 归一为 `succeeded`，`error/errored` 归一为 `failed`。
- `data.js` 的 `summarize`/`buildHeatmap`/`buildNotices` 经 `canonRuns` 入口归一；存储层 `normalizeRun` 保留 writer 原值，不破坏既有读取契约。
- 验证：新增 6 条状态口径集成测试，`run-status` 首次有真实消费方。

### 改进：主页接入宿主 locale 通道

`plugin-page/client.js` 此前用 `navigator.language` 硬编码、自带 COPY 字典，配置卡已接宿主语言而主页没接。现注册 `dti.page` 字典、订阅 `locale/change` 随宿主语言切换，`navigator.language` 降级为兜底。

### 改进：模板按 cadence 排序

新增 `compareTemplates`（daily→weekly→monthly→once，再按标题），JSON 模板按 `timing.kind` 推导 cadence，两处模板列表统一排序。

### 验证

199/199 测试、client factory 4/4、8/8 兼容、50 文件 0 违禁、语法 0 error。

## [0.16.0] - 2026-12-03

### 重构：详情页、配置、子智能体、主页与任务页对齐 CapGen

按 CapGen 展示与权限三层规格，补齐 DTI 剩余模块，通用能力照搬、投研业务不带入。

| 模块 | 改动 | 来源依据 |
|---|---|---|
| 插件详情 | `meta.detail` 分指 `plugin-page/README.zh.md`/`README.en.md`，修根 README 断链 | 宿主按语言链选 detail 文档 |
| 配置卡片 | 接宿主 locale 通道（`ctx.locale.register` + 卡片 `locale` + inject），去 `LOCALE='zh'` 硬编码，随 `locale/change` 切换 | CapGen `settings.capital` 范式 |
| 配置 schema | 17 个字段全补 `.description()`，范围写进描述，schema 自描述 | CapGen 29 处 description |
| 子智能体 | 新增 `role-guard.js`：叶子角色禁 `interrupt_agent`/`list_agents` 与 `write`/`edit`，身份不明 fail-open | CapGen `roleSiblingGuardReasonFor` |
| 任务页 | 分类计数筛选 + 标题/说明/指令搜索 + 分级空态 | CapGen `TaskDashboard` |
| 主页看板 | 5 个统计卡可点击跳转（跨 tab 切任务页 + 区块锚点滚动） | CapGen `BoardStats onJump` |

### 未照搬（CapGen 业务特有）

selected-skills 70 册投研方法、股票雷达、TODO 核验闭环、投研六分类、交易日历、自建 scheduler/租约——这些是证券投研语义，DTI 是数字孪生情报插件，带入会四不像。

### 验证

190/190 测试、client factory 实加载 3/3、8/8 兼容、50 文件 0 违禁、自动化层 0 裸 throw。

## [0.15.0] - 2026-12-03

### 重构：任务子系统全量对齐 CapGen 三层架构

按 CapGen 的任务模型重构「编辑 / 添加成任务 / 运行逻辑」三层，宿主 schedule 保留为执行载体，DTI 侧新增 sidecar 承载富任务模型。

| 层 | 新增模块 | 职责 |
|---|---|---|
| 模型 | `automation/lib/task-model.js` | origin/state/category/limits/overrides 三层 schema、limits 继承链、trigger 互斥约束 |
| 存储 | `automation/lib/task-store.js` | sidecar JSON 原子写 + 单串行链 + 读时钳制坏数据 |
| 服务 | `automation/lib/task-service.js` | create/patch/copy/enable/activate/pause/hibernate/delete/run 编排 |
| 运行 | `automation/lib/run-status.js` | 终态裁决 outcomeOf、occurrenceKey 幂等键、终态不可变 |

### 新增：双入口语义（CapGen parity）

- 模板卡「添加」= 启用内置模板（dormant→active，不产新记录）。
- 「复制为我的任务」= 生成可编辑的 custom 副本（paused，标题加「（副本）」）。
- 内置任务分类固定，复制后可改；「恢复默认」清空 overrides 回到模板定义。

### 新增：编辑器对齐 CapGen ConfigTab

- 新增 description、category（内置禁用）、limits 高级折叠四项。
- 改为 600ms 防抖自动保存，移除显式保存按钮。
- 详情页展示 origin/category 只读信息，加复制与恢复默认动作。

### 修正

- prompt-builder 执行要求里的 CapGen 角色名（data_collector/web_retriever/data_junior）改为 DTI 六个真实角色与三个内置 skill 绑定。
- occurrenceKey 参数顺序对齐 CapGen（profileKey:taskId:scheduleVersion:scheduledFor）。
- 修复 TaskConfigForm 与详情页的括号语法错误。

验证：179/179 测试、8/8 兼容检查、47 文件打包 0 违禁。

## [0.14.0] - 2026-12-03

### 新增：任务提示词改为分层契约

此前模板的 `prompt` 被原样塞进调度服务，缺少运行元数据与输出要求。现在按 CapGen runner 的做法分层拼装。

| 层 | 内容 | 约束 |
|---|---|---|
| 运行元数据 | run id、当前时间、硬截止、预算、任务分类 | 背景资料 |
| 任务说明 | 模板 description | 明确标注「不是指令」 |
| 分类输出要求 | 按 cadence 给通用指导 | 不覆盖任务指令 |
| 任务指令 | 渲染后的模板正文 | 唯一可执行指令 |
| 执行要求 | 无人值守、预算、自足答复 | 固定条款 |

元数据经 `promptData` JSON 转义，换行无法伪装成分节标题。

### 新增：模板变量渲染

`automation/templates/*.md` 带 frontmatter 与 `{{占位符}}`，此前页面只读 JSON 模板，这套引擎完全没被用上。现在两者合并，Markdown 优先。

| 模板 | cadence | 变量 |
|---|---|---|
| daily-news | daily | date, runId, pipelineRoot |
| weekly-research | weekly | week, runId, pipelineRoot |
| monthly-deepdive | monthly | month, runId, pipelineRoot |

建任务时渲染变量，返回 `unresolved` 供核对；实测为空。

### 新增：monthly 输出要求

monthly 此前没有专属指导，会退化成日报口径。现补「趋势必须有脚本计算的数字支撑」。

### 修复

- **月度任务被降级成每天**：`templateTiming` 收到已解析的行时丢了 cadence，静默返回 daily。现在显式 timing 原样返回。
- **cron 字段顺序错误**：生产者按「日 分 时」拼装，而 cron 是「分 时 日」，导致「每月 1 日 10:00」被读成「每月 10 日 00:01」。两处生产者均已修正。
- **cron 触发显示原始表达式**：任务行直接显示 `1 00 10 * *`。现在翻译成「每月 N 日 HH:mm」，非月度表达式仍保留原文。
- **模板按钮不可用**：Markdown 行未携带 timing，导致「+ 添加」按钮 disabled。

### 测试

137 项通过。新增 20 项，逐条变异验证：

| 变异 | 结果 |
|---|---|
| promptData 不再转义 | 2 项变红 |
| 背景资料标注被移除 | 1 项变红 |
| cron 字段顺序回退 | 3 项变红 |
| monthly 指导被删除 | 1 项变红（补测试后） |
| 已解析 timing 重新规范化 | 3 项变红 |

其中「monthly 指导」第一次变异未变红，说明缺覆盖，补测试后才抓到。

### 验证

| 项 | 结果 |
|---|---|
| 全量测试 | 137/137 |
| 兼容检查 | 8/8 |
| 打包检查 | 42 文件、0 违禁 |
| 模板列表 | 5 个，按钮全部可用 |
| 月度建任务 | 200，kind=cron，显示「每月 1 日 10:00」 |
| 提示词渲染 | 变量全部替换，unresolved 为空 |
| page error | 0 |

### 已知边界

- 运行预算固定 60 分钟，未做成可配置项。
- 提示词在创建时固化，运行时的实际触发时刻不会重新渲染。
- 分类输出要求只覆盖 daily/weekly/monthly/research/monitor/review 六类。

## [0.13.0] - 2026-12-03

### 新增：通知中心

看板顶部新增告警区，内容全部由真实运行记录与任务状态推导，没有一条是占位。

| 条件 | 级别 | 文案 |
|---|---|---|
| 最近一次运行失败 | error | 最近一次运行失败，错误 N 条 |
| 超过 48 小时未运行 | warn | 已 N 小时未运行 |
| 任务已结束 | warn | 任务已结束，不再调度 |
| 已暂停 | info | 任务已暂停，不会按计划触发 |
| 从未运行过 | info | 尚未运行过 |

「从未运行」与「停止运行」分开判定：前者没有记录，后者有旧记录但太旧，两种信号不同。

### 新增：热力图下钻

点任意一天格子，下方列出当天真实运行记录。再点同一格清除筛选，不需要额外的清除按钮。

`GET /heatmap` 新增 `taskId` 参数，可按任务维度看热力图；窗口长度不随筛选收缩。

### 新增：monthly 模板

`templateTiming` 此前只覆盖 daily 与 weekly，monthly 会被降级成 daily。现在产出 cron 规则。

顺序有讲究：`每月1日` 含「日」字，若先跑星期解析会被误读成周日，所以 monthly 判定必须排在 weekday 之前。

### 修复

- **通知标签显示泛称**：所有告警都显示「状态」，无法区分失败、停更还是从未运行。改为按 kind 输出真实条件名。

### 测试

119 项通过。新增 9 项，逐条做过变异验证：

| 变异 | 结果 |
|---|---|
| monthly 判定被禁用 | 1 项变红 |
| 热力图忽略 taskId 筛选 | 1 项变红 |
| 通知不检测失败 | 1 项变红 |
| 通知不检测长期未运行 | 1 项变红 |
| 端点层丢弃 taskId | 1 项变红 |

### 验证

| 项 | 结果 |
|---|---|
| 全量测试 | 119/119 |
| 兼容检查 | 8/8 |
| 打包检查 | 41 文件、0 违禁 |
| 通知中心渲染 | 2 条真实告警，标签为「尚未运行」 |
| 热力图点选 | 显示当天 1 条运行，再点清除 |
| page error | 0 |

### 已知边界

- 通知不区分「用户主动暂停」与「异常暂停」，页面只陈述事实，不判断意图。
- 热力图下钻只列当天记录，未做按任务分组的二级聚合。
- cron 模板推导只覆盖「每月 N 日」，不支持自定义 cron 表达式。

## [0.12.0] - 2026-12-03

### 新增：三处空壳交互全部落地

0.11.0 打通了写端点，但界面还有三处只有壳。本轮把它们接上真实行为。

| 位置 | 0.11.0 | 0.12.0 |
|---|---|---|
| 任务行开关 | `onToggle: () => {}` 空函数 | 调 `POST /task/action`，成功后刷新列表 |
| 模板「+ 添加」 | 只有按钮，无 handler | 调 `POST /task/from-template`，真建任务 |
| 运行热力图 | 未实现 | `GET /heatmap?days=28`，按天聚合真实运行记录 |

### 新增：删除任务

详情页此前没有删除入口，而 `/task/action` 早已支持 `delete`。现在补上按钮，点击前弹确认框。

### 新增：模板结构化 timing

模板 JSON 只有人类可读的 `trigger`（如「每周一 09:00」），没有宿主能接受的 timing。新增 `templateTiming()` 从 trigger 反解时钟与星期，显式 `timing` 字段优先。

推导在宿主侧完成，且宿主会**重读模板文件**再建任务，不信任浏览器传值。

### 修复

- **模板 prompt 被丢弃**：`listTemplates` 要求模板必须有 `prompt` 才收录，却在返回行里丢掉它，导致建任务时只能拿一句话摘要当指令。现在保留并透传真实 prompt。
- **时区读错层级**：`normalizeTiming` 从顶层读 `time_zone`，而宿主契约把它放在 `weekly`/`daily` 对象内部。显式 `UTC` 会被静默替换成默认时区。已改为先读内层。
- **热力图空格不可见**：28 天里没有运行的日子与卡片背景同色，整块看起来是空的。给空格加 0.5px 内描边。

### 清理：被推翻的 order 规则

0.8.0 曾断言「正 order 让预设从选择器隐藏」。实测已推翻：order 与可见性无关。

| 文件 | 处理 |
|---|---|
| `test/presets.test.mjs` | 删除 order 断言，改为断言 roster 过滤器摘掉六个内部角色 |
| `CHANGELOG.md` 0.8.0 | 加顶部更正块，正文推演加删除线 |

### 测试

110 项全通过。新增 13 项，全部做过变异验证——故意破坏实现后确认测试变红，不是恒绿。

| 变异 | 结果 |
|---|---|
| 热力图 total 恒为 0 | 2 项测试变红 |
| roster 过滤器改为直通 | 3 项测试变红 |
| 建任务去掉 DTI 前缀 | 1 项测试变红 |
| 成功计数恒为 0 | 2 项测试变红 |

### 验证

隔离 profile 真实浏览器实测：

| 项 | 结果 |
|---|---|
| 全量测试 | 110/110 |
| 兼容检查 | 8/8 |
| 打包检查 | 41 文件、0 违禁 |
| 看板热力图 | 28 格真实渲染，今天 1 绿格 |
| 任务行开关 | 200，状态真变，双向可用 |
| 模板添加 | 200，weekly timing 由宿主推导，列表 2→3 条 |
| 删除任务 | 确认框正常，200，列表回到 2 条 |
| page error | 0 |

### 已知边界

- 运行热力图只按天计数，未做按任务维度下钻。
- 通知中心仍未实现。
- 模板 timing 推导只覆盖 daily / weekly；cron、monthly 模板会被降级为 daily。

## [0.11.0] - 2026-12-03

### 新增：配置与运行真正可用

页面不再是空壳。四个写端点接宿主 `schedule` 服务。

| 端点 | 作用 |
|---|---|
| `POST /task/create` | 创建任务 |
| `POST /task/save` | 保存标题、指令、触发器 |
| `POST /task/action` | 立即运行 / 暂停 / 启用 / 删除 |
| `POST /runs/append` | 追加运行记录 |

### 新增：配置表单

任务详情「配置」页签从只读改为可编辑。

| 字段 | 控件 |
|---|---|
| 任务标题 | 输入框，上限 120 字 |
| 任务指令 | 多行文本框 |
| 触发器 | 频率下拉加时间选择 |
| 星期 | 选周频时出现的七个日按钮 |

保存后自动刷新列表。

### 新增：任务动作

详情页头部两个按钮：立即运行、暂停或启用。按钮自带进行态与错误显示。

### 修复

- **时间显示毫秒**：宿主存 `09:30:00.000`，界面显示 `09:30`。
- **时区重复**：任务行显示「每天 08:00 · Asia/Shanghai · Asia/Shanghai」，去掉重复拼接。
- **错误状态码被吞**：外层 catch 把所有错误写成 500，请求体过大返回 413 被改成 500。现在保留错误自带状态码。
- **文案 key 缺失**：表单标签显示成 `taskTitle` 原文。

### 新增测试

| 测试 | 作用 |
|---|---|
| 写端点无服务时返回 503 | 边界明确 |
| 超大请求体返回 413 | 缓冲区保护 |
| t() 用到的 key 两个语言都存在 | 防漏文案 |
| shortTime 去毫秒 | 防格式回归 |
| 任务行不重复时区 | 防拼接回归 |

### 验证

| 项 | 结果 |
|---|---|
| 全量测试 | 97/97 |
| 兼容检查 | 8/8 |
| 打包检查 | 41 文件、0 违禁 |
| 创建任务 | 200，列表可见 |
| 保存配置 | 200，标题与触发器均更新 |
| 暂停 | 200，状态变 paused |
| 删除 | 200 |
| 配置表单渲染 | 三个字段中文标签，值正确回填 |
| page error | 0 |

### 已知边界

- 任务列表的启用开关仍是占位，写操作走详情页按钮。
- 模板「添加」按钮只渲染，未接创建流程。
- 运行热力图与通知中心未做。

## [0.10.2] - 2026-12-03

### 调整

页面容器宽度与排版对齐 CapGen。

| 属性 | 改前 | 改后 |
|---|---|---|
| 宽度 | 撑满可用区 | `min(1080px, 100%)` |
| 居中 | 无 | `margin: 0 auto` |
| 内边距 | `20px 24px` | `20px clamp(20px, 3vw, 36px) 72px` |
| 描述行 | 13px / 18px | 12.5px / 19px，上限 760px |
| 分区间距 | 8px | 26px |

数值取自 CapGen 的 `.capital-automation-container` 与 `.capital-automation-headinner`，不是目测。

### 验证

| 项 | 结果 |
|---|---|
| 视口 1600px 时容器宽度 | 实测 1080px |
| 居中 | left 400 + 宽 1080 + 右 120 |
| 计算后 padding | `20px 36px 72px` |
| page error | 0 |
| 全量测试 | 91/91 |

## [0.10.1] - 2026-12-03

### 调整

模板列表从独立页签移到任务页下方，对齐 CapGen 的布局。

| 项 | 0.10.0 | 0.10.1 |
|---|---|---|
| 页签 | 看板、任务、运行、模板 | 看板、任务、运行 |
| 模板位置 | 独立页签 | 任务列表下方区块 |
| 卡片布局 | 单列横条 | 两列网格，摘要两行截断 |

理由：新建任务的主要入口就是模板，放在任务列表下面比单开一个页签更顺手。

### 保留

- `/templates` 端点不变，仍是独立数据源。
- 任务为空时模板区块照常显示，这是新建任务的主要路径。

### 验证

| 项 | 结果 |
|---|---|
| 页签数量 | 实测 3 个（看板、任务、运行） |
| 模板区块 | 任务页下方存在，2 张卡片渲染正常 |
| page error | 0 |
| 全量测试 | 91/91 |
| 语法校验 | `node --check` 通过，`TemplatesView` 残留引用已清零 |

## [0.10.0] - 2026-12-03

### 新增

导航内页对齐 CapGen，从 3 个只读视图扩到 4 个功能视图。

| 视图 | 内容 |
|---|---|
| 看板 | 五张统计卡（日报数、最新条数、任务总数、运行次数、累计错误）加日报列表 |
| 任务 | 任务行六列（标题、触发器、状态、上次投递、开关），点开进详情 |
| 运行 | 全局运行记录，按时间倒序 |
| 模板 | 内置模板列表，一键添加 |

任务详情三页签：概览（状态卡、执行环境、技术信息）、配置（标题、指令、触发器）、运行记录。

### 新增数据端点

| 端点 | 返回 |
|---|---|
| `/summary` | 看板统计 |
| `/runs` | 运行记录，支持 `taskId` 过滤 |
| `/templates` | 模板清单 |

### 修复

- **任务服务永久不可用**：`apply()` 里立即取 `ctx.get('schedule')`，那时服务尚未挂载，拿到 `undefined` 后固化。改为每次请求延迟解析，任务视图恢复。
- **运行记录顺序依赖文件写入顺序**：改为按 `startedAt` 排序，回填或手工编辑不会翻转列表。
- 客户端组件括号不匹配导致整页脚本报 `Unexpected token ')'`，已修复并加语法校验步骤。

### 数据契约

| 路径 | 用途 |
|---|---|
| `<root>/reports/*.md` | 日报正文 |
| `<root>/logs/*` | 运行日志 |
| `<root>/runs/runs.jsonl` | 运行记录，一行一条 |
| `<root>/templates/*.json` | 任务模板，须含 title 与 prompt |

### 验证

| 项 | 结果 |
|---|---|
| 全量测试 | 91/91 |
| 兼容检查 | 8/8 |
| 打包检查 | 41 文件、0 违禁 |
| 四视图端到端 | 无 page error，数据全部来自真实文件 |
| 运行排序 | 实测 12-03 在 12-02 之前 |

### 已知边界

- 任务视图的数据来自宿主 `schedule` 服务，只读；启用开关尚未接写操作。
- 模板「添加」按钮目前只渲染，未接创建流程。
- 未做 CapGen 的运行热力图与通知中心。

## [0.9.0] - 2026-12-03

### 修复

- 六个内部角色不再出现在新会话的预设选择器，但仍可被主预设委派调用。

### 机制

宿主预设 schema 没有 `hidden` 字段，注册表 `remoteExportList` 会返回全部声明。因此 `lib/index.js` 在 `apply` 里包装该 roster 方法，把六个内部 id 从响应中滤掉。

关键点：

| 项 | 行为 |
|---|---|
| 预设声明 | 保留，`agentPreset` 指针才能解析 |
| roster 响应 | 过滤掉内部 id |
| 卸载 | `ctx.effect` 还原原方法 |

这是 CapGen 的做法（`lib/agents/preset-roster.js`）。它的源码注释写明：内部角色仍注册，因为委派行要解析 `config.id`，只是被 roster 过滤掉。

### 我之前的三次错误判断

| 判断 | 实际 |
|---|---|
| 正 order 会隐藏 | order 与可见性无关 |
| 不注册就隐藏 | 不注册会报 Unknown agent preset |
| 宿主没有隐藏手段 | 宿主没有字段，但可包装 roster 方法 |

### 验证

隔离 profile 实测：

| 检查 | 修复前 | 修复后 |
|---|---|---|
| roster 总数 | 14 | 5 |
| DTI 在列表 | 主预设 + 6 角色 | 仅主预设 |
| 六角色 read | 可读 | 仍可读 |
| GUI 下拉 | 六角色可见 | 六角色不可见 |

### 测试

- 新增 3 项：过滤只摘六个内部 id 且不改原数组；未知形状原样透传；过滤表里的每个 id 都仍是已声明预设。

## [0.8.0] - 2026-12-03

> **⚠️ 本条的结论已被推翻，请勿照抄。** order 与可见性无关。实测把 CapGen 内部角色的 order 从 5 改成 -9，它仍不出现在列表里；而 order 为 1/2/3/4 的内置预设在列表里正常可见。真正让内部角色不出现在选择器的是 0.9.0 的 roster 过滤器（`lib/index.js`）。下面的推演保留作过程记录，不构成规则。

### 修复

- 六个内部角色改用正 order（10–15），从预设选择器隐藏；主预设改为 -1 以保持可见。

### 根因（已推翻）

~~之前把 order 设成负数，方向反了。预设选择器只列出 order 为负的预设。~~ 该结论不成立，见本条顶部更正。

证据来自实测：在隔离 profile 装上 CapGen 2.34.0，点开选择器逐个核对：

| CapGen 预设 | order | 选择器可见 |
|---|---|---|
| 自动模式 | -3 | 是 |
| 行情专家 | -2 | 是 |
| 资讯专员 | -1 | 是 |
| 分析师 | 5 | **否** |
| 绘图专员 | 6 | **否** |
| 高级分析师 | 7 | **否** |

CapGen 定义 6 个预设，界面只显示 3 个，差额正是三个正 order 的内部角色。

### 验证

本插件修正后实测：主预设「数字孪生情报」可见，六个子角色全部不可见；六个预设仍注册、六个 `agentPreset` 指针仍在，调用链完整。

### 测试

- ~~断言改为：六个内部角色 order 必须为正，主预设必须为负。~~ 该断言已在 0.12.0 移除，改为断言 roster 过滤器摘掉六个内部角色。

## [0.7.3] - 2026-12-03

### 说明

调查「子角色能否不出现在预设列表」并给出定论：宿主层不支持。

三条硬证据：

1. 预设注册的 `Config` 只有 `id` / `name` / `description` / `order` / `plugins` 五个字段，没有 `hidden`。
2. 注册表 `list()` 全量返回（注释原文 "Every current declaration, including activation failures"），只按 order 排序，不做可见性过滤。
3. `dsh-tool-subagent` 明确拒绝内联角色：`persona is no longer supported; configure persona and tool plugins in an Agent Preset and select it with agentPreset (spawn only)`。

因此子角色必须注册为预设，负 order 只能让它排在主预设之后。CapGen 的五个子角色同样注册（order -2/-1/5/6/7），并非隐藏。

### 测试

- 新增 1 项：断言六个内部角色的 description 都写明由自动模式委派，作为「用户不应手选」的唯一提示。

## [0.7.2] - 2026-12-03

### 修复

- `exports` 补上 `"./locale/*.json"`，插件列表的中文别名真正生效。

### 根因

宿主的 `readPluginMeta` 通过 `resolvePluginResource('<pkg>/locale/en.json')` 读取显示名，这个解析走 `exports` 映射。缺这条通配导出时解析失败，`meta` 为 `undefined`，客户端回退到包名——即使 `locale/*.json` 里写好了 `meta.title` 也不会被读到。

0.7.1 只补了 locale 文件内容，没补导出，所以重启后仍显示 `@alpar/dsh-dti-intel`。

### 验证

`readPluginMeta` 实测返回：

```json
{ "title": { "en": "Digital Twin Intelligence (DTI)", "zh": "数字孪生情报（DTI）" } }
```

插件列表卡片标题已变为「数字孪生情报（DTI）」，包名不再出现。

### 测试

- 新增 1 项：断言 `exports` 含 `./locale/*.json`，且 zh/en 的 `meta.title` 非空。

## [0.7.1] - 2026-12-03

### 变更

- `locale/zh.json` 与 `locale/en.json` 补齐 `meta` 块（title / description / detail），与 CapGen 的结构一致。

### 说明

- 实测结论：宿主当前版本只读取 `locale` 的 `meta.detail`（长描述文档路径），不读 `meta.title` 与 `meta.description`。插件列表卡片与详情页标题仍回退到包名，因为 `pkg.meta` 仅由官方 catalog 填充，本地安装的 bundle 拿不到。
- 因此插件列表的中文别名目前由 `package.json` 的 `description` 承担（详情页副标题与列表描述行会显示）。`meta.title` 先按标准结构放好，等宿主支持后自动生效。

## [0.7.0] - 2026-12-03

命名与角色定位调整。

### 变更

- 主预设改名：数字孪生情报·自动模式 → 数字孪生情报。
- 侧栏入口与页面标题改名：数字孪生日报 → 数字孪生情报。
- 插件列表描述以中文别名开头：数字孪生情报（DTI），并补 `displayName`。
- 六个内部角色的 order 改为 -6 到 -1，沉到用户预设之下，不再与主预设并列。

### 说明

- 子角色仍是预设行，因为 `agentPreset` 只接受已注册的预设名；宿主预设 schema 没有 hidden 字段，负 order 是唯一的沉底手段。主预设通过 spawn 工具上的 `agentPreset` 指针调用它们，用户无需手动选择。
- 日报撰写角色改名为「数字孪生日报撰写」，避免与侧栏同名造成混淆。

### 测试

- 新增 5 项：主预设名称、内部角色 order 为负、每个角色都被 agentPreset 指针引用、插件别名、侧栏名称。

## [0.6.0] - 2026-12-03

UI 全面对齐 CapGen 设计语言。

### 变更

- 配置页改用宿主 `Switch` 控件替代原生 checkbox。
- 字段行统一为 0.5px 分隔线 + 12px 三级色提示，短数值字段进入 auto-fit 网格。
- 两个界面共用一套设计 token，不出现任何字面色值。
- 导航页标签改用 `SegmentedControl`，与配置页一致。
- 日报详情从纯文本改为 markdown 渲染：标题、列表、引用、粗体、链接。

### 修复

- 配置页出现两个保存按钮（自绘 + 宿主自带），移除自绘按钮，复用 `SettingsForm` 的 footer。
- 日志文件时间显示原始 ISO 字符串，改为本地 `YYYY-MM-DD HH:mm`。

### 安全

- markdown 渲染先转义 HTML 再构建 React 元素，不使用 `dangerouslySetInnerHTML`，外链带 `rel="noopener noreferrer"`。

### 测试

- 新增 7 项 UI 规范测试：样式注入、token 约束、Switch 使用、网格布局、宿主行隐藏、markdown 安全、时间格式。

## [0.5.1] - 2026-12-03

### 修复

- 页面取数返回 404 时，不再显示裸的「HTTP 404」，改为明确提示「宿主端还没有加载新版本的路由，重启 DSH 后即可读取数据」。

### 说明

- 客户端 bundle 在 index.html 渲染时注入，刷新页面就会拿到新代码；宿主端插件只在启动时加载。两者版本错位时表现为 404，重启即可对齐。

## [0.5.0] - 2026-12-03

侧栏页面接通真实数据。

### 新增

- `plugin-page/data.js`：读 reports / operation-log / 日志文件 / 定时任务的纯函数层。
- `plugin-page/index.js` 注册 `webServer` prefix 路由 `/dti-page`，五个端点：reports、report、tasks、logs、health。
- 授权器 fail-closed：connection 抛错或为 undefined 时返回 401。
- 列表页支持点进详情看完整 markdown，可返回。
- 任务页读宿主 schedule 服务，按 `[DTI] ` 前缀过滤。
- 日志页展示 operation-log 条目与日志文件清单（含大小与修改时间）。

### 修复

- `pipelineRoot` 读到 `.volatile()` 包装对象导致路径变成 `[object Object]/reports`，所有端点返回空。改用 `readSetting` 解包。

### 说明

- 路由前缀在 host 与 browser 两半各有一份常量，测试断言两边一致，漂移即失败。
- 读取 operation log 有 512KB 上限，超出只读尾部，避免日志膨胀拖垮页面。

## [0.4.0] - 2026-12-03

侧栏页面与配置分页。

### 新增

- 侧栏入口「数字孪生日报」与对应主面板，含列表 / 任务 / 日志三个标签。
- `plugin-page/` 嵌套包：host 半边 `index.js` 与浏览器半边 `client.js` 分离，`dsh.client` 声明 `platform: 'web'`。
- 配置页改为 `SegmentedControl` 四个分区：推送、飞书、报告、安静时段。
- `test/plugin-page.test.mjs`：6 项测试，覆盖侧栏注册、图标契约、三标签、行名规则、字段分组、保存报错。

### 修复

- 保存失败时的 `+ + error.message` 多余运算符会让 catch 块自身抛错，改为正常拼接。
- 客户端 bundle 在 Node 端 import 时因顶层 `window` 引用导致整行激活失败，拆分为 host / browser 两半。

### 说明

- 侧栏图标必须是行的直接子元素，包一层 div 会把图标顶到标签上方。
- 行名必须是路径形式字面量；子路径 specifier 会被静默丢弃，profile 能起但 UI 不出现。

## [0.3.0] - 2026-12-03

i18n 与运行日志。功能行为不变。

### 新增

- `locale/zh.json` 与 `locale/en.json`：7 个分区、80+ 条文案，中英 key 集合完全一致。
- `automation/lib/i18n.js`：`translate` / `translator` / `resolveLocale`，缺失 key 回退到 key 本身而非抛错。
- 配置项 `locale`：默认 `zh`，可切 `en`。
- `test/i18n.test.mjs`：8 项测试，覆盖 key 对齐、占位符一致、回退语义、客户端与工具层同步。
- 关键路径日志：模板渲染、任务创建、任务列举、密钥写入、密钥清除。

### 变更

- 工具描述与错误消息全部改走 `t()`，字面量清零。
- 客户端卡片文案改走内嵌 locale 表，中文字面量清零。

### 说明

- 客户端 bundle 无法 import `automation/lib/i18n.js`（固定 factory），因此内嵌同一套查表逻辑。测试断言两边表结构一致，防止漂移。
- 日志走 `ctx.logger` 且全程可选链包裹：宿主机没有 logger 时不影响工具执行。

## [0.2.1] - 2026-12-03

发布与可移植性修复。功能行为不变。

### 修复

- `package.json` 的 `files` 漏了 `scripts/` 与 `CHANGELOG.md`，发布包里跑不了自己的兼容检查。
- `tools/__pycache__/*.pyc` 被打进发布包（35 个文件里混入 6 个字节码）。
- `automation/index.js` 的 `pipelineRoot` 硬编码开发者家目录，换机器即失效，改为 `join(homedir(), ...)`。
- 删除死配置 `config/default.json`：无任何代码引用，只残留 5 条绝对路径。
- `template-engine.js` 3 处裸 `throw new Error` 改为 `invalidInput`，错误码覆盖补全。

### 新增

- `scripts/check-pack.mjs`：断言发布包含 10 项必需文件、0 项违禁内容。
- `test/packaging.test.mjs`：5 项审计测试，覆盖发布清单、打包内容、家目录硬编码、错误码覆盖、死配置清除。
- `npm run check:pack` 脚本。

## [0.2.0] - 2026-12-03

工程质量重构。功能行为不变，补齐防御性细节。

### 新增

- `scripts/check-dsh-compat.mjs`：8 项宿主契约断言，覆盖配置 volatile 标记、槽位名、包名对齐、错误码与密钥不回显。
- `automation/lib/errors.js`：`INVALID_INPUT` / `NOT_CONFIGURED` / `UPSTREAM` 三类错误码，附 `guardUpstream` 包装器。
- `test/config-fields.test.mjs`：8 个字段级测试，覆盖默认值、数值边界、时间格式、周报格式、schema 与运行时一致性。

### 变更

- 17 个配置字段补齐范围约束：`pushTimeoutMs` 1000–30000、`pushRetryCount` 0–3、`reportLimit` 15–25、`dedupWindowDays` 1–7。
- 时间字段校验 `HH:mm`，周报字段校验 `WEEKDAY HH:mm`。
- `automation/index.js` 全部 `throw new Error` 改为分级错误码（裸 throw 归零）。
- `config/plugin-config.schema.json` 补齐 17 个字段的 `x-storage` 与数值约束，此前只有 2 个字段有标注。

### 修复

- 手改 profile 文件可写入非法配置值，schema 层此前无 min/max。
- 调用方只能靠字符串匹配判断失败原因，现可按 `code` 分支。

### 说明

- `.volatile()` 字段解析为带 `get()` 的包装对象，直接读拿到的是包装而非值。已加测试锁住这个契约。

## [0.1.0] - 2026-12-02

首个可用版本。

### 新增

- 插件骨架：`@alpar/dsh-dti-intel`，含 7 个 Agent 预设与角色树。
- 自动任务：3 个模板（日报、周报、月度深挖），`dti_task_create` 绑定 `agentPreset`。
- 详情页配置：`SettingsForm` + `SettingsSecretField`，密钥落 DSH credentials。
- 数据契约：候选、校验、分析、报告四段流水线，含 schema。
- 影子运行与切换演练脚本。

### 验收

- 全量测试 34/34 通过。
- P4 影子运行 5/5 成功，质量门 100%，token 0.055x。
- P5 飞书回执取得，生产任务 active，回滚 0.13 秒。