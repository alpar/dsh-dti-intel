# 隐私与凭据安全（Privacy & Credential Safety）

> 本文档说明「什么东西不能进入本仓库与发布物」。发布流程见 [`RELEASING.md`](RELEASING.md)，
> 两者的门禁是同一份规则的两个落点，改一处要同步另一处。

## 一条原则

**凡是会离开本机的字节，都按公开材料对待。**

本仓库是**公开**仓库，产物有两条出口：

| 出口 | 包含什么 |
| :-- | :-- |
| GitHub 仓库（含 `raw.githubusercontent.com`） | 全部源码、`docs/`、`pipeline/`、测试夹具、截图 |
| 随宿主安装的插件包（`package.json` 的 `files` 白名单） | `lib/`、`preset/`、`pipeline/`、`config/`、`plugin-page/`、`locale/`、`scripts/`、`docs/images` |

本插件**不发 npm**，所以没有 registry 这一条出口；但上面两条同样不受「这是内部文档」的保护。

「只是测试夹具」「只是本地脚本」不是理由：夹具数据会被渲染进截图，而截图会进 README 与安装包。

## 必须脱敏的东西

| 类别 | 例子 | 处置 |
| :-- | :-- | :-- |
| 凭据 | 飞书 `app_secret`、访问令牌、`Authorization` 头、cookie | **任何情况都不出现**，连片段都不行 |
| 主密钥 | `DTI_MASTER_KEY` 的值 | 只说明「已配置 / 未配置」与掩码 |
| 本机身份 | `/Users/<真实用户名>/...`、`C:\Users\<真实用户名>\...` | 路径写成 `<workspaceRoot>`、`~/.dsh/...` 或 `/tmp/...` |
| 真实账号 | 个人邮箱、飞书 open_id、群 chat_id | 示例用 `oc_xxx` 占位；真实值只进用户自己的配置，不进仓库 |
| 运行产物正文 | 真实报告的标题、正文、来源链接 | 仓库存模板与夹具，不存真实运行结果 |
| 时间 | 令牌到期时刻、租约时间戳 | 相对时间或编造值 |

### 凭据只走配置，不进仓库

飞书 `app_secret` 由 `dti_secret_set` 以只写方式写入，永不回显明文；读取只返回 `configured` 与掩码。
对应地：

- 不把密钥写进任务、模板、日志、`CHANGELOG` 或测试夹具。
- 不在 `plugin-page/client-src/*` 里出现任何密钥字段。
- 测试里需要密钥时用假值（如 `test-secret-123`），并在用完后清理环境变量。

## 为什么「打码」不算脱敏

马赛克或模糊的原文仍可从块状信息中部分还原，而且**看上去像已处理**最容易让人跳过复核。
要么用合成值重出图，要么整块用不透明色块覆盖。

## 检查手段

本仓没有独立的隐私扫描脚本，靠三类既有约束守着：

| 约束 | 覆盖 | 怎么跑 |
| :-- | :-- | :-- |
| `test/architecture.test.mjs` | `src/` 只放 `.ts`、目录白名单、行数红线 | `npm test` |
| `test/hardcoded-i18n.test.mjs` 与 `test/client-i18n.test.mjs` | 客户端除 `constants.js` 外不得有中文字面量 | `npm test` |
| `scripts/check-pack.mjs` | 打包清单必须项与禁止项（`node_modules`、`.tmp`、`*.pyc` 等） | `npm run check:pack` |

提交前自检：`git diff` 里是否出现真实密钥、真实用户名、真实账号 id；截图类改动要打开图看一遍。

## 发现泄露怎么办

1. 立刻轮换对应凭据（飞书 `app_secret` 用 `dti_secret_set` 重写）。
2. 从当前树移除该内容；已被 git 历史记录的，按仓库维护者的流程处理历史，不要只改最新提交。
3. 如果是随包分发的产物（`lib/`、截图、模板），改动后重新 `npm run build` 并确认产物同步。

## 相关文档

- [RELEASING.md](RELEASING.md) — 合并、打 tag 与发 Release 的完整流程
- [docs/release-qa.md](docs/release-qa.md) — Release 前 QA 闸门
- [CONTRIBUTING.md](CONTRIBUTING.md) 第 7 节 — 数据与存储（密钥只进配置与 0600 状态文件）
