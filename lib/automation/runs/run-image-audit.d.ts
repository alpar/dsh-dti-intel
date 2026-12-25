export declare const RUN_IMAGE_AUDIT_VERSION = 1;
export interface RunImageAuditTable {
    entries(): IterableIterator<[string, unknown]>;
    get?(key: string): unknown;
    put(key: string, value: unknown): Promise<void>;
}
export interface RunImageAuditOptions {
    /** The `runs` table (storageDomain). */
    runTable: RunImageAuditTable | undefined;
    /** The `tasks` table, used for a run row that carries no category of its own. */
    taskTable?: RunImageAuditTable;
    /** Injected for tests. */
    now?: () => number;
    /** Session-log root (defaults to the host's sessions directory). */
    sessionsRoot?: string;
}
export interface RunImageAuditResult {
    /** Rows that were rewritten because a broken image was proven. */
    flagged: number;
    /** Rows already carrying the audit verdict. */
    skipped: number;
}
/** The report a run wrote, found by the run's own time window. */
declare function reportInWindow(workspacePath: string, startedMs: number, finishedMs: number): string | undefined;
/**
 * Flag succeeded pictorial runs whose report has damaged inline images.
 *
 * Idempotent: a row already carrying the audit verdict is skipped, and a row
 * with the error already present is not duplicated.
 */
export declare function auditSucceededRunImages(options: RunImageAuditOptions): Promise<RunImageAuditResult>;
/** Exposed for tests: find the report a run wrote inside its window. */
export { reportInWindow };
