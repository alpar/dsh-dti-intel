---
name: dti-news-protocol
description: DTi 新闻情报站采集与验收协议：来源分工、候选字段、去重、日期窗口、来源分级。
---

# 采集与验收协议

## 1. 采集分工
- collector-cn：dsh-free-search 网页搜索、Google News 中文、微博、微信公众号、B站线索。
- collector-en：Google News EN、Bing News RSS、Hacker News、GitHub、Reddit、英文科技媒体。

一个来源只能归一个采集角色，禁止重复抓取。Sogou/Bing 直连默认关闭，只作兼容备份。

## 2. 候选字段
candidate_id、title、url、source、published_at、first_publish_at、first_publish_url、first_publish_evidence、published_at_confidence、lang、snippet、query、fetched_at、source_health、source_tier、uncertainty、event_date、primary_url。

`primary_url` 是一手原文地址（官方新闻稿、政府/监管公告、财报、release 页）；只有二手稿时留空，并把 `source_tier` 标为 media 或 aggregator。

`first_publish_at` 是事件首发时间（带时区偏移）；`first_publish_url` 是首发页；`first_publish_evidence` 写清页面时间戳或原文日期。主批与补采批次必须使用同一组字段名，不得把补采改成 `published_at` 的同义新名。`published_at` 只表示本条候选的页面发布时间。

source_tier：official / media / aggregator / community。
uncertainty：high / medium / low，来自 advanced_search 的 meta.uncertainty。
event_date：从正文提取的事件日期；publishedAt 只是搜索字段，不等于首发。

## 3. 来源健康
每个源必须写 source_health：
- status：ok / fail / skip
- count：本次条数
- error：失败原因

不得静默跳过失败源。

## 4. 去重规则
脚本对每条候选给三档判定，不是两档：
- `dup`：自动丢弃。命中精确标题、归一化 URL（已去 scheme 与 `www.`）、两个以上共同实体或标识、或标题高度重合。
- `near`：保留但进「疑似重复」清单。只命中一个共同实体，或标题重合度落在灰区。**必须逐条复核，不能当成已去重。**
- `keep`：无命中。

单个实体共现不构成丢弃理由：同一家公司的不同事件会被误杀。旧版本用「实体子串」判重，`ace` 会命中 `space`、`race`，这类判定不得再用。

跨语言同一事件由 `verify_candidates.py` 的 `cross_lang_pairs` 输出：中英两条都保留，较晚的一条带 `cross_lang_of`。拿到配对后必须用双语交叉核对金额、条数与首发日期，报告里合并成一条或互为佐证；不能因为脚本没输出配对就默认两路没有交集。

历史语料按日期取窗口内的全部报告标题（日期取文件名，缺日期用文件 mtime），再加去重库。按文件名倒序取最近几份会取到 `operation-log.md` 与周报，反而取不到当日日报，这是旧版本的缺陷。

别名表在包内 `pipeline/entity_aliases.json`，脚本按自身目录读取它。要用自定义表，用 `--aliases` 指到自己的文件，不要把别名表复制进 `tools/`。

## 5. 日期窗口
- 基准窗口最近 24 小时；`date` 只是文件名与标题用的日期标签，不是窗口起点。
- 窗口按运行时时区计算（默认 `Asia/Shanghai`），英文源的原生 UTC / 美东时间先换算再比对。
- **宁可放宽，不要空窗。** 24 小时只是下限，不是硬上限：碰上周末、法定假日、长假、或源站非工作时段发布稀疏，把窗口往前放宽到 48 至 72 小时，补足条数。
- 判断是否放宽看实际产出：候选不足目标下限时先放宽窗口，再考虑说明缺口；不要因为「超过 24 小时」就把有用资料丢掉。
- 放宽时优先取窗口内更新的事件；旧文只作为背景引用，不进当日主条目。
- 首发时刻不确定的候选照常收入，标 `published_at_confidence: low` 交 verifier 判断，不要直接退。
- Google News 与聚合页会回灌旧文，必须按 event_date 核验首发日期。
- advanced_search 固定 engine=keenable，timeRange 用运行日减一天的绝对日期。
- 禁止自动路由加长串关键词；每主题 3 到 5 个词，最多 2 次查询。
- low uncertainty 不进候选；medium 必须 web_fetch 核验正文；high 可进初筛。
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

## 8. 搜索调用预算
- 每主题 1 主查 + 1 补查，总查询不超过 8 次。
- 正文抓取只给 high 之外的可疑候选，最多 5 篇，每篇 10 秒超时。
- 搜索缓存 5 分钟；RSS 当日缓存；失败源按类别冷却，不重复打爆。
- 每轮必须记录 uncertainty、source_tier、event_date 的统计摘要。

## 9. 采集面与检索路径

采集员的 persona 只给渠道名，不给检索式。这一节是渠道名的展开：哪个通道用什么方式查、失败怎么降级、哪些源必须回溯一手。不要去找 `sources.yaml`，工作区里没有这个文件。

