# 报告格式契约与运行错误管线

本文件描述两件事：一份报告长什么样（格式契约与渲染层级），以及一次运行中的失败如何被采集、存储与展示。

两条链路的共同原则：**规则只有一个来源，可观测的东西不靠提示词保证**。

---

## 一、格式契约

`src/automation/reports/report-contract.ts` 是格式规则的唯一来源。验收闸门（`report-gate.ts`）、HTML 渲染器（`plugin-page/server/reports.ts`）与写作技能（`preset/.../dti-report-templates/SKILL.md`）都从这里取值。

修改一条规则，只应改这一个文件。

`src/automation/roles/prompt-builder.ts` 的 `REPORT_FORM_RULES` 是每轮由 `buildRunPrompt` 注入的形式要求（H2 标题、期号行、分栏与条目、禁表格），不再写进 14 份模板；改它时同步这里与 `test/prompt.test.mjs`。

### 1.1 导出的常量

| 导出 | 内容 | 用途 |
| :-- | :-- | :-- |
| `REPORT_CATEGORIES` | 四类的 key / emoji / 中文标签 | 日报分类、闸门校验、页面图标 |
| `DAILY_MIN_ITEMS` / `DAILY_MAX_ITEMS` | 15 / 25 | 日报条目数边界 |
| `REPORT_TITLE_TEMPLATES` | 四类标题模板（emoji 前置） | 生成标题、校验标题 |
| `TITLE_EMOJI` | `📰` `📊` | 文档标题装饰，渲染时剥离 |
| `RESEARCH_SECTIONS` | 事件链 / 影响判断 / 反例与不确定性 / 观察指标 | 研究主题四层结构 |
| `LEAD_PREFIXES` | 今日判断 / 核心判断 / 结论先行 / 一句话结论 | 兼容旧写法，渲染前剥离 |
| `SECONDARY_PREFIXES` | 影响 → impact，旁注 → note | 引用块语义分档 |
| `SECTION_LABELS` | 事件链 / 影响判断 / 反例与不确定性 / 下周观察指标 / 观察指标 | 标签型 H4 与段落前缀升格共用 |
| `EMOJI_CLASS` | emoji 字符类 | 所有标题解析共用 |

### 1.2 函数

- `reportKindOf(file)` — 从文件名判断 daily / weekly / monthly / research
- `reportTitleFor(kind, period)` — 按模板生成标题
- `reportSeries(file)` / `issueNoFor(rows, series, period)` — 期号：按同系列已发布报告数计算，同周期幂等、跨年不归零
- `categoryLabel(key)` / `categoryEmoji(key)` — 分类查找
- `stripLeadPrefix(text)` / `hasLeadPrefix(text)` — 结论前缀的剥离与检测

### 1.3 日报分类（按领域）

`REPORT_CATEGORIES` 是数字孪生领域的默认分类；其他领域在 `DOMAIN_CATEGORIES` 里各有一套（policy / tech / health），由模板 frontmatter 的 `domain` 选择，`categoriesForDomain(domain)` 取用。日报要求至少覆盖 3 类。

| key | emoji | 标签 |
| :-- | :-- | :-- |
| digital-twin | 🏭 | 数字孪生 |
| physical-ai | 🤖 | 物理 AI |
| world-model | 🌍 | 世界模型 |
| cross | 🔗 | 跨主题 |

---

## 二、Markdown 形状

### 2.1 文档标题

```markdown
## 📰 数字孪生日报 2026-12-06
```

emoji 在最前。写成末尾也能渲染，渲染器会把它移到最前（`normaliseTitleEmoji`），但 md 本身应该是对的。

### 2.2 日报条目

```markdown
### 1. 🏭 条目标题
主内容：一句话说明这条为何重要（普通段落，缩进一级，字号大于次级内容）。
正文 2–4 句，句末内联来源（[来源名](url)，YYYY-MM-DD，一手/二手）。
> 旁注：口径差异或证据缺口（可选，唯一保留引用块的次级内容）。
```

要点：

- 分类 emoji 在序号之后、标题文字之前
- 来源内联在句末括号里，不再单独占一行
- 不写「影响：」前缀，不把主内容包成引用块
- 只有旁注用 `>`

### 2.3 研究主题

```markdown
### 1. 🤖 主题名
结论先行的一句话（普通段落）。

#### 事件链
- 事实，句末内联来源（[来源名](url)，YYYY-MM-DD，一手/二手）

#### 影响判断
#### 反例与不确定性
#### 观察指标
```

主题四层由 `RESEARCH_SECTIONS` 定义。事件链已含内联来源，不再单列「证据」小节重复。

---

## 二·五、去 AI 味链路

