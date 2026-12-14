# 工程经验：2026-12-14（配置卡环境检测与插件设置入口）

本轮改了插件配置卡的页签结构、依赖检测与主页入口。下面几条是可复用的结论，不是流水账。

## 一、配置卡的远程调用要带参数

**现象**：环境检测把三个已安装的插件全报「未检测到」。

**根因**：`ctx.remote.pluginManager.listBundles()` 无参调用。客户端远程要求恰好 1 个参数，无参会抛：

```text
client api: pluginManager/listBundles expected 1 argument(s), got 0
```

异常被 `catch` 吞掉，`answer` 变成空清单，三条依赖便全判缺失。同一个坑还让「包含的组件」读不到行数。

**改法**：统一传 `{}`。

```js
const answer = await pm.listBundles({});
```

**怎么查出来的**：在 `checkPlugin` 里临时打日志，看得到 `hasRemote true`、`listBundles function`，但 `await` 之后那行不执行，说明是抛错而不是没服务。定位后立刻删掉了日志。

**教训**：`try/catch` 兜底函数返回 `{}` 或 `false` 时，失败与「真的没有」长得一样。排查时先打印错误本身，别只看兜底值。

## 二、依赖缺失提示要跟着那一行走

原实现是卡片底部一个「查看安装说明」按钮，地址写死成 feishu-im 的仓库。用户加了两个依赖后，那一条链接对另外两个插件就是错的。

**改法**：依赖清单存成 `{ pkg, repo }`，缺失的那一行各自渲染自己的链接；已安装的行不显示（没有可安装的东西）。

```js
const DEPENDENCIES = [
  { pkg: FEISHU_IM_PACKAGE, repo: FEISHU_IM_REPO },
  { pkg: 'dsh-cost-meter', repo: 'https://github.com/Han-1413141/dsh-cost-meter#readme' },
  { pkg: 'dsh-free-search', repo: 'https://github.com/DDDMUC/dsh-free-search#readme' },
];
```

**守则**：多依赖的提示，链接归属于依赖本身，不要提一个全局的。测试断言三行 href 各自对应，防止以后又退化成共享链接。

## 三、配置卡的分区层级要显式写出来

原来通用页把分区标题和字段标签混用同一个 `.dti-field-label`，看上去是平的。

**改法**：每个分区包一层 `.dti-block`，标题统一用 `.dti-section-head`（主色、13px、600），相邻 block 之间加 0.5px 分隔线；分区内的子字段才用常规字重。

```css
.dti-block { display: flex; flex-direction: column; gap: 8px; }
.dti-block + .dti-block { padding-top: 14px; border-top: 0.5px solid var(--dsw-alias-border-l2); }
.dti-section-head { margin: 0; color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; line-height: 20px; }
```

**判据**：一眼能数出有几个分区、每个分区管什么，才算层级成立。

## 四、插件设置入口走宿主的公开服务

主页标题旁「插件设置」按钮不要自己拼路由。宿主的公开口子是 `pluginNavigation.openBundle(包名)`，它内部做三件事：选中 `plugins` 面板、切到 installed 页签、把视图设成 `{ kind: 'package', name }`。

```js
const nav = ctx.get('pluginNavigation');
nav.openBundle('@alpar/dsh-dti-intel');
```

要点：

- **按精确包名**，Loader 的条目 id（`include:...`）匹配不上。
- **按下时再探测**，不要在 `apply` 里探一次记成 `undefined`。
- **没有服务时回退** `layout.selectPanel('plugins')`，且用 try/catch 包住（key 没注册会抛）。
- 打开后轮询 `.dti-config-card` 并 `scrollIntoView`，等 bundle 详情页渲染完再滚。

## 五、飞书依赖只认 dsh-plugin-feishu-im

投递脚本 `dsh_feishu_send.mjs` 用 `resolveProfilePackage('dsh-plugin-feishu-im')` 精确解析，再 import 它的 `lib/feishu.js` 与 `lib/markdown.js`。`@xmanrui/dsh-im` 是另一个多 IM 插件，目录里只有 `lib/index.js`、`lib/client.js`，结构对不上，装了也发不出 DTi 的卡片。环境检测保持 `dsh-plugin-feishu-im`。

## 六、本轮验证口径

- `npm test`：719 项全过（新增一条逐插件安装说明的守卫）。
- 实机截图：dti-web 实例，确认三行依赖各带自己的链接、通用页四个分区有分隔线、主页按钮跳转并滚到配置卡。
- 浏览器控制台无报错。