### 9.1 中文通道

| 通道 | 检索方式 | 失败处理 |
|---|---|---|
| 综合新闻 | `advanced_search` engine=keenable，`timeRange`=运行日减一天；同一主题最多 2 次 | 换 anysearch / googlenews；仍无结果记 fail |
| Sogou 网页 | `advanced_search` engine=sogou | 验证码/机器人墙记 fail，不要连续重试 |
| 微信公众号 | `multi_search` 的 wechat 引擎，或 Sogou 微信 | 无返回记 fail；不要把「微信未成条」写成线索缺口 |
| 今日头条 | `platform_search` toutiao 或 `advanced_search` | 只回旧文时记 skip 并注明首条日期 |
| 微博 | 无直连引擎时记 skip | 不把社媒链接升级为候选 |
| B 站 | `platform_search` bilibili，只取有明确发布日期且在窗口内的视频 | 全是通识/教程类无日期视频 → skip；不当成事件缺口 |

中文源 24 小时内无独立发布时，按第 5 节把窗口放宽到 48 至 72 小时，再判断是否真空窗。

### 9.2 GitHub 原生发布（英文）

GitHub 是代码与发布的原生一手源，但网页搜索只回 issue、镜像和 SEO 页。用 REST 脚本，不用 `site:github.com`。

```text
dti_script_run({
  script: "collect_github",
  args: [
    "--run-id", "<run_id>",
    "--repos", "TencentARC/WorldRender,owner/repo",
    "--topics", "world-model,digital-twin,physical-ai",
    "--window-days", "2",
    "--out", "runs/<run_id>/candidates_github.json"
  ]
})
```

- 输出字段与 `candidates_en.json` 一致，candidate_id 前缀 `gh-`，`source_tier=official`。
- `--repos` 放本轮关注的官方仓库；`--topics` 用来发现窗口内新推送的仓库。
- 仓库的 `pushed_at` 只是活跃信号，不是发布：只有 release 对象能算一手发布，仓库条目要标 `published_at_confidence=low`。
- 无 token 时脚本限制请求数（匿名 60 次/小时按出口 IP 共享，容易整轮 403）；有 token 可提高 `--max-requests`。
- token 的取法：配置卡「凭据」页签写入 `GITHUB_TOKEN`（加密存进 DSH 凭据库，只写不回显）；`dti_script_run` 调起采集器时自动解析并经 stdin 下发，**不要把 token 写进 args、环境变量或临时文件**。
- 失败要能一眼归因：`source_health` 的 `reason` 区分 `rate_limited`（403 且消息含 rate limit，匿名配额用尽）、`unauthorized`（401，token 无效或过期）、`forbidden`（403 权限不足），并带 `authenticated` 表示本次是否带 token。整轮全 403 且 `authenticated=false` 时先补 token 再重跑，不要当成「窗口内无发布」。
- PAT 最小权限：GitHub 用 fine-grained token，仅授予 public repository 的 `Contents: Read-only`；classic token 读公开仓库可不需要任何 scope，同样设短有效期。
- 把 `gh-*` 候选并入 `candidates_en.json` 的 `candidates` 数组，source_health 里保留 GitHub 各项。

### 9.3 arXiv 论文与配套代码

论文本身是预印本口径，不等于可复现。对每条世界模型/数字孪生论文：

1. 用 `--paper "<论文标题>"` 让脚本搜同名或描述匹配的仓库。
2. 找到官方仓库：记为 `official`，并注明是代码发布还是仅 README。
3. 找不到官方仓库：候选里写「未找到官方代码」，不要把论文摘要改写成「已开源」。
4. 有第三方复现仓库时单独记一条 `community`，与官方仓库分列，不合并数字。

### 9.4 一手回查

涉金额、融资、估值、政策、监管、标准的条目，二手稿只能当线索。按这个顺序回查：

1. 公司 newsroom / press release / IR 页面。
2. 政府、部委、监管机构公告（含公报号、文号）。
3. 交易所公告、财报、招股书。
4. 学术论文原文（arXiv abs 页、DOI）。

取到一手后写 `primary_url`，`event_date` 用原文的 `datePublished` 或公告日期，不沿用转载页日期。取不到一手时：`source_tier` 降为 media，`uncertainty` 写明缺哪一手，报告里标「据 X 报道，未获一手核验」。不能把「媒体转述 + 缺日期」直接当无事件剔除。

### 9.5 日期缺失

`event_date` 在窗口内、但 `published_at` 只能确定到日或无法确定时：

- 保留候选，`published_at` 写已知的最细粒度，`published_at_confidence` 标 `low`。
- 在 `uncertainty` 写明「日期仅到日/来自转载页」。
- 交 verifier 回溯首发；不要因为日期不全在采集端直接丢掉。
