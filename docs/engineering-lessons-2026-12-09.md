# 工程复盘 2026-12-09

本轮从"模板与任务合并"一路做到"按钮标签换宿主组件"。下面按"踩过什么坑、落下什么约定"整理，供后来者少走弯路。

## 一、真实截图验证是硬要求

测试全绿不等于页面能看。本轮两次翻车都只有截图能发现：

1. 新建任务弹框整页黑屏。原因是 hook 写在了 `if (!open) return null` 之后。
2. 宿主 `Modal` 在插件页里渲染成整屏白板，不是居中弹框。

流程（已验证可用）：

~~~bash
DTI_PIPELINE_ROOT=~/.dsh/automation/digital-twin-intel-pipeline \
  node "/Applications/DeepSeek Harness.app/Contents/Resources/app/dsh/node_modules/@deepseek-ai/dsh/lib/bin.js" \
  --profile dti-web --host 127.0.0.1 --port 51290 --no-open
# 输出形如 http://127.0.0.1:51290/?token=...
~~~

~~~js
const { chromium } = require(process.env.HOME + '/.dsh/profiles/desktop/node_modules/playwright-core');
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await p.goto(url, { waitUntil: 'networkidle' });
await p.getByText('DTi 新闻情报站', { exact: true }).first().click(); // 进入插件页
await p.screenshot({ path: '.tmp/shots/tasks.png' });
~~~

要点：`playwright-core` 在 desktop profile 的 `node_modules` 下，不在本仓；浏览器用系统 Chrome（`channel: 'chrome'`）。

## 二、React hook 绝不能落在提前返回之后

弹框关闭时走 `return null`，hook 数量与打开时不同，React 直接抛错，整页空白。

现在有测试 `the new-task dialog keeps every hook above its open guard` 守着。配置卡也踩过同一次，改法一样：hook 上移。

## 三、宿主组件：能换的换，不能换的说清楚

| 组件 | 结论 |
| :-- | :-- |
| `Button` | 换。变体 `primary` / `outline` / `ghost`，尺寸 `sm` |
| `Switch` | 换。属性 `checked` / `onChange` / `label` / `disabled` |
| `Tag` | 换。`tone`: `neutral` / `success` / `warning` / `danger` / `info` / `outline` |
| 图标 | 换。`Icon*OutlineRegular` 系列 |
| `Menu` | 早已在用 |
| `Modal` | **不换**。在插件页 iframe 里渲染成整屏白板，保留自写外壳 |

包装思路：调用点只写"这是什么操作"，由 `UiButton` / `Pill` 两个包装映射到宿主属性。这样映射只在一处。

宿主没有危险变体，`dti-btn-danger` 一条样式保留，只给"取消运行"留红色。

## 四、多语言：界面文案一律走词条

- 客户端除 `constants.js` 外不得出现中文字面量；有测试守（只放行日历提示的 zh 分支）。
- 服务端不返回整句给界面，返回结构化字段：提示给 `kind` + 数字，运行诊断给 `code` + `status`。
- 运行诊断按 `code` 在客户端出文案；工具类失败保留技术原文，因为它要点名命令或路径。
- 改词条要同时改 zh 与 en。曾出现两次 `replace` 命中同一处，结果只加了中文。

## 五、分页只有一套

- 服务端 `src/plugin-page/server/paging.ts`：`parsePaging` 读 `before`/`limit`，`pageByCursor` 切片给 `nextBefore`。
- 客户端 `usePagedList`（游标）+ 共用组件 `Pager`。
- 为什么用游标：列表从顶部增长，offset 会平移窗口导致下一页重复一行。
- 任务列表是例外：筛选计数与批量选择需要全量，取全量后前端分页，但翻页条同款。

## 六、文件派生数据按 mtime + size 缓存

报告列表与运行历史都改成这种缓存，键是文件的 `mtimeMs` 与 `size`，变了才重解析。

实测：报告列表 1.97ms → 0.129ms；看板稳定态 4.8ms → 0.55ms。

安全性来自"追加写会改 size/mtime"，并有测试验证"追加后能读到新记录"。

## 七、重启后的运行状态：先证明，再判定

运行在回合结束才收尾。重启落在这之前，记录会永远停在 `running`，报告留在工作区没同步。

- 判断依据不是"进程启动时间"，而是能否从会话日志证明 `turn/end`。
- 证明得了就按该终态收口，记 `recovered_after_restart`；证明不了记 `unknown_after_restart`，绝不静默重试。
- 两种情况下都不搬文件：运行产物留在它自己的工作区，核验直接看那个目录。
- 标记成功前核验报告真的产出，缺失记 `NO_ARTIFACT`。

## 八、调度：单写者 + 调度点身份 + 就绪门

- `owner-lease`：每进程一个 claim 目录，过期最晚者为准，接管抬升 fencing token。
- 调度点身份：`前缀:任务:调度指纹:计划时刻`，触发前先落盘（claim-first），崩了不会重跑同一时刻。
- 被占用而跳过要写 `skipped_overlap` 记录，看板不再空白。
- **就绪门**：占调度点之前先确认 `sessionController` 可用，否则会浪费一个计划时刻且不重试。

## 九、无人值守边界

拦 `ask_user_question` 与 shell 提权参数（`sandbox_permissions` / `justification`）。

不拦写文件——CapGen 拦写是因为它报告由服务生成，DTI 的 lead 必须自己写报告。这条差异两处都写了注释。

## 十、按职责拆，不按行数拆

原先这里写的是「600 行预算会逼出好结构」。那条规则在本轮被证伪：为了把 `session-runner.ts` 压到 600 行以下，第一反应是删注释——注释压完行数没变，说明硬上限在奖励错误行为。真正的信号是「这个模块混了几个变更理由」，行数只是它的粗糙代理。

超预算时的正确拆法：`occurrence.ts`（调度点身份）、`report-derived.ts`（报告派生与缓存）、`paging.ts`（分页）、`run-watchdog.ts`（运行超时看门狗）、`run-artifact.ts`（产物校验）、`run-error-reconcile.ts`（子代理错误对账）。每一次都是先发现「这里在做两件事」，才拆；不是为了行数硬切。

现行规则（`test/architecture.test.mjs`）：

- **> 900 行**：确定混了多个职责，必须拆，测试失败。
- **> 600 行且导出 > 12 个**：可能混了多个职责，需要审视，测试失败。
- **> 600 行但职责单一**：允许。

行业参照：SonarSource S104 把 750 行以上的文件列为可维护性告警供复核；Google 风格指南对函数说「超过约 40 行值得想想能否拆开，前提是不破坏结构」；判据是单一职责，不是数字。

## 十一、本轮的验证口径

每轮结束都跑：`npm run build && npm test && npm run check:compat && npm run check:pack && npm run rubric`。

本轮收尾：588 项测试、compat 8/8、pack 181 文件、rubric 111/111。
