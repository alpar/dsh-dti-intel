---
id: dti-newspaper-daily
version: 1
title: 每日新闻报纸
description: 每天采集、分析并生成分栏报纸版式的中文新闻日报 HTML
category: newspaper
cadence: daily
time: "08:00"
timezone: Asia/Shanghai
weekdays: []
output: reports/{{date}}-newspaper.md
instruction: 只做当日新闻报纸。以最近 24 小时新增为主，采集当天最重要的技术、产业与开源动态，写成一份中文 md 报告。内容按今日头条、人工智能、开源世界、深度阅读四栏组织，可按需增加开发者动态等栏目。每条正文 1 到 3 句，写清发生了什么、为什么重要、影响哪条技术路线或哪个产业环节，不写套话开场、不复述通稿。今日头条放影响最大的若干条，深度阅读放需要解释的分析或反例。来源优先官方发布、论文、仓库等一手材料，转载稿回溯首发并合并为一条。候选不足 15 条时写明缺哪块，不用旧闻凑数；超过 25 条按影响面裁剪。把结果写入「报告落盘」指定的 .md 路径。
variables: [date]
---

执行说明（本段是插件的编排细节，不是任务指令）。

采集窗口：最近 24 小时，按本轮实际触发时刻倒推。
