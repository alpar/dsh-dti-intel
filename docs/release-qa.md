# GitHub Release 前质检闸门（dti-release-qa）

**只有准备开 GitHub Release 页时，才需要这道闸门。** 打 tag、升小版本、合并 PR 都不需要：这些走到 CI 通过就结束。

理由：Release 页是唯一对外可见、且要长期留档的动作；tag 与版本号是仓库内部记账，CI 已经覆盖。

## 三种动作的边界

| 动作 | 需要 QA | 结束条件 |
| :-- | :-- | :-- |
| 日常提交 / 合并 PR | 不需要 | CI 通过即可 `merge` |
| 打 tag、升小版本 | 不需要 | CI 通过 → 打 tag → 推送 |
| **发 GitHub Release** | **必须** | 独立子 agent 质检 → `PASS`（或用户接受 `CONDITIONAL PASS`）→ 才可 `gh release create` |

## 发 Release 前怎么跑

1. `node scripts/release-flow.mjs qa` 会打印当前分支、commit、版本和输入清单。
2. 用 `subagent` 启动一个独立子 agent，在任务说明里写明：仓库路径、分支与 commit SHA、目标版本、发布渠道、宿主版本、变更范围（上一个 tag..HEAD）。
3. 要求子 agent：**第一步调用 `skill({ name: "dti-release-qa" })`**，按该 skill 的 Stage 0–3 跑完整一轮，原样返回六段报告。它不得修改业务代码，也不得 commit / tag / push。
4. 主会话把报告原样写到 `.tmp/release-qa/<commit>.md`，然后记录：

   ```bash
   node scripts/release-flow.mjs qa-record .tmp/release-qa/<commit>.md
   # 结论是 CONDITIONAL PASS 且用户明确接受时：
   node scripts/release-flow.mjs qa-record .tmp/release-qa/<commit>.md --accepted-conditional
   ```

   `qa-record` 会检查六段标题、基线是否包含当前 HEAD、结论是否可放行；`BLOCK` 与未经用户接受的 `CONDITIONAL PASS` 会被拒绝。

## 判定

| 结论 | 处理 |
| :-- | :-- |
| `PASS` | 可以 `gh release create` |
| `CONDITIONAL PASS` | 先把未覆盖项与风险告知用户，取得明确接受后才可继续 |
| `BLOCK` | 停下修复；重跑 `verify` → commit → CI → 新一轮 QA |

主会话不得自己代跑质检，也不得把「CI 是绿的」「上次跑过」当作本轮通过。任何新提交都会让旧报告失效，须对新 HEAD 重跑。

## 相关

- [dti-release-qa skill](../.dsh/skills/dti-release-qa/SKILL.md)
- [dti-release skill](../.dsh/skills/dti-release/SKILL.md)
- [CONTRIBUTING.md](../CONTRIBUTING.md) 第 11 节
