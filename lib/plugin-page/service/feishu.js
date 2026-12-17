/**
 * Feishu test-push handler.
 *
 * There is a single Feishu delivery implementation in this project: the runtime
 * script `dsh_feishu_send.mjs` (Feishu IM app mode via dsh-plugin-feishu-im and
 * ~/.dsh/feishu-im/state.json), whose card comes from the shared component
 * `lib/automation/reports/feishu-card.js`. The settings page's "send test" button
 * reuses that exact script instead of carrying a second transport. This handler
 * finds the newest report, resolves the task that owns it (for the schedule the
 * card states), and runs the script with execFile (argument array, no shell) so
 * the card and credentials stay identical to a real delivery.
 *
 * The argument list is built by `deliveryArgs` — the same function the run
 * prompt uses to write its delivery command. That is the point: a test push and
 * a scheduled run must not describe the card differently.
 */
import { execFile } from 'node:child_process';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { deliveryArgs } from '../../automation/reports/feishu-card.js';
import { reportSeries } from '../../automation/reports/report-contract.js';
import { getRuntimeConfig } from '../../config/index.js';
import { bundledTemplateDir, sendScriptPath } from '../../paths.js';
import { listMarkdownTemplates } from '../server/templates.js';
/** Infer the task id from the report file name, matching the pipeline's own rule. */
function taskIdFor(file, explicit) {
    if (typeof explicit === 'string' && explicit.trim())
        return explicit.trim();
    const lower = String(file || '').toLowerCase();
    if (/research-brief|weekly/.test(lower))
        return 'builtin_dti-weekly-research';
    if (/deepdive|monthly/.test(lower))
        return 'builtin_dti-monthly-deepdive';
    return 'builtin_dti-daily-news';
}
/**
 * The scheduling facts a card states, taken from the task row.
 *
 * Only fields the card uses are carried: the row's `trigger` text is already a
 * human sentence and cannot be re-formatted into the compact card label.
 * @param row - the task row, when the report's task was found.
 * @returns a schedule for `deliveryArgs`, or undefined when the task is unknown.
 */
function scheduleOf(row) {
    if (row === undefined)
        return undefined;
    return {
        cadence: row.kind,
        time: row.time,
        weekdays: row.weekdays,
        dayOfMonth: row.dayOfMonth,
        timeZone: row.timeZone,
    };
}
/**
 * Legacy filename markers for builtin task families that predate template
 * output paths, or whose template has since been retired (for example
 * `builtin_ai-news-push`). New template-backed tasks use the derived family
 * first; these markers remain the fallback for old task ids.
 *
 * A report file carries its domain in its name (`…-policy-news.md`,
 * `2026-12-10-digital-twin-intel.md`), and the task table carries nothing that
 * links a task to the file its run wrote.
 */
const REPORT_MARKERS = {
    'builtin_dti-daily-news': ['digital-twin'],
    'builtin_ai-news-push': ['ai-news'],
    'builtin_dti-weekly-research': ['research-brief'],
    'builtin_dti-monthly-deepdive': ['deepdive'],
    'builtin_dti-policy-daily': ['policy'],
    'builtin_dti-policy-weekly': ['policy'],
    'builtin_dti-policy-monthly': ['policy'],
    'builtin_dti-tech-daily': ['tech'],
    'builtin_dti-tech-weekly': ['tech'],
    'builtin_dti-tech-monthly': ['tech'],
    'builtin_dti-health-daily': ['health'],
    'builtin_dti-health-weekly': ['health'],
    'builtin_dti-health-monthly': ['health'],
};
/** Derive the stable report series from a template's authored output path. */
export function familyOfTemplateOutput(output) {
    const raw = String(output ?? '').trim();
    if (raw.length === 0)
        return undefined;
    const sample = raw.replace(/\{\{[^{}]+\}\}/g, '2000-01-01');
    return reportSeries(sample);
}
let familiesByTask;
/**
 * Stable task id -> report family mapping, read from the shipped templates'
 * `output` paths. A template-backed task therefore keeps working without its
 * hand-maintained entry in REPORT_MARKERS.
 */
export function templateFamilyForTask(taskId) {
    if (familiesByTask === undefined) {
        familiesByTask = new Map();
        for (const row of listMarkdownTemplates(bundledTemplateDir())) {
            const family = familyOfTemplateOutput(row.output);
            if (family !== undefined)
                familiesByTask.set('builtin_' + row.id, family);
        }
    }
    return familiesByTask.get(taskId);
}
/**
 * Pick the report a task's test push should send: the newest one of its family.
 *
 * The button lives on one task's config page, so sending another task's report
 * — while the subtitle states this task's schedule — produced a card nobody
 * could reconcile: "数字孪生日报" was clicked and a policy report arrived.
 * @param rows - report index rows, newest first.
 * @param taskId - the task the push was requested for.
 * @returns the row to send, and whether it came from the task's family.
 */
