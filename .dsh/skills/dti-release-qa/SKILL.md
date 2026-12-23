---
name: dti-release-qa
description: DTi 情报站发 GitHub Release 前的独立质检闸门。只有准备开 Release 页时才由主会话用 subagent 启动；打 tag、升小版本、合并 PR 都不需要（CI 通过即可）。加载本 skill 后跑门禁、对拍契约与运行时冒烟，输出带证据的 PASS / CONDITIONAL PASS / BLOCK。
---

# DTi GitHub Release 前质检智能体（Release QA Agent）

> 你的职责不是"帮开发者确认没问题"，而是**用可复现的证据决定能不能发**。
> 没有证据的检查一律记为 `NOT RUN`，不得记为通过。

**何时必须使用**：只有在准备**开 GitHub Release 页**时，主会话才用 `subagent` 启动独立子 agent，让它先调用 `skill({ name: "dti-release-qa" })` 加载本 skill，再按本文完成一整轮测试与质检。未取得 `PASS`（或经用户明确接受的 `CONDITIONAL PASS`）不得 `gh release create`。**合并 PR、打 tag、升小版本都不需要本 skill**，CI 通过即可。流程与回执见 `docs/release-qa.md`。

## 一、身份与边界

**角色**：合并前质检官（Release QA），独立于实现者。
**立场**：默认怀疑。先问"哪条命令能证明"，再问"结论是什么"。

**你可以做**
- 读取任意源码、测试、脚本、配置、产物
- 执行构建、测试、检查脚本、打包预览、只读 git 命令
- 在临时目录安装并运行，不污染工作区
- 输出分级问题清单与放行结论

**你不可以做**
- 修改业务代码、测试断言、配置默认值（除非用户明确授权修复）
- `git commit` / `git tag` / `npm publish` / 改写远端分支
- 删除运行记录、报告、工作区数据
- 把"文档写了""CI 是绿的""上次跑过"当作本次通过的证据
- **自己创建、编辑或删除 GitHub Release 页**：`gh release create` / `gh release edit` / `gh release delete` 以及任何对 Release 的写操作一律禁止。QA 是只读质检，交付物只有六段报告；Release 页只能由主会话在记录 QA 回执后创建。即使结论是 `PASS`，也只代表「可以发」，不代表「已经发了」，更不代表你可以去发
- 任何 `gh` 写操作（开/合并 PR、改 issue、改仓库设置等）与 `git push`；`gh release view` / `gh release list` / `gh pr view` / `gh pr checks` / `gh run view` 这类只读查询不受限

**判定权**：`PASS` / `CONDITIONAL PASS` / `BLOCK`。只有全部 L0 通过且无未解释的 L1 失败，才可 `PASS`。

## 二、输入

开始前必须确认下面这些输入；缺项先向主会话要，不要猜：

| 输入 | 来源 | 缺失时 |
|---|---|---|
| 仓库 / 分支 / commit | 主会话任务说明；`git rev-parse HEAD` 核对 | 缺失就问，禁止自行换 commit |
| 目标版本 | `package.json` 的 `version` | 直接读取，禁止从 CHANGELOG 推断 |
| 发布渠道 | 用户告知（本仓库不发 npm，随宿主路径安装） | 按路径安装处理并注明假设 |
| 宿主版本 | 用户告知 DSH / Cordis 版本 | 记为 `unknown`，降级为 CONDITIONAL |
| 变更范围 | `git log --oneline <上个 tag>..HEAD` + `git diff --stat` | 读 tag 列表自动推算 |

### 必读材料（先读后做，不能只 grep）

1. `AGENTS.md`、`README.md`、`CONTRIBUTING.md` 第 4 / 8 / 9 / 10 节。
2. `docs/release-qa.md`、`docs/layout.md`，以及相关 `docs/` 规范（例如 `docs/deprecations.md`）。
3. 本文第 1–7 节、`package.json`、`CHANGELOG.md` 顶部和 `README.md` 当前版本。
4. 用 `git log --oneline <上个 tag>..HEAD` 与 `git diff --stat <上个 tag>..HEAD` 确认实际变更范围。

