# DSH 宿主兼容性记录

本文记录实际检查过的环境，避免把源码兼容检查误当成所有 DSH 版本的端到端认证。

| DSH | profile | Node | 检查结果 | 覆盖范围 |
|---|---|---|---|---|
| 0.3.0-rc.4 | dti-web | 22.22.0 | 本机 smoke 通过 | 鉴权进入 DSH、DTi 看板渲染、`/health` 返回 200，storageDomain、sessionController、agentPresets、workspaceRegistry 可用 |

以上环境中的真实页面检查没有创建任务、运行 Agent 或发送飞书消息。`maxSteps` / `maxToolCalls` 的强制取消由 session/event 模拟测试覆盖，尚未通过真实模型任务验证。

`npm run check:compat` 是仓库内宿主契约检查，不代表未列版本已被实测。新版本加入矩阵前至少要检查 preset 注册、插件页面鉴权与渲染、domain 读写、手动取消树和一次受控任务运行。真实任务和通知要使用独立测试 profile，并显式记录副作用。
