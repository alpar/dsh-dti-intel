---
name: dti-news-protocol
description: DTi 私人情报站采集与验收协议：来源分工、候选字段、去重、日期窗口、来源分级。
---

# 采集与验收协议

## 0. 取数入口（Source Gateway）

- 每个运行会话首次取数前调一次 `dti_source_state()`：返回 `revision`、当前角色的 `sources`（id / actions / state / budget）与 blocked 原因。设置未变时沿用结果。**gateway 源只用它列出的 source，不要用硬编码渠道。**
- 综合网页检索直接调用宿主 `web_search` 工具（走宿主 web 服务，不占 gateway 预算，也不写 sourceObservation）。其余源走 gateway：`dti_source_call({source, action, query?, since?, until?, limit?})`；多主题用 `dti_source_call_batch({calls:[...], concurrency?})`（≤16 条、并发≤4、同源≤2、重复去重）。
- 抓已发现 URL 的正文 / 详情页，通道按序取用：① gateway `webfetch`（`dti_source_call({source:"webfetch", action:"fetch", url})`，采集与验收角色都可用，宿主直连 HTTP）；② 宿主 `web_fetch` 工具（仅 collector-cn 可用，走模型服务的 fetch 后端）。①失败再试②；两者都失败时用 `web_search` 重定位，再回①。
- 宿主 `web_fetch` 报 `DeepSeek API error (HTTP 404): failed to fetch URL`，表示其 fetch 后端取不到该 URL（patents.google.com、toutiao.com、36kr.com、arXiv API 等站点常见），不是本机配置问题：不要改 `fetchBaseURL`、不要反复重试，直接改走 gateway `webfetch`。
- 会话沙箱（bash / run_code / python）没有外网出口：禁止用它抓网页、探测连通性或「等冷却」。外网只有三条通道：宿主 `web_search`、宿主 `web_fetch`（collector-cn）与 gateway。
- 检索与取数只使用宿主 `web_search`、`web_fetch` 与 gateway 基础动作，不调用 `advanced_search`、`multi_search`、`platform_search`、`domain_search`、`research`。
- 错误按 `error.kind` 处理：`disabled` / `role_not_granted` / `capability_denied` / `credential_missing` / `budget_exhausted` / `temporarily_blocked` → skip，不重试；`rate_limited` / `timeout` / `network` 可退避 1 次；`auth` / `quota` / `blocked` / `config` → 记 fail 并报告。
- `source_health` 由 gateway 自动记录 observation，**无需也不应手写**。`items[]` 是 SourceItem：title、url、source、publishedAt、summary、lang、tier、author、firstPublish*、publishedAtConfidence、uncertainty。

## 1. 采集分工
- collector-cn：微信公众号、B站、中文新闻线索（具体 source id 以 `dti_source_state` 返回为准）。
- collector-en：Google News EN、Bing News RSS、Hacker News、GitHub、英文科技媒体。

一个来源只能归一个采集角色，禁止重复抓取。Sogou 可作中文网页检索的备份（可能撞验证码）；主用 `googlenews` 的 site: 查询。

## 2. 候选字段
candidate_id、title、url、source、published_at、first_publish_at、first_publish_url、first_publish_evidence、published_at_confidence、lang、snippet、query、fetched_at、source_health、source_tier、uncertainty、event_date、primary_url。

`primary_url` 是一手原文地址（官方新闻稿、政府/监管公告、财报、release 页）；只有二手稿时留空，并把 `source_tier` 标为 media 或 aggregator。

`first_publish_at` 是事件首发时间（带时区偏移）；`first_publish_url` 是首发页；`first_publish_evidence` 写清页面时间戳或原文日期。主批与补采批次必须使用同一组字段名，不得把补采改成 `published_at` 的同义新名。`published_at` 只表示本条候选的页面发布时间。

source_tier：official / media / aggregator / community。
uncertainty：high / medium / low / unknown——来自 adapter 的 uncertainty 或正文核验；没有依据不得断言。
event_date：从正文提取的事件日期；publishedAt 只是搜索字段，不等于首发。

## 3. 来源健康（gateway 自动记录）

- **不手写 source_health**：每次 `dti_source_call` / batch 后，gateway 自动写 `sourceObservations`（outcome=ok / partial / fail / skip + errorKind）。
- 一轮的 source_health 由这些 observation 派生：status（ok / fail / skip）、count、error。
- skip 不进成功率分母；partial 计 fail。
- 不得静默跳过失败源；gateway 已记录的 skip/fail 要在报告口径里说明。