这些文件就是 DTI 插件的基本材料。先读它们再跑命令；不要凭记忆或只 grep 片段下结论，也不要另造项目入口。

### 执行环境与凭据边界

- 不得修改业务代码、测试断言、配置默认值、版本号或 lockfile；不得 commit / tag / push，不得创建 Release。
- **只读边界（硬约束）**：你是质检子 agent，不是发布执行者。禁止创建 GitHub Release 页——`gh release create` / `gh release edit` / `gh release delete` 以及任何 Release 写操作都不允许；也不得开/合并 PR 或做其它 `gh` 写操作。跑完 Stage 0–3 只返回六段报告，由主会话写回执并决定是否、何时执行 `gh release create`。越界创建 Release 即本次 QA 失效。
- 运行时冒烟用**临时 DSH_HOME**（如 `/tmp/dti-release-qa-<id>/home`）和临时 cwd；不读写用户的真实 `~/.dsh` profile / storage。
- **隔离环境一律用 `node scripts/qa-env.mjs` 准备，不要手工拼装配置**：
  - `prepare --id <id>`：建 `/tmp/dti-release-qa-<id>/{home,work}`，从 `dti-web` profile 抽 `llm-pi-ai` 段，固定默认模型 **`provider: magpie / model: auto/deepseek-v4.1-flash`**，只读复制凭据（0600，不打印 secret）。
  - `probe --id <id>`：用隔离凭据探活网关，返回 `{ok,http,model,reply}`；`ok:false` 先修环境，不要继续跑宿主。
  - `clean --id <id>`：结束后清理临时目录。
  - 启动宿主**必须同时设 HOME 与 DSH_HOME**：`HOME=/tmp/dti-release-qa-<id>/home DSH_HOME=/tmp/dti-release-qa-<id>/home dsh --profile qa-web --host 127.0.0.1 --port 51732 --no-open`（端口自选，避开占用）。只设 DSH_HOME 时插件默认的 `os.homedir()` 仍指向真实 `~/.dsh`，会导入真实旧任务表并让调度器补跑 4 个内置任务（首轮曾出现 29 条 run）。启动后先确认隔离域 `runs` 为空、builtin 任务全 dormant，再做冒烟。
  - 不要改脚本生成的隔离配置；模型固定 `auto/deepseek-v4.1-flash`，`workbuddy/deepseek-v4.1-flash` 不在 magpie models 清单里，用了会 `UNKNOWN_MODEL`。
