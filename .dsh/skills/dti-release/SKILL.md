---
name: dti-release
description: 在 dsh-dti-intel 仓库发布改动——跑五道门、推分支开 PR、等 CI 后合并，并按需打 Git 标签。「推送」「打 tag」只打 git tag；「发布」「发版本」= git tag + GitHub Release，且发 Release 前要先自主判断是否该发、再与用户确认。当需要提交并发布该插件的改动、或为改动开 PR、或要合并已绿的 PR 时使用。触发词：发版、发布、发版本、打 tag、提 PR、合并、release。
---

# DTi 发布流程

用本 skill 自带的脚本，**不要手打 gh 命令序列**。

脚本把五个易错点写进了逻辑：推分支不触发 CI（必须有 PR）、等待要用阻塞而非 sleep 轮询、合并前必查 mergeable、合并后要验 main、`npm test` 已含 build 不要重复跑。

## 在哪运行

本 skill 随仓库分发，住在 `<仓库>/.dsh/skills/dti-release/`。**先 cd 到仓库根**，脚本用 `git rev-parse --show-toplevel` 定位仓库根，不依赖脚本自身位置。

```bash
cd <克隆出来的 dsh-dti-intel>
```

## 三步

脚本在仓库的 `scripts/` 下和本 skill 的 `scripts/` 下各有一份，**字节一致**，有守卫盯着。用仓库那份最短：

```bash
S=scripts/release-flow.mjs

# 1. 五道门（test / compat / layout / pack / rubric），约 15 秒
node "$S" verify

# 2. 建分支 → 你自己写提交信息 → 推分支并开 PR（已有 PR 会复用）
node "$S" start <branch-name>
git commit -F <msg-file>
node "$S" publish

# 3. 等 CI 通过后合并，并自动复验 main
node "$S" merge
```

也可以用 `npm run verify` / `npm run release:start` / `npm run release:publish` / `npm run release:merge`，等价。

## 脚本不做的事

- **不写提交信息**，**不替你决定哪些文件该提交**：`start` 只建分支并列出待提交清单，然后停下。这两件是判断，不是规则。
- **不修 CI 失败**：`merge` 发现 CI 红会退出并给出 `gh run view <id> --log-failed`。

## 失败了怎么读

每条错误都会打一行 `next:` 告诉你下一步。常见几种：

| 输出 | 含义 | 处理 |
| :-- | :-- | :-- |
| `gate 'xxx' failed` | 本地某道门没过 | 修它，重跑 `verify` |
| `you are on main` | 在基分支上发布 | 先 `start <branch>` |
| `uncommitted change(s)` | 工作区不干净 | 先提交 |
| `pull request is not mergeable` | 有冲突或检查没过 | 解冲突或修 CI |
| `no CI run found` | PR 存在但没有 CI 运行 | 查 `.github/workflows/ci.yml` 的 `pull_request` 触发器 |

## pre-push hook（仓库自己的事）

hook 是**某个仓库**的配置，不是 skill 的能力，所以它跟着仓库走：

```bash
cd <repo> && npm run hooks:install
```

`npm install` 也会自动装一次。它在 `git push` 时跑 `build + test`（约 15 秒），失败就挡住推送。跳过：`RELEASE_FLOW_SKIP_HOOK=1 git push`。

整个五道门只在 `verify` 里跑，不在每次推送时跑——那太慢。

## 版本号

正式发版时改四处，一起改：`package.json`、`package-lock.json`（顶层与 `packages[""]` 两处）、`README` 里的当前版本、`CHANGELOG` 把 `[未发布]` 定版。

**顺序**：CI 首次验证通过后再定版。CI 已经稳定之后可以版本号先行，省一轮等待。

## 发布到哪

这个仓库**不发 npm**（`npm view` 是 404）。两个词指的是两件事，别混：

- **推送、打 tag = 只打 git tag**：确认版本一致 → `git tag -a vX.Y.Z -m "..."` → `git push origin vX.Y.Z`。到此为止，不建 Release 页。
- **发布、发版本 = git tag + GitHub Release**：在打标签之上再加 `gh release create vX.Y.Z --notes-file <notes>`，对外开一个 Release 页。

**发 Release 前必须先判断、再确认。** 走完 tag 之后不要直接 `gh release create`：

1. **先自主判断这次该不该开 Release 页**，依据是改动对外的分量，不是惯例：
   - 该发：有用户可感知的功能、行为变更或修复；版本号是 minor 及以上；上一个 Release 与之相隔较久、值得对外留一条记录。
   - 可不发：纯内部重构、注释与文档、测试补充、以 `fix` 打头的补丁且只影响边角、用户明确说过这次不发。
   - 拿不准就按「该发」处理，判断理由写出来给用户。
2. **把判断和理由讲给用户，等他确认**。Release 是对外可见的页面，一经发布外部可见，不能替用户决定。
3. 用户确认要发，才执行 `gh release create`；用户说不发或没有明确回应，就停在 tag。
4. 用户直接说「发版本」「发 Release」时，这本身就是确认，可跳过第 2 步。

用户说「推送」「打 tag」时只打标签，连判断都不用做。

手动做是四步：确认版本一致、`git tag -a`、`git push origin vX.Y.Z`、（判断且经用户确认后）`gh release create`。
