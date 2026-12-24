# 文档索引

## 现行规范

| 文档 | 内容 |
| :-- | :-- |
| [layout.md](layout.md) | 目录地图、模块归属、依赖方向与新增目录门槛（现行规范） |
| [report-format-and-error-pipeline.md](report-format-and-error-pipeline.md) | 报告格式契约与运行错误管线（现行规范） |
| [release-qa.md](release-qa.md) | GitHub Release 前 QA 闸门：三种动作边界、六段报告与回执记录 |
| [deprecations.md](deprecations.md) | 兼容代码的弃用时间表：每条移除项的可测量前置条件与安全删除时机 |

## 操作指南与经验备忘

| 文档 | 内容 |
| :-- | :-- |
| [RELEASE_EXPERIENCE.md](RELEASE_EXPERIENCE.md) | 发布经验备忘：本仓发布时踩过的坑与 AI 助手代跑注意项 |

## 复盘、实测与方案记录（非现行规范）

以下文档记录特定时点的实测数据、复盘或阶段方案，不作为当前行为的规范来源；现行行为以代码与上面「现行规范」为准。

| 文档 | 内容 |
| :-- | :-- |
| [refactor-plan.md](refactor-plan.md) | DTi 插件分阶段重构方案、阶段验收口径与基线实测记录 |
| [dsh-compatibility.md](dsh-compatibility.md) | 实际 DSH/profile 检查记录与版本认证边界 |
| [engineering-lessons-2026-12-09.md](engineering-lessons-2026-12-09.md) | 界面验证、宿主组件、多语言、游标分页、缓存与重启恢复 |
| [engineering-lessons-2026-12-14.md](engineering-lessons-2026-12-14.md) | 配置卡环境检测与插件设置入口 |
| [engineering-lessons-2026-12-15.md](engineering-lessons-2026-12-15.md) | 空闲看门狗把阻塞等待误判为挂死、运行角色记录截断与回归测试的证伪力 |
| [engineering-lessons-2026-12-19.md](engineering-lessons-2026-12-19.md) | dti-web 的 `/dti-page` 鉴权：`?token=` 换 `dsh-auth-*` Cookie、按端口绑定与 QA 的 401 预期 |
| [engineering-lessons-2026-12-22.md](engineering-lessons-2026-12-22.md) | 数据源控制台：草稿式编辑失效、进度回调未接线、412 误重试、按字数误判 WAF 页、可选浏览器渲染与降级不阻断 |

## 仓库入口

| 文档 | 内容 |
| :-- | :-- |
| [../RELEASING.md](../RELEASING.md) | 发布流程：合并、打 tag、发 GitHub Release 与三件事的边界 |
| [../SECURITY.md](../SECURITY.md) | 隐私与凭据安全：什么不能进入仓库与发布物 |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | 分层、命令、硬性约束与已知的坑 |
| [../AGENTS.md](../AGENTS.md) | 新会话必读约定与目录速查 |
| [../CHANGELOG.md](../CHANGELOG.md) | 版本变更记录 |

新增一次性草稿、方案或复盘不直接入库；确需留档的按日期或主题归档并在本索引单独分组。

界面截图在 [images/](images/)，供 README 引用。
