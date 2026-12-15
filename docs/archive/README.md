# docs/archive — 历史文档

这里放已被当前架构取代的历史方案与记录。它们不再维护，只作来龙去脉的参考。
当前有效的设计与约定见：

- `docs/README.md` — 现行文档索引
- `docs/layout.md` — 目录与代码归属规范（现行）
- `docs/report-format-and-error-pipeline.md` — 报告格式契约与运行错误管线（现行规范）
- `docs/engineering-lessons-2026-12-09.md` — 工程复盘与设计约定（截图验证、宿主组件、游标分页、缓存、重启恢复）
- `docs/engineering-lessons-2026-12-14.md` — 配置卡环境检测与插件设置入口的工程经验
- `CONTRIBUTING.md` — 分层、命令、硬性约束、已知的坑

| 文件 | 是什么 | 为什么归档 |
| :-- | :-- | :-- |
| `refactor-plan-1.0.md` | 初版重构方案（2026-12-04） | 已被 2.0 / 3.1 与后续分域重构取代 |
| `dsh-team-dev-plan.md` | 旧团队开发计划（2026-12-04） | 对应已完成的初版重构，仅作历史输入参考 |
| `refactor-plan-2.0-architecture.md` | 架构重构方案 2.0 | 文内已注明被 3.1 取代 |
| `refactor-plan-3.0-typescript-lazy.md` | 重构方案 3.0 | 被 3.1 取代 |
| `refactor-plan-3.1-typescript-lazy-feishu.md` | 重构方案 3.1（终版方案） | 方案已全部实施，现状以代码与本仓现行文档为准 |
| `refactor-3.1-implementation-report.md` | 3.1 实施报告（0.26.0） | 一次性记录，工作已完成 |
| `consolidation-2026-12-11.md` | 飞书投递单一组件化与共用提炼记录 | 一次性事故复盘，结论已落到代码与测试 |
| `workspace-file-audit-2026-12-10.md` | 工作区文件读写盘点与 CapGen 横向对比 | 盘点当时的数据落点，现行判据见 AGENTS.md |
| `retrospective-2026-12-04.md` | 旧重构项目复盘（12-04） | 针对已完成的旧重构；最新复盘见 `engineering-lessons-2026-12-09.md` |
| `review-2026-12-04-functional.md` | 功能复查记录（12-04） | 提出的问题均已处理 |
| `ui-review-2026-12-04.md`（含同名截图目录） | 界面视觉层复查（12-04） | 界面此后多轮重构（触发器卡、弹框、宿主组件），截图与结论已过时 |
| `dti-probe.md` | E0 阶段 API 探针记录 | 探针结论已落成实现（session-runner 的血缘与全局订阅） |
