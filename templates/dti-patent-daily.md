---
id: dti-patent-daily
version: 3
title: 专利监测
description: 每周一检索数字孪生、物理AI、虚拟训练场、sim-to-real 模拟仿真领域的专利公开与授权信息
category: monitor
cadence: weekly
time: "05:30"
timezone: Asia/Shanghai
weekdays: [1]
output: reports/{{date}}-patent-monitor.md
instruction: 只做当日专利监测，围绕数字孪生、物理AI、虚拟训练场、sim-to-real 模拟仿真四个领域，汇总中国、美国、欧洲及 WIPO/PCT 新公开或授权的专利。每个领域都要检索；每条写清专利号、申请人、公开日、技术要点与一手来源，按领域或重要性排序，无新增如实标注。不写新闻综述，不用旧专利或无关专利凑数。
variables: [date]
---

执行说明（本段是插件的编排细节，不是任务指令）。

采集窗口：最近 7 天，按本轮实际触发时刻倒推；专利按公开日（公告日）与申请日核对，旧申请新公开的专利计入本轮。