## 4. 去重规则
脚本对每条候选给三档判定，不是两档：
- `dup`：自动丢弃。命中精确标题、归一化 URL（已去 scheme 与 `www.`）、两个以上共同实体或标识、或标题高度重合。
- `near`：保留但进「疑似重复」清单。只命中一个共同实体，或标题重合度落在灰区。**必须逐条复核，不能当成已去重。**
- `keep`：无命中。

单个实体共现不构成丢弃理由：同一家公司的不同事件会被误杀。判重按归一化实体与词边界匹配，不做子串匹配（避免 `ace` 误命中 `space`、`race`）。

跨语言同一事件由 `verify_candidates.py` 的 `cross_lang_pairs` 输出：中英两条都保留，较晚的一条带 `cross_lang_of`。拿到配对后必须用双语交叉核对金额、条数与首发日期，报告里合并成一条或互为佐证；不能因为脚本没输出配对就默认两路没有交集。

历史语料按日期取窗口内的全部报告标题（日期取文件名，缺日期用文件 mtime），再加去重库；不按文件名倒序截取固定前几份，避免混入 `operation-log.md` 或周报而漏掉当日日报。

别名表在包内 `pipeline/entity_aliases.json`，脚本按自身目录读取它。要用自定义表，用 `--aliases` 指到自己的文件，不要把别名表复制进 `tools/`。

## 5. 日期窗口
- 基准窗口最近 24 小时；`date` 只是文件名与标题用的日期标签，不是窗口起点。
- 窗口按运行时时区计算（默认 `Asia/Shanghai`），英文源的原生 UTC / 美东时间先换算再比对。
- **宁可放宽，不要空窗。** 24 小时只是下限，不是硬上限：碰上周末、法定假日、长假、或源站非工作时段发布稀疏，把窗口往前放宽到 48 至 72 小时，补足条数。
- 判断是否放宽看实际产出：候选不足目标下限时先放宽窗口，再考虑说明缺口；不要因为「超过 24 小时」就把有用资料丢掉。
- 放宽时优先取窗口内更新的事件；旧文只作为背景引用，不进当日主条目。
- 首发时刻不确定的候选照常收入，标 `published_at_confidence: low` 交 verifier 判断，不要直接退。
- Google News 与聚合页会回灌旧文，必须按 event_date 核验首发日期。
- `dti_source_call` 的 `since` 用运行日减一天的绝对日期（ISO 8601）；按 source 支持的 actions 调。
- 禁止自动路由加长串关键词；每主题 3 到 5 个词，最多 2 次查询。
- low uncertainty 不进候选；medium 必须取原文核验正文（`dti_source_call({source:"webfetch", action:"fetch", url})` 或直接读原文）；high 可进初筛。
- 旧闻不是禁止项：放宽窗口后收入的事件只要在窗口内、且是窗口内最新进展即可；真正的旧闻（窗口外、已被更新覆盖）才降为背景。
- 条数不够时优先放宽窗口取新料，不要用窗口外的旧闻充数。

## 6. 来源分级
- A / official：官方发布、监管文件、公司博客、论文原文。
- B / media：主流媒体、通讯社、行业媒体。
- C / aggregator：聚合站、转载稿、搜索摘要，仅作线索。
- community：社媒、论坛；无一手证据不得进正文。
- aggregator 与 community 必须有官方或媒体来源佐证，才能升级为候选。

## 7. 统计闭合
raw = dup + out_of_window + ineligible + eligible。
不闭合不得输出 keep 结论。
`near_dup` 是 eligible 的子集，不参与闭合：它是要复核的提醒，不是第四种去向。

## 8. 调用预算（Source Gateway）
- 预算以本会话首次 `dti_source_state()` 返回值为准（每源默认 8 个唯一 call，`settings.budget` 可覆盖）。
- 批量优先：`dti_source_call_batch({calls, concurrency:4})`——≤16 条、并发≤4、同源并发≤2；重复参数自动去重。
- `budget_exhausted` / `temporarily_blocked` 不重试；`rate_limited` / `timeout` / `network` 可退避 1 次。
- 每轮必须记录 uncertainty、source_tier、event_date 的统计摘要。

## 9. 采集面与检索路径

采集员的 persona 只给渠道名，不给检索式。这一节是渠道名的展开：哪个通道用什么方式查、失败怎么降级、哪些源必须回溯一手。不要去找 `sources.yaml`，工作区里没有这个文件。

