# merge 前质检闸门（dti-release-qa）

在合并 PR（`merge`）前，主会话**必须**用 `subagent` 启动一个独立子 agent，先让它调用 `skill({ name: "dti-release-qa" })` 加载 `.dsh/skills/dti-release-qa/SKILL.md`，再按该 skill 完成一轮测试与质检。

这是 `dti-release` 流程的强制步骤：不能跳过，不能由实现者或主会话自己代跑。

**触发边界**：QA 只在 `merge` 前触发。打 tag、推送分支、开 GitHub Release 页都不触发本闸门（`release` 只指 GitHub Release 页）。

## 流程中的位置

`dti-release` 的四步是 `verify` → `start` / commit / `publish` → **强制 QA 子 agent** → `merge`。QA 在提交定稿后、`merge` 之前执行，`merge` 会校验当前 HEAD 的 QA 回执。

1. `node scripts/release-flow.mjs verify`
2. `node scripts/release-flow.mjs start <branch>` → 自己写提交信息 → `node scripts/release-flow.mjs publish`
3. 跑 QA 闸门（见下），记录回执
4. `node scripts/release-flow.mjs merge`

## 启动 QA 子 agent

`node scripts/release-flow.mjs qa` 会打印当前分支、commit、版本和输入清单。主会话把下面几项写进 `subagent` 的任务说明：

- 仓库路径
- 分支与 commit SHA
- 目标版本（`package.json` 的 `version`）
- 发布渠道
- 宿主版本
- 变更范围（上一个 tag..HEAD）

并要求子 agent：**第一步必须调用 `skill({ name: "dti-release-qa" })`**，按该 skill 的 Stage 0–3 跑完整一轮，原样返回它规定的六段报告。子 agent 不得修改业务代码、不得 commit / tag / publish。

主会话不得自己代跑，也不得把「CI 是绿的」「上次跑过」当作本轮通过。

## 判定与回执

| 结论 | 处理 |
| :-- | :-- |
| `PASS` | 记录回执，可继续 `merge` |
| `CONDITIONAL PASS` | 先把未覆盖项与风险告知用户，取得明确接受后才可继续，并加 `--accepted-conditional` |
| `BLOCK` | 停下修复；重跑 `verify` → commit → CI → 新一轮 QA |

1. 把子 agent 返回的六段报告**原样**写到 `.tmp/release-qa/<commit>.md`（`.tmp/` 已 gitignore）。
2. 记录回执：

   ```bash
   node scripts/release-flow.mjs qa-record .tmp/release-qa/<commit>.md
   # CONDITIONAL PASS 经用户明确接受后：
   node scripts/release-flow.mjs qa-record .tmp/release-qa/<commit>.md --accepted-conditional
   ```

   `qa-record` 会检查六段标题、基线是否包含当前 HEAD、结论是否可放行；`BLOCK` 与未经用户接受的 `CONDITIONAL PASS` 会被拒绝。
3. `node scripts/release-flow.mjs merge` 会读 `.tmp/release-qa/<sha>.json` 的回执：没有合格回执就退出，不得合并。
4. 任何提交变化（修复、rebase、改版本号）都会让旧回执失效，必须对新 HEAD 重跑一轮 QA。

## 相关

- [dti-release-qa skill](../.dsh/skills/dti-release-qa/SKILL.md)
- [dti-release skill](../.dsh/skills/dti-release/SKILL.md)
- [CONTRIBUTING.md](../CONTRIBUTING.md) 第 11 节
