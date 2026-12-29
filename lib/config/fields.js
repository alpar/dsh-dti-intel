/**
 * Field definitions for the DTI settings schema.
 *
 * The settings page has one "connection" section: the global push gate plus the
 * Feishu target chat id. Everything else is owned by the runtime script
 * (`dsh_feishu_send.mjs`, app IM mode via ~/.dsh/feishu-im/state.json) and by
 * each task's own notification settings, so it is not stored here.
 *
 * Every editable field must be `.volatile()` or the host skips the settings row.
 */
import z from '@deepseek-ai/schemastery';
/** Connection block: the push gate and the optional destination chat id. */
export const connectionFields = {
    feishuHomeChatId: z.string().default('').volatile().description('飞书群 chat_id，以 oc_ 开头；留空用 feishu-im 插件默认群'),
};
export const preferenceFields = {
    pushEnabled: z.boolean().default(true).volatile().description('推送总开关；关闭后所有任务都不推送飞书'),
    defaultWorkspace: z.string().default('').volatile().description('默认工作区 id；任务未指定工作区时使用'),
    runTimeoutMinutes: z.number().min(5).max(120).default(60).volatile().description('单次任务最长运行时间（分钟）'),
    idleTimeoutMinutes: z.number().min(1).max(30).default(5).volatile().description('空闲超时（分钟）'),
    maxSteps: z.number().min(100).max(2000).default(300).volatile().description('单次任务主会话最大步骤数（子 Agent 步骤不计入）'),
    maxToolCalls: z.number().min(100).max(5000).default(1200).volatile().description('单次任务最大工具调用数'),
    inAppNotify: z.boolean().default(true).volatile().description('运行结束、失败或超时后写入应用内通知'),
};
/** Defaults for the connection block, kept in sync with the schema above. */
export const DEFAULTS_CONNECTION = Object.freeze({
    feishuHomeChatId: '',
});
/** Defaults for the preference block, kept in sync with the schema above. */
export const DEFAULTS_PREFERENCES = Object.freeze({
    pushEnabled: true,
    defaultWorkspace: '',
    runTimeoutMinutes: 60,
    idleTimeoutMinutes: 5,
    maxSteps: 300,
    maxToolCalls: 1200,
    inAppNotify: true,
});
