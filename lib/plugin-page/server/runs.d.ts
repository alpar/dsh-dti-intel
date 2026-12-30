/**
 * Runs tab data: run state normalization, history/wave/scheduler reads and the
 * dashboard summary. Heatmap/health/notice aggregates live in insights.ts.
 *
 * Everything derives from records on disk; missing or torn files read as an
 * empty result so the status endpoint is always answerable.
 */
import { type RunStatus } from '../../automation/runs/run-status.js';
import { type CanonRun } from './run-model.js';
export type { CanonRun, RunLike } from './run-model.js';
/** Human labels for the canonical run states (CapGen seven-state parity). */
export declare const RUN_STATE_LABELS: Readonly<Record<string, string>>;
export interface RunState {
    status: RunStatus;
    label: string;
}
export interface RunError {
    /** ISO time the failure was observed. */
    at: string;
    /** turn / tool / timeout / storage / session / delivery. */
    phase: string;
    severity: string;
    message: string;
    code: string;
    tool?: string;
    callId?: string;
    /** What the failing call targeted (url / query / path). */
    call?: string;
}
/** One session's measured cost inside a run. `activeMs` is turn time, not wall clock. */
export interface RoleMetricRow {
    role: string;
    sessionId: string;
    /** Every session id that contributed to this role row when a role ran more than once. */
    sessionIds?: string[];
    startedAt: string;
    finishedAt: string;
    wallMs: number;
    activeMs: number;
    events: number;
    steps: number;
    toolCalls: number;
    turns: number;
    /** Per-turn spans inside the wall-clock window; older records lack it. */
    segments?: RoleMetricSegment[];
    /** Attached at read time from dsh-cost-meter, not stored in the run record. */
    cost?: RoleCostRow;
}
/** One turn span on the role timeline. */
export interface RoleMetricSegment {
    startedAt: string;
    finishedAt: string;
}
/** Cost attached at read time from dsh-cost-meter; absent when that plugin is off. */
export interface RoleCostRow {
    cost: number;
    costCny?: number;
    calls: number;
    input: number;
    output: number;
    cacheRead: number;
    /** Amount already converted into dsh-cost-meter's configured display currency. */
    displayCost?: number;
    /** Display currency metadata copied from dsh-cost-meter's own config. */
    currency?: string;
    symbol?: string;
    decimals?: number;
}
export interface RunRow {
    runId: string;
    taskId: string;
    title: string;
    status: string;
    startedAt: string;
    finishedAt: string;
    durationMs: number;
    steps: number;
    toolCalls: number;
    errorCount: number;
    trigger: string;
    sessionId: string;
    /** The dead pointer a repair moved out of sessionId; still a cost tree root. */
    sessionIdOriginal?: string;
    /**
     * Serve-time fact, never stored: the host auto-resumed this session after a
     * restart (its durable log holds a `session-auto-resume` continuation and a
     * later turn). A stored `canceled` still describes the interrupted turn.
     */
    resumed?: boolean;
    message: string;
    errors: RunError[];
    waves: unknown[];
    roles: unknown[];
    roleMetrics: RoleMetricRow[];
    /**
     * Whole-tree cost for this run: the lead session plus every subagent
     * descendant, joined from dsh-cost-meter at read time. Older runs have no
     * roleMetrics, so summing role rows alone dropped their cost entirely.
     */
    cost?: RoleCostRow;
    runtime: unknown;
    delivery?: unknown;
}
export interface RunFilterOptions {
    state?: unknown;
    days?: unknown;
    taskId?: unknown;
    now?: unknown;
}
export interface RunCounts {
    all: number;
    active: number;
    succeeded: number;
    failed: number;
}
export interface WaveRow {
    [key: string]: unknown;
    runId: string;
    wave: number;
    status: string;
    roles: unknown[];
}
export interface SchedulerState {
    lastFiredAt: Record<string, unknown>;
    leases: Record<string, unknown>;
}
export interface SummaryReport {
    date?: string;
    items?: number;
}
export interface SummaryTask {
    enabled?: boolean;
}
export interface RunSummary {
    reportCount: number;
    latestReport: string;
    latestReportItems: number;
    taskCount: number;
    enabledTasks: number;
    runCount: number;
    todayRuns: number;
    successCount: number;
    failureCount: number;
    totalErrors: number;
}
/** Map a stored run to its canonical state plus a stable UI label. */
export declare function runStateOf(run: unknown): RunState;
/**
 * The state chips on the Runs page are buckets, not literal statuses. Every
 * counter and every aggregate that shows a "failed" number reads these, so the
 * heatmap header and the list chips cannot drift apart: a canceled run is a
 * failure to the reader, and the calendar used to count only `failed`, showing
 * 8 where the list showed 27.
 */