报告写完还有一道语感关。它和格式契约是两条独立的线：格式契约管「长什么样」，去 AI 味管「读起来像不像人写的」。

### 2·5.1 三个部件

| 部件 | 位置 | 职责 |
| :-- | :-- | :-- |
| 规范 | `preset/dsh-dti-intel/skills/dti-deslop/SKILL.md` | 语料层词表、结构病、报告体裁硬伤、三遍法、自检清单 |
| 扫描器 | `tools/scan_ai_flavor.py` | 确定性打分，只报不改，离线运行 |
| 接线 | `agent.patch.yml` 的 `# DESLOP` 段 | 两个 writer 强制自检、verifier 记录、lead 决定是否退回 |

### 2·5.2 扫描器的三个维度

1. **命中项**：套话壳、客服腔、抽象名词、空动词、翻案腔、拔高升华、模糊归因、翻译腔、伪重要性等，每条带权重。
2. **结构**：句长变异系数（CV）、段长标准差、破折号密度、加粗与 emoji 密度。CV 低于 0.30 视为平铺，这是最强的结构指纹。
3. **保护区**：代码块、行内代码、链接、URL、frontmatter 整段剥离后再算，URL 里的连字符不算破折号。

评分 = 加权命中 + 密度加成 + 结构罚分，封顶 100。密度加成把「命中数」换算成「每百句命中」，否则短简报里四处套话和长报告里四处套话会得到同样的分。

### 2·5.3 阈值与判定

| 分数 | 判定 | 动作 |
| :-- | :-- | :-- |
| < 15 | 人味足 | 直接发布 |
| 15–34 | 轻微 AI 味 | 通过，lead 可酌情退回 |
| 35–59 | 明显 AI 味 | 退回 writer 改语感 |
| ≥ 60 | 浓重 AI 味 | 退回，重写段落 |

退出码默认恒为 0：脚本只报不改，超阈值是发现而不是命令失败。加 `--strict` 才在超阈值时返回 1，供 CI 闸门使用。默认不返回非零是有意为之——运行记录把 `[exit code: 1]` 记成 COMMAND_FAILED，而改稿要跑多轮，中间不达标的每一轮都会污染运行健康度。读取失败返回 2。

### 2·5.4 与事实校验的边界

扫描分是**语感参考项**，不是拒稿的唯一理由。verifier 的结论只由去重、日期、来源分级与统计闭合决定；lead 在事实无误时按分数决定退回，事实有误时照样拒稿，不许用「语感已过」抵掉事实缺陷。

去 AI 味只改措辞，不许动数字、日期、链接、代码、证据等级（已验证 / 据…报道 / 推测）与格式契约。改完读者对「这事发生没发生、数字是多少」的理解必须完全不变。

### 2·5.5 已知口径差异

分类 emoji 存在两套写法：TypeScript 契约（`report-contract.ts`）与人设用 🏭（U+1F3ED），Python 工具链（`build_analysis.py`、`render_report.py`、`lint_report.py`）用 🏗（U+1F3D7）。两者不是同一个字符，`lint_report.py` 的 `EMOJI_RE` 只认前者，对后者产出的日报会报 `heading_format_invalid`。

扫描器对两种写法都放行，不让这个分歧变成语感罚分。这是既有问题，修复要统一 Python 工具链与契约的 emoji，属于独立改动。

---

## 三、渲染层级

`plugin-page/server/reports.ts` 的 `markdownToHtml` 把 md 转成一个固定层级。样式 token 对齐 answer-me-with-html：字号 11 / 12 / 13 / 14 / 15 / 24，ink-1..3 三级灰。

### 3.1 引用块分档

`quoteKind()` 按前缀与位置判断：

| 类型 | 判定 | 呈现 |
| :-- | :-- | :-- |
| `lead` | 首个条目之前的引用，或带「今日判断/核心判断」前缀 | 唯一带底色卡片，字号 17px |
| `topic-lead` | 带「结论先行」前缀，或紧跟主题标题的无前缀裸引用（第一个标签型 H4 之前） | 普通段落（兼容旧写法，渲染器按位置修复） |
| `impact` | 带「影响：」前缀 | 普通段落，剥离前缀 |
| `note` | 带「旁注：」前缀 | 点线引用，最小字号 |
| `meta` | 含「数据源」或「共 N 条」 | 11px 等宽小字 |
| `quote` | 其余 | 中性灰线 |

### 3.2 缩进阶梯

| 层级 | 缩进 | 说明 |
| :-- | :-- | :-- |
| 条目标题 | 0 | 定位基准 |
| 主内容段落 | 16px | `p.item-body`，字号 15px，段首缩进 2em |
| 次级内容 | 16px + 左细线 | `.item-section`，由标签型 H4 或前缀段落触发 |
| 旁注 | 16px | 与主内容同起点，点线区分 |

