export interface HeatmapOptions {
    today?: unknown;
    year?: unknown;
    months?: unknown;
    days?: unknown;
    taskId?: unknown;
}
export interface HeatmapCell {
    date: string;
    weekday: number;
    future: boolean;
    total: number;
    success: number;
    failed: number;
}
export interface HeatmapTotals {
    total: number;
    success: number;
    failed: number;
}
export interface HealthTask {
    id?: unknown;
    title?: unknown;
    status?: unknown;
    /** Cadence class of the task's trigger: daily / weekly / monthly. */
    kind?: unknown;
    /** Firing weekdays of a weekly (or weekday-restricted daily) trigger. */
    weekdays?: unknown;
    nextRunAt?: unknown;
    notifications?: unknown;
}
export interface RunHealthIssueError {
    /** The concrete failure text recorded for the run (already compacted). */
    message: string;
    code: string;
    tool?: string;
    call?: string;
}
export interface RunHealthIssue {
    taskId: string;
    title: string;
    status: string;
    startedAt: string;
    errorCount: number;
    /** The run's real failures, capped, so the rail can show detail not a count. */
    errors: RunHealthIssueError[];
    /** The failed run's own session, so the rail can offer to open it. */
    sessionId?: string;
    /**
     * A later succeeded run of the same task within 24h, so a failure that was
     * already re-run stops reading like an open problem.
     */
    recoveredByRunId?: string;
    /**
     * The run's own session continued the failed turn and completed (host
     * auto-resume, retry, or a re-delivered run prompt). Serve-time evidence.
     */
    resumed?: boolean;
}
export interface RunHealthNextRun {
    id: string;
    title: string;
    nextRunAt: string;
}
/** Scheduler state as the page can prove it. Only `active` reads healthy. */
export interface RunHealthScheduler {
    state: 'active' | 'standby' | 'stopped' | 'unavailable';
    /** ISO time of the newest recorded fire, when one exists. */
    lastFiredAt?: string;
    /** Hours since that fire. */
    hoursSince?: number;
    /** Shortest normal cycle among active tasks, in hours. */
    minCycleHours?: number;
}
export interface RunHealth {
    counts: Record<string, number>;
    recentIssues: RunHealthIssue[];
    nextRuns: RunHealthNextRun[];
    total: number;
    active: number;
    /** Days the counts cover; 0 means the whole history. */
    windowDays: number;
    /** Failure-state runs in the window that belong to a current task. */
    issueCount: number;
    /** Scheduler liveness, derived from a live status or the persisted watermark. */
    scheduler: RunHealthScheduler;
}
/**
 * Scheduler health from the evidence the page owns. A live status wins when the
 * host wires one; otherwise the persisted `lastFiredAt` watermark answers it:
 * the scheduler is healthy while the newest fire is within the shortest active
 * cycle plus a two-hour slack. A stopped scheduler therefore shows 异常 instead
 * of an all-green panel.
 */
export declare function schedulerHealth(tasks: unknown, persisted: {
    lastFiredAt?: Record<string, unknown>;
} | undefined, live: unknown, now?: Date): RunHealthScheduler;
export interface Notice {
    level: 'error' | 'warn' | 'info';
    kind: string;
    taskId: string;
    title: string;
    /** Chinese fallback; the page renders its own text from `kind` + the numbers. */
    detail: string;
    /** Failure count for `kind: 'failed'`, in the reader's language on the page. */
    errorCount?: number;
    /** When the last run of a `kind: 'succeeded'` notice finished, so the page can
        say "10 hours ago" instead of a bare "succeeded". */
    completedAt?: string;
    /** The last run moment behind a failed / succeeded / stale notice, so the row
        can show both an exact timestamp and its relative distance. */
    runAt?: string;
    /** Hours since the last run for `kind: 'stale'`. */
    hours?: number;
}
/**
 * Runs per calendar day for the trailing window. Every cell is counted from a
 * real run record; days with no record are zero, never interpolated.
 */
export declare function buildHeatmap(runs: unknown, options?: HeatmapOptions): HeatmapCell[];
/** Totals over a heatmap window: every number derives from the cells. */
export declare function summarizeHeatmap(cells: unknown): HeatmapTotals;
/**
 * Run health aggregate (CapGen healthOf parity): counts per canonical state,
 * the newest failures, and the next scheduled runs. Issues are ordered newest
 * first and carry `recoveredByRunId` when a later run of the same task
 * succeeded within a day, so a fixed incident stops reading like an open one.
 * Every number derives from real records; a state with no rows is absent.
 */
export declare function buildRunHealth(runs: unknown, tasks: unknown, options?: Record<string, unknown>): RunHealth;
/**
 * Alerts derived from real run records and task state. Nothing here is
 * invented: an alert only exists when a record proves it. Ordered by severity
 * so the page can show the worst three without re-sorting.
 */
export declare function buildNotices(runs: unknown, tasks: unknown, options?: Record<string, unknown>): Notice[];
