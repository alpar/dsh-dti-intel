---
name: dti-orchestration
description: DTi 私人情报站主控编排协议：波次 DAG、task_id 账本、结算对账、发布顺序。
---

# DTi 私人情报站主控编排

## 1. 每轮预检
- 第一次创建子 Agent 前先 list_agents。
- 只看 name 不含 / 且不是 lead 的直系子 Agent。
- 同角色存在则复用，不重复创建。

## 2. run_id 与 task_id
- 每次运行只允许一个 run_id，格式 YYYY-MM-DD-HHmm。
- 所有子 Agent 的 prompt 必须带同一个 run_id。
- 产物路径必须包含 run_id，便于对账。

## 3. 波次 DAG
第一波并行：collector-cn、collector-en。**招投标监测只做中国大陆境内：第一波只派 collector-cn（tender-cn 与国内平台），不派 collector-en 搜海外招标**（专利监测仍按全球口径派两路）。
第二波：verifier，依赖全部采集路的候选**且采集回执已达到条数门槛**（日报 15 条，周报/月报按模板下限；分类为 monitor 的监测类任务按模板的类别与条目要求，不设固定条数下限，无新增的类别或领域如实记「无新增」）。未达到时先继续补采，不在半批候选上启动 verifier；补采完成后只派一次 verifier，一次传入全部批次。
第三波：analyst，依赖 verified_items。分类为 monitor 的招投标监测任务先跑 `dti_script_run({script:"build_monitor_index", args:["--run-dir","runs/<run_id>","--today","<YYYY-MM-DD>"]})`，得到 `monitor_index.json` 与 `monitor_index.md`；索引已按分组整理、字段归一化、按金额排序并给出 30 天截止清单，后续据此写稿，不再用 `build_analysis` 的新闻聚类结果。若 analyst 本轮未运行，由 daily-writer 在写作前补跑。
第四波并行：daily-writer、research-writer，依赖 analysis。分类为 monitor 的监测类任务由 daily-writer 读 `monitor_index.md`，按固定字段行（`### 1. 名称` + `- 字段：值`）写监测清单，不套用 15-25 条与四类 emoji；组内顺序、金额、截止时间与索引一致，缺项写「未载明」。
第五波（仅画报类任务，分类 pictorial 才派）：painter，依赖定稿的报告正文。画师只产插画与排版说明（格式不限，须内嵌页面），不改 md；主会话按画师回传的占位→文件映射把图片引用合并进报告并落盘，合并完成才进入收口。其余任务类型没有本波。
收口：Lead 验收与发布。

## 4. 结算对账
写结论前逐行核对：
- 角色、task_id、状态、产物路径。
- 只有结算通知算 done；回执正文不算。
- 有 waiting_peer 或未结算，只写等待行。

## 4·1 等待纪律（wait_for_agents）
委派或 send_message 之后调用 `wait_for_agents`（主 Agent 专用，一次等待整棵子树，单次最多 90 秒），按四态出口处理：
- `all_settled`：没有推进中的子 Agent 了，进入上面的逐行对账；空闲待命不算完成，验收仍按对账表。
- `message`：有子 Agent 回传，下一步会带上这些消息；处理完仍有未结算角色就再调一次。
- `user_input`：用户插话，先处理用户输入，再决定是否继续等。
- `timeout`：等待窗口到期，不是完成也不是失败；`running` 列出仍存活的子 Agent，直接再调 `wait_for_agents`，不要用 `list_agents` 轮询，也不要 send_message 催运行中的子 Agent。

`wait_for_agents` 是排序屏障，不要用 bash sleep 或“请稍候”式正文结束回合代替等待。每次等待前后不要用 bash 查时钟或 ls 文件（每个 bash 探查都算一个步骤，会把全树步骤上限耗尽）；子 Agent 的产出由 message/all_settled 告知，确需核对时等一个等待窗口结束再集中查一次。

## 5. 验收与发布顺序
1. 核对 verifier 的统计闭合。
2. 核对日报条数与分类计数（monitor 监测任务核对模板要求的各类别条目数与「无新增」标注，不核对 15-25 条门槛；招投标任务核对报告字段行与 `monitor_index.json` 的分组、金额、截止时间一致，且带编号 `###` 条目含 `原文` 链接）。
3. 核对研究报主题数。
4. 发布飞书卡片，记录 messageId。投递按 skill `dti-feishu-delivery` 执行：脚本随该 skill 发布，运行提示词给出完整命令；不复制脚本、不用历史副本、不覆盖标题与副标题。
5. 更新去重库，记录 [STAGE 5 OK] 与新增计数。
6. 写 operation-log。

## 6. 禁止
- 主 Agent 不直接检索、不直接读原始候选正文。
- 不代替 verifier 判定通过。
- 未全部结算不发布。