H4 分两种形态，由 `isSectionLabel()` 区分：

- **内容型 H4**（趋势1、转折点2、上期 T1…）：渲染为真小节标题（15px 深色），其下正文按主内容排版。月度深潜靠它撑起层级。
- **标签型 H4**（`SECTION_LABELS` 中的名字）：安静的小节标签（13px 灰色），打开 `.item-section` 次级区块。

writer 把小节写成段落前缀（「影响判断（置信度 medium）：正文…」）时，`splitSectionPrefix()` 在渲染时把前缀升格为标签型 H4，两种写法观感一致。

三种报告共用同一套缩进，日报、周报、月报的阅读深度一致。

### 3.3 阅读体验约定

- `**` 加粗以强调色高亮（`--r-accent`），writer 只给关键数字、关键结论与风险词加粗。
- 正文段落段首缩进 2em；引用块、列表、标题不受影响。
- 次级段落行距 1.7、段间距 8px；正文行长上限 60rem。
- 报告 HTML 在每次打开时按 md 重新渲染覆盖，改渲染器后旧报告自动生效。

### 3.4 单一渲染器

`/report/html` 只由插件渲染：读取 md、渲染、覆盖同名 `.html`。writer 不再自己出 HTML，避免同一份报告出现两套观感。

`renderReportHtml()` 是唯一入口，按报告分类在两套生产版式间选择：`category === 'pictorial'` 走 `report-pictorial.ts` 的 `renderPictorialHtml()`（图卡/绘本版式），其余报告（日报、周报、月报与报纸任务）走 `report-newspaper.ts` 的 `renderNewspaperHtml()`（报纸头版）。`renderReportHtml` 的 `layout` 参数只为旧调用方保留，已不改变输出；`renderLegacyReportHtml()` 是退役的单栏阅读视图，只有 md 解析测试还在用。

版式规则：

| 部件 | 规则 |
| :-- | :-- |
| 报头 | 宋体大标题 + 期号行 + 双线分隔 |
| 多栏 | `.paper-columns{columns:4 240px}`，CSS 多栏流式排布。不用 grid：grid 的行高取最长单元，短栏目会留出整页空白，条目也会被栏边界拆开 |
| 收窄 | `@media(max-width:760px)` 收成单栏；栏宽不足 240px 时浏览器自动减栏 |
| 分栏来源 | 日报按条目分类 emoji 归入固定栏目；周报用编号条目加 `####`（事件链 / 影响判断…）拼出主题内部结构；月报用 `###` 作栏目、`####` 作主题 |
| 分类识别 | 卡片分类由 `report-derived.ts` 的 `reportCategory()` 按文件名判断：`/newspaper|报纸/` 为 newspaper，monitor、market 同理，其余交给 `reportKindOf` |

报告详情骨架屏沿用同一套列数口径（容器查询 1038 / 772 / 506px 分别是 4 / 3 / 2 栏，760px 以下单栏），加载占位与真实报告列数一致，替换时不跳版。

---

## 四、运行错误管线

### 4.1 采集

`automation/runs/session-runner.ts` 在运行期间监听 `session/event`：

1. `tool/call` / `tool/ptc-dispatch` — 记录 callId → 工具名、callId → 调用目标（url / query / path）
2. `tool/result` — 两条通道识别失败：`message.isError === true`，**或** `inferToolFailure()` 按文本特征命中（exit code、SSRF_BLOCKED、TOOL_TIMEOUT、NETWORK_ERROR、HTTP 4xx/5xx）。具体模式优先于通用 `Error:` / `Traceback`

**关键**：`session/event` 的 session 把 header 扁平暴露，`parentSession` 在顶层字段而非 `.header` 内。血缘判断两种形态都要读，否则子代理的失败全部丢失。

**订阅必须 `{ global: true }`**：定时运行在 scheduler 上下文里执行，与页面手动运行的上下文不同。不带 `global` 的监听会被上下文过滤掉该会话（及其子代理）的事件，运行列表就会把「有失败」误报成「无错误」。另外 `parentSession` 与 sessionId 的 `session-` 前缀在比较前统一归一化（主会话带前缀、子代理 id 可能不带）。

> 为什么不能只看 `isError`：bash 与 HTTP 的真实失败常以 `isError: false` 返回，只按标志位过滤会漏掉大部分工具失败（此为已验收的规则）。

### 4.2 错误条目

