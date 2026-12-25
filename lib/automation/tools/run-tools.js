/**
 * Host-only tools replacing subagent file writes.
 *
 * `dti_artifact_write` writes a run artifact for a subagent (or the lead) and
 * returns a small reference; `dti_script_run` runs a whitelisted packaged
 * Python script in the session workspace; `dti_report_publish` lets the lead
 * write the final report under `reports/`. All paths are resolved inside the
 * calling session's workspace and validated; no shell command is accepted.
 */
import { defineTool } from '@deepseek-ai/dsh-tools';
import { invalidInput } from '../errors.js';
import { writeArtifact } from './artifact-write.js';
import { readArtifactText } from './artifact-read.js';
import { runScript } from './script-run.js';
import { renderJson } from './types.js';
function agentOf(exec) {
    const ctx = exec;
    return ctx?.agent;
}
/** Workspace root for the calling session (the host records it at creation). */
export function workspaceRootOf(exec) {
    const agent = agentOf(exec);
    const cwd = agent?.session?.header?.cwd;
    if (typeof cwd === 'string' && cwd.trim().length > 0)
        return cwd;
    throw invalidInput('artifact_path_invalid: the calling session has no workspace root', { code: 'artifact_path_invalid' });
}
/** Session origin: delegated children cannot write reports. */
function isSubagent(exec) {
    return agentOf(exec)?.session?.header?.origin === 'subagent';
}
/**
 * Read a workspace-relative markdown file to publish verbatim.
 *
 * The content channel is the model's own text output: a report with inline
 * base64 images can exceed its output limit and arrive truncated. Publishing a
 * file the lead already wrote with bash keeps the bytes exact. The path is
 * confined to the calling workspace by containedPath (no `..`, no absolute).
 */