### 9.1 中文通道

| 通道 | 检索方式 | 失败处理 |
|---|---|---|
| 综合新闻 | 直接调宿主 `web_search` 工具（query=主题），同一主题最多 2 次 | 换 `googlenews`；仍无结果记 fail |
| Sogou 网页 | `dti_source_call({source:"sogou", action:"search", query})`，可能撞验证码 → blocked | blocked 时换 `googlenews` 的 site: 查询，不要连续重试 |
| 微信公众号 | `dti_source_call({source:"wechat", action:"search", query})`（Google News RSS site:mp.weixin.qq.com） | 无返回记 fail；不要把「微信未成条」写成线索缺口 |
| 今日头条 | `dti_source_call({source:"toutiao", action:"search"})` | 只回旧文时记 skip 并注明首条日期 |
| B 站 | `dti_source_call({source:"bilibili", action:"search", query})`，只取有明确发布日期且在窗口内的视频 | 全是通识/教程类无日期视频 → skip；不当成事件缺口 |

中文源 24 小时内无独立发布时，按第 5 节把窗口放宽到 48 至 72 小时，再判断是否真空窗。

### 9.2 GitHub 原生发布（英文）

GitHub 是代码与发布的原生一手源，但网页搜索只回 issue、镜像和 SEO 页。走 gateway 的 `github` source：

```text
dti_source_call({ source: "github", action: "latest", query: "<主题或仓库关键词>", limit: 5 })
```

- 返回 SourceItem：title（full_name）、url（html_url）、publishedAt（updated_at）、summary（description）、author（owner.login）。
- 仓库的 `updated_at` 只是活跃信号，不是发布：只有 release 对象能算一手发布，仓库条目要标 `published_at_confidence=low`。
- GitHub 数据源只用 gateway 调用，不调用 `dti_script_run({script:"collect_github"})`。
- token 的取法：配置卡「数据源」→ GitHub 详情的「凭据」块写入 `GITHUB_TOKEN`；gateway 内部读取，**不要把 token 写进 args、环境变量或临时文件**。
- 失败按 `error.kind`：`rate_limited`（403 且消息含 rate limit，匿名配额用尽）、`auth`（401，token 无效或过期）、`blocked`（403 权限不足）。`error.kind` 里带 `retryable`；不要把 rate_limited 当成「窗口内无发布」。
- PAT 最小权限：GitHub 用 fine-grained token，仅授予 public repository 的 `Contents: Read-only`；classic token 读公开仓库可不需要任何 scope，同样设短有效期。
- 把 gateway 返回的 github items 并入 `candidates_en.json` 的 candidates 数组。

### 9.3 arXiv 论文与配套代码

论文本身是预印本口径，不等于可复现。对每条世界模型/数字孪生论文：

1. 用 `dti_source_call({source:"arxiv", action:"search", query:"<论文标题>"})` 拉论文；再用 `dti_source_call({source:"github", action:"latest", query:"<论文标题>"})` 搜同名或描述匹配的仓库。
2. 找到官方仓库：记为 `official`，并注明是代码发布还是仅 README。
3. 找不到官方仓库：候选里写「未找到官方代码」，不要把论文摘要改写成「已开源」。
4. 有第三方复现仓库时单独记一条 `community`，与官方仓库分列，不合并数字。

### 9.4 招投标与专利（tender-cn / patent）

两个 source 都是公开、免凭据的结构化检索，面向招投标、中标与专利监测任务；默认已授权给中文采集，`patent` 同时默认授权给英文采集，两者都可授权给验收。

```text
dti_source_call({ source: "tender-cn", action: "search", query: "数字孪生", since: "2026-12-14", until: "2026-12-21", limit: 20 })
dti_source_call({ source: "patent", action: "search", query: "数字孪生", since: "2026-12-14", until: "2026-12-21", limit: 20 })
```

