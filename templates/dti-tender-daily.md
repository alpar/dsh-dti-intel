---
id: dti-tender-daily
version: 4
title: 招投标与中标监测
description: 每周二检索数字孪生、物理AI、虚拟训练场、sim-to-real 模拟仿真领域的中国大陆境内招投标与中标信息
category: monitor
cadence: weekly
time: "05:30"
timezone: Asia/Shanghai
weekdays: [2]
output: reports/{{date}}-tender-monitor.md
instruction: 只做当日中国大陆境内招投标与中标监测，围绕数字孪生、物理AI、虚拟训练场、sim-to-real 模拟仿真四个领域，汇总新增的招标采购公告、中标成交结果与合同信息；不纳入海外招标（SAM.gov、GOV.UK、TED 等）。每个领域都要检索，按招投标 / 采购、中标 / 成交等监测类别分节；每条写清采购人或中标人、项目名称、地区、关键日期与一手来源，无新增的类别或领域如实标注。不写新闻综述，不用旧闻凑数。
variables: [date]
---

执行说明（本段是插件的编排细节，不是任务指令）。

采集窗口：最近 7 天，按本轮实际触发时刻倒推；招投标与中标公告按发布日期与截止日分别核对。