function readPublishedSource(root, sourcePath) {
    try {
        return readArtifactText(root, sourcePath.trim());
    }
    catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw invalidInput('report_source_invalid: ' + message, { code: 'report_source_invalid', sourcePath });
    }
}
const outputSchema = (properties) => ({
    type: 'object',
    additionalProperties: false,
    properties,
});
/** Register the three host-only tools. Mounted only on the preset rows that need them. */
export function registerRunTools(ctx) {
    ctx.tools.register(defineTool({
        name: 'dti_artifact_write',
        description: '把本轮运行的结构化产物写入调用者工作区的 runs/<runId>/ 并返回引用（path/sha256/bytes）。'
            + '子角色只能写自己的运行产物：candidates_cn/en/github、source_health、verified_items、'
            + 'verification_report、analysis、decisions、work、svg、image；不允许任意路径，不允许写 reports/。'
            + '不要再用 bash 或 write 工具写这些文件。',
        parameters: {
            runId: { type: 'string', required: true, description: '本轮运行 id，必须与会话运行目录一致。' },
            kind: {
                type: 'string', required: true,
                enum: ['candidates_cn', 'candidates_en', 'candidates_github', 'source_health',
                    'verified_items', 'verification_report', 'analysis', 'decisions', 'work', 'svg', 'image'],
                description: '产物类别；固定文件名由类别决定。',
            },
            name: { type: 'string', description: 'kind=work、svg 或 image 时的文件名（不带路径）。' },
            content: { type: 'json', required: true, description: '文件内容：JSON 产物可直接给对象，Markdown/SVG 给字符串；image 给 data:image/<type>;base64,... 的 data URL。' },
        },
        output: {
            render: renderJson,
            schema: outputSchema({
                path: { type: 'string', required: true },
                sha256: { type: 'string', required: true },
                bytes: { type: 'number', required: true },
                kind: { type: 'string', required: true },
                runId: { type: 'string', required: true },
            }),
        },
        async execute(args, rawExec) {
            const root = workspaceRootOf(rawExec);
            const ref = writeArtifact({
                workspaceRoot: root,
                runId: String(args.runId),
                kind: String(args.kind),
                content: args.content,
                ...(typeof args.name === 'string' ? { name: args.name } : {}),
            });
            return ref;
        },
    }));
    ctx.tools.register(defineTool({
        name: 'dti_script_run',
        description: '在调用者工作区里运行白名单内的 DTi 规范脚本（verify_candidates、build_analysis、'
            + 'build_monitor_index、lint_report、scan_ai_flavor）。参数以 --flag 形式给出，不接受任意 shell 命令。'
            + '返回 ok/exitCode/stdout/stderr 与脚本写出的产物引用。不要再用 bash 调 python 跑这些脚本。',
        parameters: {
            script: {
                type: 'string', required: true,
                enum: ['verify_candidates', 'build_analysis', 'build_monitor_index', 'lint_report', 'scan_ai_flavor'],
                description: '白名单脚本名（不含 .py）。',
            },
            args: {
                type: 'array', items: { type: 'string' },
                description: '脚本参数，如 ["--run-dir","runs/<id>","--candidates","runs/<id>/candidates_cn.json", ...]。',
            },
            timeoutMs: { type: 'integer', description: '超时毫秒，默认 120000。' },
        },
        output: {
            render: renderJson,
            schema: outputSchema({
                ok: { type: 'boolean', required: true },
                script: { type: 'string', required: true },
                exitCode: { type: 'integer', required: true },
                stdout: { type: 'string', required: true },
                stderr: { type: 'string', required: true },
                stdoutJson: { type: 'json' },
                artifacts: { type: 'array', required: true, items: { type: 'string' } },
            }),
        },
        async execute(args, rawExec) {
            const root = workspaceRootOf(rawExec);
            const script = String(args.script);
            const baseArgs = Array.isArray(args.args) ? args.args.map(String) : [];
            const timeout = typeof args.timeoutMs === 'number' ? { timeoutMs: args.timeoutMs } : {};
            return runScript({ workspaceRoot: root, script, args: baseArgs, ...timeout });
        },
    }));
    ctx.tools.register(defineTool({
        name: 'dti_report_publish',
        description: '仅主 Agent 可用：把最终报告写入工作区 reports/<name>.md 并返回引用。'
            + '子 Agent 调用会被拒绝（报告由主会话统一落盘）。'
            + 'content 由模型逐字输出，报告内嵌图片（data: URI）若 base64 被截断会被拒绝写入；'
            + '此时改用 sourcePath 直接发布工作区里已生成、已校验的合并稿（如 runs/<runId>/_work/final_exact.md），不要手工重抄大段 base64。',
        parameters: {
            runId: { type: 'string', required: true, description: '本轮运行 id。' },
            name: { type: 'string', required: true, description: '报告文件名（不含路径，可带或不带 .md）。' },
            content: { type: 'string', description: '报告 Markdown 全文。与 sourcePath 二选一。' },
            sourcePath: { type: 'string', description: '工作区内已校验的报告 Markdown 路径（相对工作区，如 runs/<runId>/_work/final_exact.md）。给出时直接读该文件作为正文，content 被忽略；用于避免模型重抄大段 base64 时被输出上限截断。' },
        },
        output: {
            render: renderJson,
            schema: outputSchema({
                path: { type: 'string', required: true },
                sha256: { type: 'string', required: true },
                bytes: { type: 'number', required: true },
                kind: { type: 'string', required: true },
                runId: { type: 'string', required: true },
            }),
        },
        async execute(args, rawExec) {
            if (isSubagent(rawExec)) {
                throw invalidInput('dti_report_publish 只对主 Agent 开放：子 Agent 用 dti_artifact_write 写运行产物并回传引用。', { code: 'artifact_kind_invalid' });
            }
            const root = workspaceRootOf(rawExec);
            let content;
            if (typeof args.sourcePath === 'string' && args.sourcePath.trim().length > 0) {
                content = readPublishedSource(root, args.sourcePath);
            }
            else if (typeof args.content === 'string') {
                content = args.content;
            }
            else {
                throw invalidInput('report_source_missing: dti_report_publish 需要 content 或 sourcePath', { code: 'report_source_missing' });
            }
            const ref = writeArtifact({
                workspaceRoot: root,
                runId: String(args.runId),
                kind: 'report',
                name: String(args.name),
                content,
                allowReport: true,
            });
            return ref;
        },
    }));
}