export declare const RUN_STATE_BUCKETS: Readonly<Record<string, readonly RunStatus[]>>;
/** True when a canonical state belongs to the reader's `failed` bucket. */
export declare function isFailedState(status: unknown): boolean;
/** Filter runs by canonical state and trigger window (days back from `now`). */
export declare function filterRuns(runs: unknown, options?: RunFilterOptions): CanonRun[];
/**
 * Per-state counts over a task/day window, for the Runs page filter chips.
 * State is the normalized canonical state, so aliases never split a bucket.
 */
export declare function runCounts(runs: unknown, options?: RunFilterOptions): RunCounts;
/** Detail projection for one run: every stored field, normalized once. */
export declare function runDetail(runs: unknown, key: unknown): CanonRun | undefined;
/**
 * Run history is append-only JSONL under the pipeline root: one line per
 * finished run. Malformed lines are skipped rather than failing the page.
 */
/**
 * Parsed run history, cached against the file's mtime and size.
 *
 * One board request reads this log more than once (window, task rows, health),
 * and each read used to split and parse the whole file. The log is append-only,
 * so mtime+size is an exact change signal.
 */
/**
 * Read every run record from the storage-domain `runs` table.
 *
 * Run records are persistent data and live only in the domain. This used to
 * accept a directory and parse `runs.jsonl` as well, which meant two sources of
 * truth: a scheduled run wrote the table while a manually triggered one wrote
 * the file, so the page showed only half the history. One source now.
 * @param runTable - the domain's `runs` table.
 * @param limit - maximum rows to return, newest first.
 * @returns normalized rows, newest first.
 */
export declare function readRunHistory(runTable: {
    entries(): IterableIterator<[string, unknown]>;
} | undefined, limit?: number): RunRow[];
/**
 * Attach per-session cost to each run's role metrics, and the whole-tree cost
 * to the run itself.
 *
 * Cost lives in another plugin and changes as its ledger flushes, so it is
 * joined on read, never frozen into the run record. The service caps a query at
 * 100 ids, so a page is queried in chunks. Missing or absent cost-meter simply
 * leaves the rows without cost; the page hides the column instead of showing 0.
 *
 * The run total is the lead session plus every subagent descendant from the
 * host session directory. Summing roleMetrics alone under-reported every run
 * whose child sessions were not recorded there — and old runs without
 * roleMetrics showed no cost at all.
 */
export declare function attachRoleCosts<T extends {
    roleMetrics: RoleMetricRow[];
    sessionId?: string;
    sessionIdOriginal?: string;
    cost?: RoleCostRow;
}>(ctx: {
    getCostMeter(): unknown;
    getSessionController?: () => unknown;
    getSessionQuery?: () => unknown;
    turnSegmentsOf?: (sessionId: string) => RoleMetricSegment[];
}, runs: T[]): Promise<T[]>;
export declare function readWaveHistory(runTable: {
    get(key: string): unknown;
    entries(): IterableIterator<[string, unknown]>;
} | undefined, runKey: unknown): WaveRow[];
/**
 * Scheduler state from the domain's `scheduler` table
 * (`{ lastFiredAt: {taskId: iso}, leases: {taskId: {runId, startedAt}} }`). The
 * page shows this snapshot; it never drives the scheduler. A missing document
 * reads as empty maps so the status endpoint is always answerable.
 */
export declare function readSchedulerState(schedulerTable: {
    get(key: string): unknown;
} | undefined): SchedulerState;
/** Dashboard counters for the overview tab; every number is derived, never guessed. */
export declare function summarize(reports: readonly SummaryReport[], runs: unknown, tasks: readonly SummaryTask[]): RunSummary;
