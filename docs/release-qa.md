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

1. `node scripts/release-flow.mjs qa` 会打印当前分支、commit、版本、变更范围和完整委派清单。
2. 用 `subagent` 启动一个独立子 agent。**不能只写输入字段**：必须把下面的提示词模板整段给它，尤其点名必读材料与隔离环境边界。
3. 主会话把报告原样写到 `.tmp/release-qa/<commit>.md`，然后记录：

   ```bash
   node scripts/release-flow.mjs qa-record .tmp/release-qa/<commit>.md
   # 结论是 CONDITIONAL PASS 且用户明确接受时：
   node scripts/release-flow.mjs qa-record .tmp/release-qa/<commit>.md --accepted-conditional
   ```

   `qa-record` 会检查六段标题、基线是否包含当前 HEAD、结论是否可放行；`BLOCK` 与未经用户接受的 `CONDITIONAL PASS` 会被拒绝。

## 委派提示词模板（照抄并填尖括号）

```text
你是独立的 dti-release-qa 子 agent，对这次 GitHub Release 做完整质检。

仓库：<repo>
分支：<branch>
commit：<full-sha>（目标 tag：<vX.Y.Z>；上一 tag：<vX.Y-1.Z>）
目标版本：<package.json version>
发布渠道：GitHub Release（本插件不发 npm，按路径安装）
宿主版本：<dsh --version / 契约版本>
变更范围：<上一 tag>..HEAD（<N> files，+<a> / -<b>）

第一步必须调用 skill({ name: "dti-release-qa" })，按它的 Stage 0–3 与六段报告契约全流程执行，不得跳过。
开始前先读这些项目入口材料：AGENTS.md、README.md、CONTRIBUTING.md 第 4/8/9/10 节、docs/release-qa.md、docs/layout.md、以及相关的 docs/deprecations.md 等；不要只 grep。
边界（只读质检，硬约束）：不得修改业务代码/测试/版本，不得 commit/tag/push。你只返回六段报告，禁止自己创建、编辑或删除 GitHub Release 页——`gh release create` / `gh release edit` / `gh release delete` 及任何 Release 写操作一律禁止；也不得开/合并 PR 或做其它 `gh` 写操作。即使结论是 PASS 也只代表可以发，Release 页只能由主会话在记录 QA 回执后创建。
隔离环境用现成脚本准备，不要手工拼装配置：
  node scripts/qa-env.mjs prepare --id <id>     # 建 /tmp/dti-release-qa-<id>/{home,work}，固定 provider: magpie / model: auto/deepseek-v4.1-flash，只读复制凭据 0600
  node scripts/qa-env.mjs probe --id <id>       # 用隔离凭据探活网关，返回 ok/http/model/reply；失败先修环境再继续
  node scripts/qa-env.mjs clean --id <id>       # 结束后清理
启动宿主必须同时设 HOME 与 DSH_HOME（只设 DSH_HOME 会让插件默认的 os.homedir() 读到真实 ~/.dsh 旧任务表，触发内置任务补跑、污染隔离域）：
  HOME=/tmp/dti-release-qa-<id>/home DSH_HOME=/tmp/dti-release-qa-<id>/home dsh --profile qa-web --host 127.0.0.1 --port 51732 --no-open
访问 `/dti-page/*` 前先换 Cookie：先请求日志里带 `?token=` 的启动 URL（fetch 用 redirect:'manual'）拿 `set-cookie` 的 `dsh-auth-*`，再带 Cookie 调页面接口；Playwright 直接 `page.goto(tokenURL)`。Cookie 按 host:port 绑定，换端口要重新换票；无 Cookie 的 401 是 C3 的预期，不是环境/插件失败。不要打印 URL token 或 Cookie，临时 cookie jar 用 0600 并收尾删除。
不要修改脚本生成的隔离配置；模型固定为 magpie/auto/deepseek-v4.1-flash，不要改回 workbuddy/deepseek-v4.1-flash（provider 清单里没有它，会 UNKNOWN_MODEL）。
不读写真实 ~/.dsh 的 profile/storage；凭据只在隔离副本内只读使用，不打印 secret；挂起的隔离宿主、job 与端口结束时要 kill/stop 并验证无残留；清理临时目录前保留证据摘要。没有凭据或某项不可执行就写 NOT RUN，不得冒充通过。
本机只有 Node 22 时，可引用同 commit 的 GitHub CI node20 job 结果，并注明是 CI 证据而非本地执行。
冒烟时的已踩坑（直接照做）：先 `cd` 到 `<facts.work>` 再起宿主（隔离宿主 `/workspaces` 为空，无 workspace 时报告会落到宿主 cwd）；首次进宿主有「预览版说明」弹窗，先点「继续」；侧栏入口是 `inert` 的 `span.panelTitle`，`getByText('DTi 情报站').first()` 需加 `force:true`；新建任务按钮用 `getByRole('button',{name:/新建任务/})`；会话日志用 `npm run --silent session:log -- <文件|会话目录|session-id> [--json] [--full]` 直接取模型/终态/回复（`--silent` 别漏，否则 npm 横幅会破坏 JSON 管道），不要手写多帧解压（Node 22 的 `zstdDecompressSync` 只解第一帧）；失败链路用 `mode:"no-such-preset-qa"` 最确定；`/runs` 等 JSON 别截断到 4000 字符，否则解析失败。
请原样返回 dti-release-qa 的六段报告（结论、基线、门禁结果、问题清单、未覆盖项、放行条件），带命令和证据。
```

常见委派失败（不要重犯）：

- **只给六个输入就开跑**：子 agent 不知道 DTI 是什么，会到处找入口。必须把上框架里的“必读材料”一起给全。
- **让子 agent 自建无凭据的 DSH_HOME 后把 MISSING_CREDENTIAL 当产品失败**：隔离环境用 `node scripts/qa-env.mjs prepare --id <id>` 准备（带只读凭据副本与固定模型），不要手工拼装或漏复制凭据。
- **隔离模型写成 provider 清单里没有的 id**：默认模型固定 `provider: magpie / model: auto/deepseek-v4.1-flash`（清单里有）；`workbuddy/deepseek-v4.1-flash` 不在 magpie 的 models 列表里，会 `UNKNOWN_MODEL`。
- **只设 DSH_HOME 不设 HOME**：`os.homedir()` 仍指向真实 home，宿主会导入真实旧任务表并补跑内置任务；启动命令必须同时带 `HOME=<隔离home>`，起始运行记录应为空（无内置补跑）。
- **子 agent 自起宿主后不清理**：必须要求它报告 pid/端口/job 并在结束 kill，清理临时 DSH_HOME。
- **把旧 tag 当变更范围**：若 `HEAD == 目标 tag`，应取“上一 tag..HEAD”，不要写 空范围。
- **拿无 Cookie 的 curl 调 `/dti-page/*` 读到 401 就判插件故障**：`/dti-page/*` 由宿主 connection plane 鉴权；先按上面用 `?token=` URL 换 `dsh-auth-*` Cookie（见 `docs/engineering-lessons-2026-12-19.md`）。C3 的「无凭据必须被拒」看到 401 是预期。
- **停用验证去改隔离 profile 的 bundles 被审查拒绝**：不要绕过。改用 `/tmp` 独立脚本调用真实 `createScheduler` + `createBundleEnabledProbe` 做行为级验证（启用 tick `skipped:false`；移除后 `skipped:true, reason:"disabled"`，定时器不再新增 tick），并在报告注明这是行为级证据而非端到端卸载。
- **会话日志只解出第一帧**：`session.v4.jsonl.zstd` 是追加式多帧 zstd，`zlib.zstdDecompressSync` 只解第一帧；用 `npm run --silent session:log -- <文件|会话目录|session-id> [--json] [--full]` 一条命令解全部帧并输出模型/终态/回复（`--silent` 别漏，否则 npm 横幅会破坏 JSON 管道；纯 `.jsonl` fixture 可直接读，非 zstd 非 JSONL 会 exit 1），不要自己手写逐帧解压。
- **把 `session-log.toolErrors:0` 当成工具无失败**：`session-log` 只计 `isError:true`；本机 bash 退出码 1 常是 `isError:false` + 正文 `[exit code: 1]`，由运行管线按文本特征记 `COMMAND_FAILED`，所以 run `errorCount:1` 而 `toolErrors:0` 并不矛盾。验工具错误提取要用 `isError:true` 的真实结构 fixture。
- **只 kill 隔离宿主父进程就换端口重跑**：子进程可能还活着并占着端口。收尾用 `lsof -ti tcp:<port>` 找到占用进程一并 kill，确认端口无 LISTEN。
- **报告详情回列表与文案定位踩坑**：详情页回列表要点「返回列表」，点顶部「看板」标签无效；`getByText('招投标与中标监测')` 会匹配卡片摘要，定位标题/按钮要加 `exact:true` 或限定容器。
- **行为级停用脚本选项名写错**：`createScheduler` 停用探针是 `shouldStop`（`true` 表示停止），不是 `isBundleEnabled`；`isDue` 还需任务有 `createdAt` 并提供 `lastFiredAt` 参照。
- **把隔离宿主的默认工作区缺失当缺陷**：`/workspaces` 为空、页面路由没有创建工作区接口，`task/create` 传路径在注册表为空时回退到宿主 cwd；起宿主前 `cd` 到 `<facts.work>` 即可，别记成 bug。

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