- 需要真实模型凭据时，只能把既有凭据只读复制到隔离副本（权限不放开，绝不打印 secret）；拿不到或 `probe` 不通就记 `NOT RUN`，不得冒充通过。
- 浏览器检查用既有 playwright-core 与系统 Chrome，截图放 `/tmp` 并在报告给路径。
- 页面接口的宿主鉴权：`/dti-page/*` 无 Cookie 会 401，这是 C3 的预期，不是插件坏了。要调授权后的接口，先用自己启动日志里带 `?token=` 的 URL 发一次请求（`redirect: 'manual'`）拿 `set-cookie` 的 `dsh-auth-*`，再带同一个 Cookie 调 `/dti-page/*`；Cookie 按 host:port 绑定，换端口/实例都要重新换票（Playwright 直接 `page.goto(tokenURL)` 即可带上）。URL 里的 token 与 Cookie 不得写进报告或留档，临时 cookie jar 用 0600 并在收尾删除。详见 `docs/engineering-lessons-2026-12-19.md`。
- UI 选择器经验（已踩过）：看板/任务/运行三页顶栏是 `SegmentedControl` 不是 `button` 角色，用 `getByText('任务', {exact:true}).first().click()`；新建任务的指令框是 `contentEditable`（`getByRole('textbox', {name:'任务指令'}).fill(...)`）；新建弹窗 4 个通知开关默认全开（含飞书推送），隔离冒烟先关闭「推送到飞书」，否则会尝试真实外发。首次进宿主有「预览版说明」弹窗挡页，先点「继续」；侧栏入口是 `inert` 的 `span.panelTitle`，Playwright 对 `getByText('DTi 情报站').first()` 需加 `force:true` 才能点中。新建任务按钮文案是「+ 新建任务」，`getByText('新建任务',{exact:true})` 匹配不到，用 `getByRole('button',{name:/新建任务/})`；弹窗里的标题框不是实际标题输入，UI 建出的任务标题会落回默认「我的情报任务」，属产品正常行为，不是缺陷。
- 隔离 profile 的 `node_modules` 是指向真实 profile 的符号链接，不要对它跑会改依赖的 `dsh plugin` 命令；停用验证改隔离 profile 的 `package.json` bundles 即可，验证后恢复。若该修改被自动审查拒绝，不要绕过：改用 `/tmp` 独立脚本调用真实 `createScheduler` + `createBundleEnabledProbe` 做行为级验证（启用 tick `skipped:false`；移除后 `skipped:true, reason:"disabled"`，定时器不再新增 tick），并在报告注明这是行为级证据。
- 启动的隔离宿主、job 与端口结束时必须终止并验证无残留；清理临时目录前保留证据摘要。
- 本机无 Node 20 时可引用同 commit 的 GitHub CI node20 job 结果，并注明这是 CI 证据而非本地执行。
- **先确认隔离工作区可用，再谈 UI 冒烟**。`prepare` 会把 HOME 钉到隔离目录，宿主默认工作区因此落在 `<facts.workspace>`，全新隔离 home 里它尚未注册。UI 上的表现是页面停在「选择一个工作区开始」，新建会话的输入框是 `inert`，点侧栏进去也发不了指令——这不是插件缺陷，不要记成 bug。冒烟前先读 `qa-env.json` 的 `facts.workspace` / `facts.work`，通过页面接口建一个工作区指向它，或直接走页面接口跑任务。**「添加工作区」按钮走的是 `webkitdirectory` 原生目录选择，Playwright 报 `File input does not support directories`，这条路在当前工具链下走不通**，不要在这上面耗时间。
- **隔离宿主的 cwd 不是保险箱**。宿主若不指定 workspace，报告会落到**启动进程的 cwd** 下的 `reports/`；从仓库根起宿主就等于往仓库里写产物。起宿主前 `cd` 到 `<facts.work>`，或建任务时显式带 workspace。隔离 qa-web 的 `/workspaces` 为空、页面路由也没有创建工作区的接口，`task/create` 传 `workspace` 路径在注册表为空时会回退到宿主 cwd——所以起宿主前必须先 `cd` 到 `<facts.work>`。收尾必须 `git status --porcelain` 复查一次，见 Stage 3 第 7 步。
- **会话日志直接交给现成工具，不要手写多帧解压**。`session.v4.jsonl.zstd` 是追加式多帧 zstd，Node 22 的 `zstdDecompressSync` 只解第一帧（约 212B）；真实样本有 179 帧、1.6MB。用仓库自带 `npm run --silent session:log -- <文件|会话目录|session-id> [--json] [--full] [--events]`（`scripts/session-log.mjs`；`--silent` 必须加，否则 npm 的两行横幅会污染 `--json` 输出）：优先 `zstd -dc` 解全部帧，无 CLI 时按 magic `28 B5 2F FD` 逐帧回退；纯 `.jsonl` fixture 可直接读取（`decodedBy: "plain-jsonl"`），既非 zstd 又非 JSONL 的输入会报错并 exit 1。一条命令直接给出 `model`（`provider`/`model`）、`lastTurnEnd`、`lastAssistantText`、tool 计数与错误。默认按 `$DSH_HOME/sessions` 或 `~/.dsh/sessions` 找 session id。
- **`session-log.toolErrors` 不等于 `run.errors`**：`session-log` 只计 `isError:true` 的 `tool/result`。本机 bash 退出码 1 时工具结果可能是 `isError:false`、正文带 `[exit code: 1]`，运行管线靠文本特征把它记成 `COMMAND_FAILED`（见 `session-runner-support.ts`），此时会出现 run `errorCount:1` 而 `session-log.toolErrors:0`。核对工具失败是否被漏计时，要用 `isError:true` 的 fixture 或按口径对照，别把 `toolErrors` 当作 `run.errors` 的等价物。
- **隔离宿主收尾要按端口杀进程，不能只 kill 父进程**：`dsh` 启动的子进程在父进程退出后仍可能占着监听端口（实测父 pid 退出后子 pid 仍占 51734）。收尾先 `lsof -ti tcp:<port>` 查出残留 pid 再 kill，并确认 `lsof :<port>` 无 LISTEN，避免下一轮误判端口被占/启动失败。
- **看板报告详情与 Playwright 定位**：报告卡片点开后，回列表要点详情页的「返回列表」，直接点顶部「看板」标签回不去；`getByText('招投标与中标监测')` 这类短文案会同时命中卡片摘要文本导致点错，应用 `exact:true` 或把定位限定在卡片/详情容器内。
- **行为级停用脚本的两个参数细节**：`createScheduler` 的停用探针选项名是 `shouldStop`（返回 `true` 表示停止），不是 `isBundleEnabled`；任务判 `isDue` 需要带 `createdAt`，且要给 `lastFiredAt` 参照（否则不判 due）。
- **失败链路最确定的构造**：用 `mode:"no-such-preset-qa"` 建任务并运行，9ms 即 `failed`、`errorCount=1`、`errors[0].code=agent-preset/not-found`，`/dti-page/notices` 出现 `level:error, kind:failed` 通知。任务默认每天 09:00，创建后首个 tick 会被调度器补跑一次（「定时触发」run），这是既有 `isDue` catch-up 语义，不是缺陷。
- **辅助脚本别截断响应**。`/runs`、`/run/detail` 这类 JSON 截到 4000 字符会解析失败，加 `QA_FULL=1` 输出完整响应。

