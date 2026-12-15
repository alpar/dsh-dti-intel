---
id: dti-policy-daily
version: 2
title: 政策情报日报
description: 每天生成 15-25 条政策领域新闻情报
domain: policy
category: daily
cadence: daily
time: "16:30"
timezone: Asia/Shanghai
weekdays: []
output: reports/{{date}}-policy-news.md
instruction: 只做当日的政策领域新闻情报日报，产出 15 到 25 条中文条目，按重要性排序。覆盖监管动态、立法司法、产业政策、地方治理四类。优先隔夜新增：政策发布、监管处罚、立法进展、产业扶持与地方试点；旧闻只在解释今日变化时引用。每条写清发生了什么、为什么重要、影响哪个行业或人群、来源与首发日期，来源给可点击链接，转载稿回溯到首发，多家转载合并为一条并标最早来源。候选不足 15 条时说明缺哪块，不用旧闻凑数；超过 25 条按影响面裁剪。分类只用来解释具体事件，不单独成节，不写套话开场，不复述通稿。结尾落到具体政策或事件，说明接下来看什么。
variables: [date]
---

执行说明（本段是插件的编排细节，不是任务指令）。

采集窗口：最近 24 小时，按本轮实际触发时刻倒推。
