import type { PageContext, PageHandlers } from './context.js';
/** Derive the stable report series from a template's authored output path. */
export declare function familyOfTemplateOutput(output: unknown): string | undefined;
/**
 * Stable task id -> report family mapping, read from the shipped templates'
 * `output` paths. A template-backed task therefore keeps working without its
 * hand-maintained entry in REPORT_MARKERS.
 */
export declare function templateFamilyForTask(taskId: string): string | undefined;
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
export declare function reportForTask<T extends {
    file?: string;
}>(rows: readonly T[], taskId: string): {
    row: T | undefined;
    matched: boolean;
};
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
export declare function findSendScript(workspaceRoot: string): string;
export declare function createFeishuHandlers(ctx: PageContext): PageHandlers;