- `tender-cn` 返回全国公共资源交易平台的公告记录：title、url（详情页）、publishedAt（发布日期，+08:00）、summary（公告类型 · 省份 · 城市 · 交易平台）、source、lang=zh、tier=official；另带结构化字段 noticeType（公告类型）、noticeTypeCode、province、city、platform。一次返回至多 20 条；用 `since` 与 `until` 同时给定时按公告日期过滤，只给一个边界时源站不认半区间，适配器按近期窗口取回后再按日过滤。
- 招投标监测：collector 把 `tender-cn` 结果写入候选时保留结构化字段——`领域`、`类型`（招标 / 中标 / 更正等）、`采购人/招标人`、`中标人/成交供应商`、`项目名称`、`地区`、`关键日期`（`发布日期`、`截止日` 等）、`金额`、`来源链接`、`来源平台名`、`关联点`；没有的写 `None`，拿不到的不要推测。核验后由 `build_monitor_index` 用这些字段生成可写作的索引（`monitor_index.md` / `.json`），writer 不再手工翻候选重组。
- **招投标范围只做中国大陆境内**：只收录国内招标采购、中标成交与合同公告（全国公共资源交易平台、中国政府采购网、省市级公共资源交易中心、央企 / 高校 / 医院等采购官网）。不采集、不纳入 SAM.gov、GOV.UK、TED 等海外招标；招投标监测任务只派 collector-cn，collector-en 不负责海外招标。`build_monitor_index` 还会按来源 / 域名 / 地区过滤海外条目，记在 `excluded_non_domestic`。专利监测仍按全球口径。
- `patent` 返回 Google Patents 的专利记录：title、url（`https://patents.google.com/patent/<公开号>/<语言>`）、publishedAt（公开日）、summary（公开号 · 申请人 · 发明人 · 申请日 · 摘要片段）、author（申请人）、source、tier=official。一次返回至多 10 条；`since` / `until` 按公开日闭区间过滤。该接口对连续请求敏感，503 会映射为 `rate_limited`（可重试一次，仍失败按缺口记录）。需要详情页或摘要全文时用 gateway `webfetch` 抓取：宿主 `web_fetch` 对 patents.google.com 常返回后端 404，不要反复重试。
- 公告类型（采购公告 / 中标公告 / 合同 / 结果公示 / 招标公告）不在结构化字段里，按 title 与 summary 归类；不要凭标题猜金额或中标人，正文缺失时写未披露。
- 失败按 §0 的 `error.kind` 处理：`rate_limited` 可退避重试 1 次；`blocked`（验证码）/ `bad_response` 不重试，改走 `web_search` 与 `webfetch` 回查一手公告或专利页，并在信息缺口里说明。不要把源失败写成「无新增」。
- **`tender-urls`（招投标URL采集）不是检索源**：它是覆盖清单，调用只会返回 `error.kind=manual_access`，这是设计如此，不是故障。要取这些站的公告，先看它的入口页清单（数据源详情里逐条列出，带站点名与检测状态），再用 `web_search` 或 gateway `webfetch` 抓该站正文（collector-cn 可用宿主 `web_fetch`）；来源写站点名，原文链接写抓到的公告地址。
- 入口页清单的检测结果是取数可行性的依据：状态「有正文」可直接抓；标注「渲染」的站点是单页应用（Vue / 政采云），直接抓 HTML 只有空壳，需用能渲染页面的方式取证；「无正文」或「取数失败」（如 WAF 返回 412/405）说明该站当前抓不到，应换该省可直连的上级平台或改走 `web_search`。任何情况下都不要据渠道名编造条目，取证失败写进完整性说明，不得写成「无新增」。
- 其它一手来源（中国政府采购网、各级公共资源交易平台、央企采购平台、CNIPA、USPTO、EPO、WIPO PATENTSCOPE、Lens.org）仍可用于补充与回查。

### 9.5 一手回查

涉金额、融资、估值、政策、监管、标准的条目，二手稿只能当线索。按这个顺序回查：

1. 公司 newsroom / press release / IR 页面。
2. 政府、部委、监管机构公告（含公报号、文号）。
3. 交易所公告、财报、招股书。
4. 学术论文原文（arXiv abs 页、DOI）。

取到一手后写 `primary_url`，`event_date` 用原文的 `datePublished` 或公告日期，不沿用转载页日期。取不到一手时：`source_tier` 降为 media，`uncertainty` 写明缺哪一手，报告里标「据 X 报道，未获一手核验」。不能把「媒体转述 + 缺日期」直接当无事件剔除。

### 9.6 日期缺失

`event_date` 在窗口内、但 `published_at` 只能确定到日或无法确定时：

- 保留候选，`published_at` 写已知的最细粒度，`published_at_confidence` 标 `low`。
- 在 `uncertainty` 写明「日期仅到日/来自转载页」。
- 交 verifier 回溯首发；不要因为日期不全在采集端直接丢掉。
