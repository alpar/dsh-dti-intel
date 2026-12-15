/**
 * The report index reader the host injects once the page storage is open.
 *
 * Returns `undefined` when no reader is wired (a headless caller or a test
 * fixture), so the caller can fall back to scanning the workspace.
 */
type IndexedReportRow = {
    file?: unknown;
    date?: unknown;
    workspacePath?: unknown;
};
/** Wire the persisted report index; called once from the page assembly. */
export declare function bindReportIndex(reader: (() => Promise<readonly IndexedReportRow[]>) | undefined): void;
/**
 * Reports a workspace already holds, in the shape the issue counter reads.
 *
 * Read from the reports directory rather than from the storage-domain index: a
 * run must be able to count before any page has opened, and the index is itself
 * built by scanning these files. Any read failure yields an empty list, which
 * the counter treats as "first issue" instead of failing the run.
 */
export declare function publishedReports(workspaceRoot: unknown): Promise<Array<{
    file: string;
    date: string;
}>>;
export {};