export function reportForTask(rows, taskId) {
    const newest = rows[0];
    const family = templateFamilyForTask(taskId);
    if (family !== undefined) {
        const derived = rows.find(row => reportSeries(row.file) === family);
        if (derived !== undefined)
            return { row: derived, matched: true };
    }
    const markers = REPORT_MARKERS[taskId];
    if (markers === undefined || newest === undefined)
        return { row: newest, matched: false };
    const found = rows.find(row => {
        const file = String(row.file || '').toLowerCase();
        return markers.some(marker => file.includes(marker));
    });
    return found === undefined ? { row: newest, matched: false } : { row: found, matched: true };
}
/** Run the script and resolve its parsed JSON verdict. */
function runSendScript(scriptPath, args, cwd) {
    return new Promise(resolve => {
        execFile(process.execPath, [scriptPath, ...args], { cwd, timeout: 60_000, maxBuffer: 1 << 20 }, (error, stdout, stderr) => {
            const parse = (text) => {
                for (const line of String(text || '').trim().split('\n').reverse()) {
                    const trimmed = line.trim();
                    if (!trimmed.startsWith('{'))
                        continue;
                    try {
                        return JSON.parse(trimmed);
                    }
                    catch { /* keep scanning */ }
                }
                return undefined;
            };
            const fromOut = parse(stdout);
            const fromErr = parse(stderr);
            if (fromOut) {
                resolve({ ok: true, ...fromOut });
                return;
            }
            if (fromErr) {
                resolve({ ok: false, ...fromErr });
                return;
            }
            resolve({ ok: false, code: 'SEND_FAILED', message: error ? String(error.message || error) : (String(stderr || '').trim() || '脚本未返回结果') });
        });
    });
}
/**
 * Locate the Feishu send script.
 *
 * It ships inside the delivery skill, so ONLY that copy is run. Neither a
 * workspace copy nor the retired pipeline root is consulted: both are exactly
 * the stale sources that sent a card the rest of the plugin no longer
 * described. If the shipped script is missing, failing loudly is better than
 * quietly using an older one.
 * @param workspaceRoot - the workspace that produced the report; kept for call
 *   compatibility, never used to find a script.
 * @returns an absolute path to the shipped script.
 */
export function findSendScript(workspaceRoot) {
    // The parameter is intentionally unused: a workspace must not supply the
    // delivery implementation. Named so the signature still documents the caller.
    void workspaceRoot;
    const candidates = [pluginScript()].filter(Boolean);
    for (const candidate of candidates) {
        try {
            if (statSync(candidate).isFile())
                return candidate;
        }
        catch { /* try the next one */ }
    }
    return candidates[0] ?? '';
}
/** The plugin's own copy, resolved from this module's location in `lib/`. */
function pluginScript() {
    // lib/plugin-page/service/feishu.js -> <package>/preset/…/dti-feishu-delivery/scripts/<script>
    return sendScriptPath();
}
export function createFeishuHandlers(ctx) {
    return {
        async 'feishu.test'(request) {
            const body = await request.body();
            // Reports live in each task's own workspace, so a single directory cannot
            // describe where they are. Read the index (the same source the board uses)
            // and open the newest one from the workspace that actually produced it.
            // Looking only at the page's own root answered "no report" while the run
            // that just finished had written one.
            const indexed = await ctx.reportIndex();
            const requested = typeof body.taskId === 'string' && body.taskId.trim() ? body.taskId.trim() : '';
            // Resolve the task first: the report to send depends on which task asked.
            const taskId = requested || taskIdFor(String(indexed[0]?.file || ''));
            const picked = reportForTask(indexed, taskId);
            const newest = picked.row;
            if (newest === undefined) {
                request.json(400, { ok: false, code: 'no_report', error: 'no_report' });
                return;
            }
            const reportRoot = newest.workspacePath ? join(String(newest.workspacePath), 'reports') : ctx.reportRoot;
            const workspaceRoot = newest.workspacePath ? String(newest.workspacePath) : ctx.workspaceRoot;
            // The card's subtitle names the schedule, so the task that owns this
            // report has to be found. A missing row degrades to a schedule-less
            // subtitle rather than to a guessed one.
            const tasks = await ctx.listPageTasks().catch(() => []);
            const task = tasks.find(row => row.id === taskId);
            const chat = String(getRuntimeConfig().feishuHomeChatId || '').trim();
            const scriptPath = findSendScript(workspaceRoot);
            const args = deliveryArgs({
                scriptPath,
                reportPath: join(reportRoot, String(newest.file || '')),
                schedule: scheduleOf(task),
                chat,
                dryRun: body.dryRun === true,
            });
            const result = await runSendScript(scriptPath, args, workspaceRoot);
            // Which file went out, and whether it was this task's own: a caller that
            // reads "newest" knows the report did not belong to the task it clicked.
            const withReport = { ...result, report_file: String(newest.file || ''), report_match: picked.matched ? 'task' : 'newest' };
            if (result.ok) {
                request.json(200, withReport);
                return;
            }
            // The code travels; the sentence belongs to the client's copy table. The
            // send script's own message is machine text and stays in `details`.
            request.json(400, {
                ...withReport,
                error: String(result.code || 'send_failed').toLowerCase(),
                ...(result.message ? { details: String(result.message) } : {}),
            });
        },
    };
}
