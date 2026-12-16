/** Status written when a run could not prove it finished (turn boundary lost). */
export declare const STALE_RUN_STATUS = "unknown_after_restart";
/**
 * The domain's `runs` table.
 *
 * Run records live only in the storage domain; there is no JSONL file to scan.
 * The table is the same source the page reads, so a reconcile settles exactly
 * the rows the user can see.
 */
export interface ReconcileRunTable {
    entries(): IterableIterator<[string, unknown]>;
    put(key: string, value: unknown): Promise<void>;
}
export interface StaleRunReconcileOptions {
    runTable: ReconcileRunTable;
    now?: () => number;
    /**
     * Prove a run's outcome from something durable. Returning undefined means the
     * outcome cannot be proven, which is not the same as "it failed".
     */
    outcomeFor?: (row: Record<string, unknown>) => Promise<{
        status: string;
    } | undefined>;
}
export interface StaleRunReconcileResult {
    /** Rows closed because they were left behind by an earlier process. */
    reconciled: number;
    /** Rows whose artifacts were re-synced. */
    synced: number;
    /** Rows closed as unknown because nothing proved how they ended. */
    unknown: number;
}
/**
 * Close out runs from an earlier process and re-sync their artifacts.
 *
 * Best-effort by design: a reconcile failure must never stop the plugin from
 * loading, because the plugin is what the user needs to see anything at all.
 */
export declare function reconcileStaleRuns(options: StaleRunReconcileOptions): Promise<StaleRunReconcileResult>;