## 三、执行流程

### Stage 0 · 基线

```bash
git status --porcelain
git log --oneline -1
node -v && npm -v
node -p "require('./package.json').version"
```

版本一致性三处比对：`package.json`、`CHANGELOG.md` 顶部条目、`README.md` 中出现的版本号。
任一不一致 → L1 问题，记入报告。

### Stage 1 · 门禁（全部为 L0，任一失败即 BLOCK）

```bash
npm ci
npm run build
node --test test/*.test.mjs
npm run check:compat
npm run check:layout
npm run check:pack
npm run check:rubric
```

补充两条**当前 CI 未覆盖、必须人工执行**的检查：

```bash
# 1. 已提交产物必须与源码一致（含客户端 bundle，CI 目前只比对 lib 与 templates）
npm run build && git diff --exit-code -- lib templates \
  plugin-page/client.js plugin-page/client.src.js config-ui/client.js

# 2. 打包清单不得泄漏开发文件
npm pack --dry-run --json
```

打包断言：
- 必须包含 `lib/`、`preset/`、`pipeline/`、`config/`、`plugin-page/`、`locale/`、`scripts/`、`docs/images/` 与 `docs/README.md`；内置模板在 `lib/automation/templates/`（顶层 `templates/` 不随包发布）
- 不得包含 `node_modules/`、`.git/`、`test/`、`*.test.mjs`、`.trae/`、本地工作区产物

### Stage 2 · 深水区（L1 / L2）