```ts
interface RunErrorEntry {
  at: string          // ISO 时间
  phase: string       // turn / tool / timeout / storage / session / delivery
  severity: 'error' | 'warn'
  code: string        // INVALID_ARGS / tool_error / ...
  message: string     // 脱敏后，上限 2000 字符
  tool?: string       // 工具名
  callId?: string     // 调用 id，用于关联
  call?: string       // 调用目标（url / query / path）
}
```

### 4.3 脱敏

`sanitizeRunMessage()`：

- 删除控制字符、统一换行
- 抹除 `Bearer …`、`sk-…` 与同时含大小写和数字的长 token
- 只替换绝对路径前缀，**保留堆栈的文件名与行号**（这是最有用的部分）

上限 2000 字符，与 CapGen 一致。上限过小会截掉关键堆栈。

### 4.4 运行结论不受错误影响

运行状态只由 `turn/end` 与实际执行异常决定。工具失败、投递失败只写入 `errors[]`，成功运行可以带错误——这能解释某天报告覆盖为何偏薄。

两类例外由专门机制处理，见 `docs/engineering-lessons-2026-12-09.md`：

- **产物核验**：报告类运行标记成功前，检查 `reports/` 是否有本轮之后的新文件，缺失记 `NO_ARTIFACT`（storage/warn）。
- **重启恢复**：进程重启落在收尾前的运行，按会话日志能否证明 `turn/end` 收口为终态或 `unknown_after_restart`；被占用而跳过的调度点写 `skipped_overlap`（终态，不计失败）。

### 4.5 展示

运行页每条错误显示：工具名、调用目标、多行消息、错误码。超过两行折叠，点击展开。

**文案归属在客户端**：生命周期类错误（`NO_ARTIFACT`、`NO_TURN_BOUNDARY`、`unknown_after_restart`、`recovered_after_restart`、`SKIPPED_OVERLAP`）由页面按 `code` 出本地化文案；工具类失败保留技术原文——它要点名出错的命令或路径。服务端中文句只是 API 兜底，不经本界面渲染。

---

## 五、历史回溯

`scripts/backfill-run-errors.mjs`（`npm run backfill:runs`）从会话日志重读失败并回填 `runs.jsonl`。

~~~bash
npm run backfill:runs -- --dry   # 只预览，不写入
npm run backfill:runs            # 写入
~~~

行为：

- 按运行记录的 `sessionId` 找会话日志（支持 zstd 多帧解压）
- 沿子代理血缘展开整棵会话树
- 与已有 `errors[]` 合并去重，保留最近 20 条
- 支持 `--run <runId>` 只回填单个运行；仍在 running 的运行自动跳过（其终态行会覆盖，等结算后再补）
- 幂等：重复执行不叠加

边界：无 `sessionId` 的运行无法回溯；有 `sessionId` 且日志中无 `isError` 的运行确认干净。

---

## 六、验收

`report-gate.ts` 的 `checkDailyReport(md, { kind })` 是可观测项的权威判定：

| 检查 | daily | 研究类 |
| :-- | :-- | :-- |
| 条目数 15–25 | 是 | 否 |
| 四分类齐全 | 是 | 否 |
| 每条含来源链接 | 是 | 是 |
| 无表格 / 无 `---` | 是 | 是 |
| emoji 位置告警 | 是 | 是 |
| 判断前缀告警 | 是 | 是 |

研究报告只查形状（来源、禁用标记、位置），不套用日报的条数与分类规则。

---

## 七、改规则的正确姿势

1. 改 `report-contract.ts` 的常量
2. 若涉及渲染，改 `reports.ts`
3. 同步 `dti-report-templates/SKILL.md` 与写作人设
4. 补或改测试（`test/page-data.test.mjs`、`test/report-gate.test.mjs`、`test/report-style-prompt.test.mjs`）
5. `npm run build && npm test`

不要只改其中一处：三处各自为政正是历史上排版反复返工的根因。

---

## 八、会话工具配对失衡的诊断

Compaction 要求 surface 上每个 `tool/result` 都有对应的工具调用。若一次检查点的替换区间收尾落在「发起工具调用的 assistant 消息」上，它的结果会留在 surface，下一次 compaction 报
`tool-pairing balance: tool/result at surface seq N has no matching tool-call (corrupt surface)`。

~~~bash
node scripts/repair-session-pairing.mjs ~/.dsh/sessions/<group>/<session-id>
~~~

脚本只做诊断，列出缺陷的检查点区间与孤儿结果，不修改日志。从原始事件重建 DSH 的精确 surface 顺序并不可靠，写回有丢事件风险，因此不做自动修复。

受影响会话的处理：新建会话（surface 干净，compaction 正常），或继续使用但不压缩。两种情况都不丢历史。
