# 发布流程（Release Flow）

> 本文档是 `@alpar/dsh-dti-intel` 的发布流程说明。与 [`docs/release-qa.md`](docs/release-qa.md)、
> [`CONTRIBUTING.md`](CONTRIBUTING.md) 第 11 节是同一套规则的三个落点，改一处要同步其余两处。

## 先分清三件事

| 动作 | 做什么 | 需要 QA | 结束条件 |
| :-- | :-- | :-- | :-- |
| 合并 PR | 分支 → PR → 合并进 `main` | 不需要 | CI 两个检查通过 |
| 打 tag / 升小版本 | 改版本号四处、打 `vX.Y.Z`、推送 | 不需要 | CI 通过 → tag 推送 |
| **发 GitHub Release** | 在 tag 上开 Release 页 | **必须** | 独立子 agent 质检 `PASS` → `gh release create` |

**本插件不发布到 npm**，靠路径安装。所有发布动作都围绕 git tag 与 GitHub Release。

## 前置条件

- Node.js 20 以上（构建与测试都用它）。
- `gh` 已登录且具备 `repo` 权限：`gh auth status`。
- 在仓库根执行本文所有命令；脚本用 `git rev-parse --show-toplevel` 定位仓库根。
- `main` 有分支保护：必须走 PR，两个 CI 检查通过才可合并，管理员也不能绕过。

## 合并 PR

~~~bash
S=scripts/release-flow.mjs

node "$S" verify            # 五道门：test / compat / layout / pack / rubric
node "$S" start <branch>    # 建分支，然后自己写提交信息
git commit -F <msg-file>
node "$S" publish           # 推送分支、开 PR、等 CI
node "$S" merge             # 等 CI 通过后合并，并复验 main
~~~

`merge` 只等 CI，不校验任何 QA 回执。CI 绿了就可以合。

## 打 tag 与升小版本

版本号要改**四处**，一起改：

1. `package.json` 的 `version`
2. `package-lock.json` 的顶层与 `packages[""]` 两处
3. `README.md` 的「当前 vX.Y.Z」
4. `CHANGELOG.md` 新增该版本条目，并把日期写成实际发布日

然后：

~~~bash
npm run build && npm test     # 产物与用例都要新
git tag -a vX.Y.Z -m "vX.Y.Z 一句话说明"
git push origin vX.Y.Z
~~~

到此结束，不需要 QA，也不建 Release 页。

## 发 GitHub Release（唯一需要 QA 的动作）

Release 页是对外可见、长期留档的东西，所以只有它需要独立质检。

1. **先判断该不该发**。依据是改动对外的分量，不是惯例：有用户可感知的功能、行为变更或修复，
   或版本到 minor 及以上，倾向发；纯内部重构、文档、测试补充、边角补丁，倾向不发。拿不准按「该发」处理。
2. **把判断和理由讲给用户，等他确认**。Release 一经发布外部可见，不能替他决定。
3. **跑 QA 闸门**：

   ~~~bash
   node "$S" qa
   # 用 subagent 启动独立子 agent；任务说明照抄 docs/release-qa.md 的《委派提示词模板》
   # 第一步调用 skill({ name: "dti-release-qa" })
   node "$S" qa-record .tmp/release-qa/<commit>.md
   ~~~

   模板含必读入口材料与临时 DSH_HOME/凭据边界，不能只给六项输入。只有 `PASS`（或用户明确接受的 `CONDITIONAL PASS`）才能继续；`BLOCK` 停下修复后重跑。
4. **确认要发，才建页**：

   ~~~bash
   gh release create vX.Y.Z --notes-file <notes>
   ~~~

用户直接说「发版本」「发 Release」时，这本身就是确认，可跳过第 2 步；只发 Release 不另打 tag 的情况要注意，
Release 依赖 tag 已存在。

## 发布后核验

~~~bash
git fetch origin --tags
git rev-parse vX.Y.Z^{}          # tag 必须解引用到预期的提交
git rev-parse origin/main        # main 与 tag 是否同源
gh release view vX.Y.Z           # 只有在发过 Release 时才看
~~~

`release-flow.mjs merge` 合并后会自动在 `main` 上重跑 `verify`，这是合并后的唯一复核。

## 常见失败怎么读

| 输出 | 含义 | 处理 |
| :-- | :-- | :-- |
| `gate 'xxx' failed` | 本地某道门没过 | 修它，重跑 `verify` |
| `you are on main` | 在基分支上发布 | 先 `start <branch>` |
| `uncommitted change(s)` | 工作区不干净 | 先提交 |
| `pull request is not mergeable` | 有冲突或检查没过 | 解冲突或修 CI |
| `no CI run found` | PR 存在但没有 CI 运行 | 查 `.github/workflows/ci.yml` 的 `pull_request` 触发器 |
| `Cannot change this locked branch` | 分支被 lock 或必需检查未满足 | 查 `git pull` 后重试；确认不是 `lock_branch` |

## 相关文档

- [docs/release-qa.md](docs/release-qa.md) — Release 前 QA 闸门与三种动作边界
- [CONTRIBUTING.md](CONTRIBUTING.md) 第 11 节 — 提交与发布
- [SECURITY.md](SECURITY.md) — 什么东西不能进入仓库与发布物
- [.dsh/skills/dti-release/SKILL.md](.dsh/skills/dti-release/SKILL.md) — 随仓库分发的发布技能