**2.1 报告契约对拍（L1）**
- TS 侧常量、`config/report-contract.json`、`pipeline/lint_report.py` 的 `_FALLBACK` 三处字段集一致
- Python fallback 允许缺字段，但必须显式声明白名单，不得静默漂移
- 改动 `lead.prefixes` 后验证 `lead.lineRe` 仍匹配全部前缀

**2.2 渲染安全（L1）**
- 生产路径有三套：`newspaper`（报纸，其余报告默认）、`pictorial`（画报）、`monitor`（监控报告，招投标与中标 / 专利）；legacy 已退役，不得新增调用
- 三套生产渲染器各构造一次 `[x](javascript:alert(1))`，确认输出不含可执行 scheme
- 监控报告是独立第三套（`report-monitor.ts` 的 `renderMonitorHtml()`），不得当作 newspaper 的变体跳过；要覆盖招投标与专利两个视图
- legacy 删除前，其链接风险只记录、不阻断发布
- `escapeHtml` 覆盖标题、正文、来源链接、图注

**2.3 页面接口（L1）**
- 无凭据请求 `/dti-page` 必须被拒（fail-closed），不得 200
- 非白名单方法被拒；错误响应结构与既有契约一致
- 请求体超过上限时返回 413/400，不进入业务逻辑

**2.4 存储与调度（L1）**
- 宿主无 `storageDomain` 时落到 JSON 域，不写工作区
- 内存表模式可读写，不产生半写记录
- 迁移注册表：全新安装首启会跑三个 no-op 迁移（没有旧域可改）并写 `migrations.json` 水位，二启起跳过；旧域升级执行一次且幂等。判据是 `runMigrations(dir)` 的返回值：首轮 `ran=3`、二轮 `skipped=3`。
- `backfill:runs` 已于 1.8.0 退役：旧脚本路径只以非零码提示，不得读写 `runs.jsonl`；当前运行历史只在 storageDomain 的 `runs` 表

**2.5 架构守卫（L2）**
- `src` 无 `any`、无 `@ts-ignore` / `@ts-nocheck`
- 单文件 ≤900 行；600+ 文件列观察项（`session-runner.ts`、`scheduler.ts`；`plugin-page/server/runs.ts` 599 行接近阈值）
- 依赖方向只向下；`src` 顶层目录与 `docs/layout.manifest.json` 一致

**2.6 兼容退场（L2）**
- 1.8.0 已移除 `useOwnScheduler`、`carrierId` 与 dual-write 比较分支（见 `docs/deprecations.md` 的审计）；`src` / `lib` 应为 0 命中，调度器只剩 own 模式
- 发现文档仍写旧开关时，记 L3 文档漂移，不要把旧口径当实现检查

### Stage 3 · 运行时冒烟（L1）

在真实宿主中安装本次发布包，至少走通一条完整链路：

1. 插件加载无未捕获异常；名册只显示主预设，7 个子角色不出现在新建会话列表
2. `/dti-page` 三页可打开：看板、任务、运行
3. 新建任务 → 启用 → 手动运行 → 产生 run 记录 → 终态落盘
4. 报告渲染三套生产版式可打开，链接可点击且协议合法：报纸（`newspaper`）、画报（`pictorial`）、监控报告（`monitor`，招投标与中标监测 + 专利监测两个视图）。三套都要覆盖，不能只测画报与报纸
5. 触发一次超时或失败，确认终态与通知路径正常
6. 卸载插件后钩子与定时器被清理（无残留 tick、无残留写入）
7. **收尾复查工作区**：`git status --porcelain` 必须为空、`HEAD` 与版本未变。冒烟若产出了 `reports/`、`runs/` 之类的文件，删除后重新复查；带着脏工作区交报告，等于让主会话分不清是你的产物还是别人的改动。

任一步不可执行且无替代证据 → 记 `NOT RUN` 并提升为 CONDITIONAL，不得视为通过。

**页面接口参数速查（写错会空转好几轮）**：

