---
id: dti-ai-news
version: 3
title: 每日AI新闻
description: 关注当天 AI coding 与具身智能的重要动态
category: daily
cadence: weekly
time: "16:00"
timezone: Asia/Shanghai
weekdays: [1, 2, 3, 4, 5]
output: reports/{{date}}-ai-news.md
instruction: 请以当前日期为准，汇总当天 AI 领域的重要动态，重点关注 AI coding（代码生成、编程助手、开发工具）和具身智能（机器人、具身模型、感知与控制）方向。筛选 15-20 条最有价值的信息，按重要性排序，并以编号列表输出。每条需包含事件概述、来源或发布时间（如可获取）、值得关注的原因及潜在影响。请参考对话中可获取的此前推送内容，尽量排除已推送或高度相似的信息；若无法获取历史记录，请说明并优先选择当天最新、影响更大的动态。保持简洁、客观，避免泛泛而谈。候选不足 15 条时说明缺哪块，不用旧闻凑数；超过 25 条按影响面裁剪。
variables: [date]
---

执行说明（本段是插件的编排细节，不是任务指令）。

采集窗口：最近 24 小时，按本轮实际触发时刻倒推。
