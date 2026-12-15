export interface ReportSource {
    /** Absolute directory holding the older `*.md` reports. */
    readonly dir: string;
    /** Short label appended to a renamed copy, e.g. `legacy-pipeline`. */
    readonly label: string;
}
export interface ConsolidateResult {
    copied: number;
    renamed: number;
    identical: number;
    skipped: number;
}
/**
 * Copy reports from `sources` into `target`.
 * @param target - the default workspace root; its `reports/` is the destination.
 * @param sources - older directories to drain, each with a rename label.
 * @returns counts of what happened, for the startup log.
 */
export declare function consolidateReports(target: string, sources: readonly ReportSource[]): ConsolidateResult;
/**
 * Where older builds left reports, keyed by a label used when renaming.
 * Paths that do not exist are skipped by {@link consolidateReports}.
 */
export declare function legacyReportSources(home: string): ReportSource[];