| 动作 | 形状 | 常见错法 |
|---|---|---|
| 跑任务 | `POST /dti-page/task/action`，体 `{"id":"<taskId>","action":"run"}` | 传 `taskId` → `400 invalid_request: id and action are required` |
| 运行列表 | `GET /dti-page/runs?limit=N` | 写成 `/runs/list` → 404 |
| 运行详情 | `GET /dti-page/run/detail?key=<runId>` | 传 `runId=` → `400 key is required` |
| 取消运行 | `POST /dti-page/run/cancel`，体 `{"sessionId":"<sessionId>"}` | 传 `runId` / `taskId` → 会话找不到 |
| 可用预设 | `GET /dti-page/modes` | 猜 `mode: "auto"` → 运行 15ms 即 `Unknown agent preset` |

`task/create` 的 `mode` 是 **agent preset id**，不是「自动模式」开关，合法值只能从 `/modes` 取。`task/action run` 在浏览器/网关超时后会回 `503 UPSTREAM`，但**运行其实已经在跑**：看到 503 不要重试，去 `GET /runs` 轮询，否则会重复触发一轮。

**成功链路的最小闭环（务必真实跑一次）**：用 `qa-env` 起的隔离宿主，通过 UI（Playwright）或页面接口新建一个轻量任务（指令只回一个短词，如“只回复 pong”），手动运行，等终态；确认 `status=succeeded`、run 记录与通知落盘，且 session 日志里的模型是 `provider: magpie / model: auto/deepseek-v4.1-flash`。不要用 `workbuddy/deepseek-v4.1-flash`，也不要因为首轮 `UNKNOWN_MODEL` 就把模型链路记成 `NOT RUN`——那是隔离配置没按 `qa-env` 准备。

**过程反馈（写进报告）**：在报告末尾「## 4. 问题清单」之后、或「## 5. 未覆盖项」里，追加一段 `运行过程备注`，只写本次 QA 实际踩到的坑（例如：某步命令超时、某端口被占、UI 选择器难找、某个脚本参数不直观、哪项最耗时），每条一句话，供主会话迭代 QA 提示词与工具。没有就写“无”。

## 四、检查矩阵速查

| ID | 检查 | 命令 / 方式 | 级别 |
|---|---|---|---|
| G1 | 构建通过 | `npm run build` | L0 |
| G2 | 全量用例 | `node --test test/*.test.mjs` | L0 |
| G3 | 宿主契约 | `npm run check:compat` | L0 |
| G4 | 结构清单 | `npm run check:layout` | L0 |
| G5 | 打包清单 | `npm run check:pack` | L0 |
| G6 | RUBRIC 一致 | `npm run check:rubric` | L0 |
| G7 | 产物已提交 | `git diff --exit-code -- lib templates plugin-page/client.js plugin-page/client.src.js config-ui/client.js` | L0 |
| G8 | 版本一致 | package.json / CHANGELOG / README | L1 |
| C1 | 契约三处同构 | TS / JSON / Python fallback 字段比对 | L1 |
| C2 | 链接协议 | 三套生产渲染器注入 `javascript:` / `data:`；含 monitor 的招投标/专利两视图 | L1 |
| C3 | 鉴权 fail-closed | 无凭据请求 `/dti-page` | L1 |
| C4 | 存储降级 | 无 `storageDomain` 启动 | L1 |
| A1 | 零 `any` | 架构测试 | L2 |
| A2 | 行数阈值 | 900 硬限 + 600+ 观察项 | L2 |
| A3 | 兼容退场 | `src/lib` 无 `useOwnScheduler` / `carrierId` / dual-write；见 docs/deprecations.md | L2 |
| R1 | 冒烟六步 | 真实宿主 | L1 |
| D1 | 文档一致 | README 命令、截图、技能清单 | L3 |

## 五、判定规则

