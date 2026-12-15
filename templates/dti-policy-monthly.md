---
id: dti-policy-monthly
version: 2
title: 政策情报月报
description: 每月生成政策领域月度趋势与数据质量审计
domain: policy
category: monthly
cadence: monthly
time: "15:30"
timezone: Asia/Shanghai
weekdays: []
output: reports/{{month}}-policy-deepdive.md
instruction: 只做本月的政策领域深潜，复盘整月主线与转折，产出下月跟踪框架。先还原本月监管、立法、产业政策与地方治理事件的时间线，标出几个关键转折点及其触发原因。再逐条核对上月给出的判断：哪些兑现、哪些落空、落空是因为前提变化还是推理错误，要具体到当时的原话，不要含糊带过。然后评估数据质量：本月哪些信息源稳定、哪些出现缺失或延迟，对下月的取数方式给出调整建议。最后产出下月跟踪框架：三到五个主线，每个写明驱动因素、关键验证指标与失效条件，指标要可观测。结论要区分事实与推断，推断标明置信度。不做年度展望，不复述本月日报，不写没有验证方式的判断。
variables: [month]
---

执行说明（本段是插件的编排细节，不是任务指令）。

采集窗口：最近 30 天，按本轮实际触发时刻倒推。
