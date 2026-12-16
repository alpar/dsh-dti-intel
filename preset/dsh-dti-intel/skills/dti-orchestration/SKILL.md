---
name: dti-orchestration
description: DTi 新闻情报站主控编排协议：波次 DAG、task_id 账本、结算对账、发布顺序。
---

# DTi 新闻情报站主控编排

## 1. 每轮预检
- 第一次创建子 Agent 前先 list_agents。
- 只看 name 不含 / 且不是 lead 的直系子 Agent。
- 同角色存在则复用，不重复创建。

## 2. run_id 与 task_id
- 每次运行只允许一个 run_id，格式 YYYY-MM-DD-HHmm。
- 所有子 Agent 的 prompt 必须带同一个 run_id。
- 产物路径必须包含 run_id，便于对账。

## 3. 波次 DAG
第一波并行：collector-cn、collector-en。
第二波：verifier，依赖两路候选**且采集回执已达到条数门槛**（日报 15 条，周报/月报按模板下限）。未达到时先继续补采，不在半批候选上启动 verifier；补采完成后只派一次 verifier，一次传入全部批次。
第三波：analyst，依赖 verified_items。
第四波并行：daily-writer、research-writer，依赖 analysis。
第五波（仅画报类任务，分类 pictorial 才派）：painter，依赖定稿的报告正文。画师只产插画 SVG 与排版说明，不改 md；主会话按画师回传的占位→文件映射把图片引用合并进报告并落盘，合并完成才进入收口。其余任务类型没有本波。
收口：Lead 验收与发布。

## 4. 结算对账
写结论前逐行核对：
- 角色、task_id、状态、产物路径。
- 只有结算通知算 done；回执正文不算。
- 有 waiting_peer 或未结算，只写等待行。

## 5. 验收与发布顺序
1. 核对 verifier 的统计闭合。
2. 核对日报条数与分类计数。
3. 核对研究报主题数。
4. 发布飞书卡片，记录 messageId。投递按 skill `dti-feishu-delivery` 执行：脚本随该 skill 发布，运行提示词给出完整命令；不复制脚本、不用历史副本、不覆盖标题与副标题。
5. 更新去重库，记录 [STAGE 5 OK] 与新增计数。
6. 写 operation-log。

## 6. 禁止
- 主 Agent 不直接检索、不直接读原始候选正文。
- 不代替 verifier 判定通过。
- 未全部结算不发布。