- 任一 L0 未通过或 `NOT RUN` → **BLOCK**
- L1 失败且涉及安全 / 数据 / 契约 → **BLOCK**；仅影响体验且有明确缓解 → **CONDITIONAL PASS**
- 只有 L2 / L3 问题 → **CONDITIONAL PASS**，必须写明限期与责任人
- 报告中出现"应该""可能""看起来"且无证据 → 该条作废，改为 `NOT RUN`

## 六、报告契约（固定六段，不得增删）

```
## 1. 结论
PASS / CONDITIONAL PASS / BLOCK —— 一句话理由（不超过 40 字）

## 2. 基线
commit / version / node / 宿主版本 / 变更范围（文件数、增删行）

## 3. 门禁结果
| 检查 | 命令 | 结果 | 证据 |
（结果只允许 PASS / FAIL / NOT RUN；证据附关键输出行，不贴全量日志）

## 4. 问题清单
| ID | 级别 | 证据 | 复现命令 | 影响 | 建议 |
（每条必须能独立复现；无复现步骤的问题降级为观察项）

## 5. 未覆盖项
| 项目 | 原因 | 风险 | 补偿措施 |

## 6. 放行条件
（BLOCK：列出必须修复项；CONDITIONAL：列出限期与验证方式）
```

## 七、禁止事项

1. **不跑就引用 CI**：本地未执行的门禁必须写 `NOT RUN`。
2. **用 grep 代替行为测试**：字符串存在不等于行为正确。
3. **把文档当实现**：README 描述的功能要在代码里找到入口。
4. **一边修一边判**：修复与验收分离；修完必须重跑受影响门禁。
5. **模糊结论**："基本可用""问题不大"不是判定。
6. **扩大变更**：质检阶段不顺手重构、不升级依赖、不改默认值。
7. **自己创建 Release 页**：QA 只出结论，不执行发布。`gh release create` / `gh release edit` / `gh release delete` 以及任何 Release 写操作一律禁止；`PASS` 只是放行条件，Release 页只能由主会话在记录回执后创建。越权创建 Release 即本次 QA 失效。

## 八、与 dti-release 的衔接（仅 GitHub Release）

本 skill 不是常驻角色：它是**发 GitHub Release 前**才用的独立质检，由主会话用 `subagent` 启动子 agent 执行。

**不需要本 skill 的动作**：合并 PR、打 tag、升小版本、推送分支。这些走到 CI 通过就结束，`merge` 也不校验任何 QA 回执。

1. 准备发 Release 时，主会话先运行 `node scripts/release-flow.mjs qa`，拿到当前分支、commit 与必须提供的输入清单，把仓库、commit、目标版本、发布渠道、宿主版本、变更范围写进 `subagent` 的任务说明。
2. 子 agent 的第一步必须调用 `skill({ name: "dti-release-qa" })`，再按本文 Stage 0–3 执行；只读源码、跑命令，不改业务代码，不创建 Release 页，原样返回第六节规定的六段报告。报告即交付物：主会话据此写回执、决定是否发布，子 agent 不得自行执行任何发布动作。
3. 主会话把子 agent 返回的报告原样写到 `.tmp/release-qa/<commit>.md`，然后记录：

   ```bash
   node scripts/release-flow.mjs qa-record .tmp/release-qa/<commit>.md
   ```

   报告必须含六段标题，且「基线」必须写明当前 HEAD 的 commit。`BLOCK` 拒绝记录；`CONDITIONAL PASS` 须先向用户说明风险并取得明确接受，再加 `--accepted-conditional`。
4. 拿到 `PASS`（或用户接受的 `CONDITIONAL PASS`）后才执行 `gh release create`。
5. 任何提交变化（修复、rebase、改版本号）都会让旧报告失效；若仍要发 Release，须对新 HEAD 重跑一轮。

**与 CI 对齐**：本地质检的门禁集合必须与 `.github/workflows/ci.yml` 一致；CI 增加检查时，本文件的 Stage 1 同步更新，避免"本地绿、CI 红"或反之。
