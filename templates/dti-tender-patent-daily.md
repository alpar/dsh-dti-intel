---
id: dti-tender-patent-daily
version: 2
title: 招投标与专利监测日报
description: 每天检索数字孪生、物理AI、虚拟训练场、sim-to-real 模拟仿真领域的招投标、中标与专利信息
category: monitor
cadence: daily
time: "07:30"
timezone: Asia/Shanghai
weekdays: []
output: reports/{{date}}-tender-patent-monitor.md
instruction: 只做当日招投标、中标与专利监测，不写新闻综述。围绕数字孪生、物理AI、虚拟训练场、sim-to-real 模拟仿真四个领域，每个领域分别检索三类信息：招投标（招标公告、采购公告、询价、竞争性磋商、采购意向）、中标（中标公告、成交公告、结果公示、合同公告）与专利（中国、美国、欧洲及 WIPO/PCT 的申请公开与授权公告）。招投标与中标优先走数据源 `tender-cn`（全国公共资源交易平台公开检索），调用 `dti_source_call({source:"tender-cn", action:"search", query:"<领域关键词>", since:"<YYYY-MM-DD>", until:"<YYYY-MM-DD>", limit:20})`；可换用 招标 / 中标 / 采购 / 成交 等关键词分次检索，并按标题或 summary 里的公告类型（采购公告、中标公告、合同、结果公示等）归类。专利优先走数据源 `patent`（Google Patents 公开检索，覆盖 CNIPA、USPTO、EPO、WIPO），调用 `dti_source_call({source:"patent", action:"search", query:"<领域关键词>", since:"<YYYY-MM-DD>", until:"<YYYY-MM-DD>", limit:20})`；返回条目含公开号、公开日、申请人、发明人与申请日。新数据源被停用、未授权或返回 `rate_limited` / `blocked` / `bad_response` 时，不得当成「无新增」：改用 `web_search` 检索官方站点，或用 `webfetch` 抓取已发现的一手公告与专利页；仍取不到时在报告的信息缺口里写明哪个源失败、缺哪一块。其他官方来源（中国政府采购网、各级公共资源交易平台、央企与国企电子采购平台、国家知识产权局、USPTO、EPO、WIPO PATENTSCOPE、Lens.org）作为补充与回溯；媒体与聚合站只作线索，须回溯到原始公告或专利页。每条至少写清：对象（采购人、中标人、申请人或权利人）、项目或专利名称、地区或专利局、关键日期（公告日、截止日、中标日、申请日或公开日）、金额或专利号/公开号（有则写，无则写未披露）、与四个领域的关联点，以及可点击的一手来源链接与日期。同一项目在多个平台重复出现时合并为一条并标注最早来源；招标与中标分属不同阶段，不要合并成一条。三类分开成节，节内按领域或重要性排序；某类或某领域本轮没有新增时明确写「无新增」，不得省略或编造。排除纯融资、人事、展会与无项目或专利实体的软文。末尾给当日统计（三类各多少条、覆盖了哪些领域）、信息缺口与后续值得跟踪的节点。
variables: [date]
---

执行说明（本段是插件的编排细节，不是任务指令）。

采集窗口：最近 7 天，按本轮实际触发时刻倒推；招投标与中标公告按发布日期与截止日分别核对，专利按公开日（公告日）与申请日核对，旧申请新公开的专利计入本轮。
