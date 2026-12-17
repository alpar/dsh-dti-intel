export declare const MODE_DUAL_WRITE = "dual-write";
export declare const MODE_OWN = "own";
export type SchedulerMode = typeof MODE_DUAL_WRITE | typeof MODE_OWN;
export interface SchedulerCounters {
    ticks: number;
    skipped: number;
    mismatches: number;
    fired: number;
    due: number;
    errors: number;
    /** Dispatch attempts that exhausted the retry budget. */
    dispatchFailed: number;
}
/** A prepare failure retained across ticks for the same occurrence. */
export interface DispatchFailure {
    occurrenceKey: string;
    attempts: number;
    lastError: string;
}
export interface DispatchFailedInfo extends DispatchFailure {
    scheduledFor: string;
    runId: string;
}
export interface SchedulerLease {
    [key: string]: unknown;
    runId?: unknown;
    startedAt?: unknown;
}
/** Mutable scheduler state, reused across ticks and optionally persisted. */
/** What a skipped occurrence reports back to the caller. */
export interface SkippedOccurrence {
    reason: 'skipped_overlap' | 'already_handled';
    occurrenceKey: string;
    scheduledFor: string;
    runId?: string;
}
export interface SchedulerState {
    lastFiredAt: Record<string, unknown>;
    leases: Record<string, SchedulerLease>;
    /** Last occurrence key handled per task; survives a restart. */
    lastHandled: Record<string, string>;
    /** Prepare failures that have not yet reached the retry limit. */
    dispatchFailures: Record<string, DispatchFailure>;
    ticking: boolean;
    counters: SchedulerCounters;
}
/** Dynamic state input; missing sections are repaired in place. */
export interface SchedulerStateInput {
    [key: string]: unknown;
    lastFiredAt?: Record<string, unknown>;
    leases?: Record<string, SchedulerLease>;
    lastHandled?: Record<string, string>;
    dispatchFailures?: Record<string, DispatchFailure>;
    ticking?: boolean;
    counters?: SchedulerCounters;
}
export interface SchedulerCarrier {
    [key: string]: unknown;
    id?: unknown;
    scheduledAt?: unknown;
}
/** One tick's summary; the skipped early-return carries only the first fields. */
export interface TickSummary {
    tickId: string | null;
    mode?: SchedulerMode;
    skipped: boolean;
    reason?: string;
    scanned?: number;
    compared?: number;
    matched?: number;
    mismatched?: number;
    due?: number;
    fired?: number;
    dispatchFailed?: number;
    skippedRunning?: number;
    uncomparable?: number;
    errors?: number;
    startedAt?: string;
    finishedAt?: string;
    durationMs?: number;
}
/** Cross-process ownership seam; the scheduler only needs the lease verbs. */
export interface SchedulerOwnership {
    readonly ownerId: string;
    acquire(): Promise<boolean>;
    renew(): Promise<boolean>;
    release?(): Promise<void>;
}
export interface SchedulerStatus {
    mode: SchedulerMode;
    ticking: boolean;
    intervalMs: number;
    leaseMs: number;
    runningTaskIds: string[];
    counters: SchedulerCounters;
    lastTick: TickSummary | null;
    /** Owner id when a cross-process lease is in use, otherwise null. */
    ownerId: string | null;
    /** Whether this process currently holds the lease. */
    ownerActive: boolean;
}
export interface StartOptions {
    intervalMs?: unknown;
}
export interface RunTaskContext {
    tickId: string;
    runId: string;
    now: Date;
}
/** Everything the scheduler consumes from its caller; all services are injected. */
export interface SchedulerOptions {
    listTasks: () => unknown;
    listCarriers: () => unknown;
    nextFireAt: (trigger: unknown, from: Date) => unknown;
    isDue: (trigger: unknown, lastFiredAt: Date | null, now: Date) => unknown;
    log?: (level: string, message: string, detail?: unknown) => void;
    now?: () => Date;
    runTask?: (task: unknown, context: RunTaskContext) => unknown;
    isTaskBlocked?: (task: unknown) => unknown;
    mode?: unknown;
    state?: SchedulerStateInput;
    onStateChange?: (state: SchedulerState) => unknown;
    intervalMs?: unknown;
    leaseMs?: unknown;
    /** Optional cross-process lease; without it this process always ticks. */
    ownership?: SchedulerOwnership;
    /** Prefix for occurrence keys, so two plugins cannot collide. */
    keyPrefix?: string;
    /** Called when a due occurrence is not run, so the caller can record it. */
    onSkipped?: (task: Record<string, unknown>, info: SkippedOccurrence) => unknown;
    /** Called once when prepare failures exhaust the retry budget. */
    onDispatchFailed?: (task: Record<string, unknown>, info: DispatchFailedInfo) => unknown;
    /**
     * Whether the host is ready to start a run. Checked before an occurrence is
     * claimed: claiming first and failing afterwards would consume the instant
     * permanently, because a claimed occurrence is never retried.
     */
    isReady?: () => unknown;
    /**
     * Whether this scheduler should stand down for good (for example, because
     * the plugin was disabled in the profile).
     *
     * Contract: `true` means STOP (caller negates an "is enabled" probe).
     * `false` and `undefined` both keep running, so an unknown host never stops
     * scheduling on a guess.
     */
    shouldStop?: () => unknown;
}
export interface Scheduler {
    tick(): Promise<TickSummary>;
    status(): SchedulerStatus;
    start(startOptions?: StartOptions): SchedulerStatus;
    stop(): SchedulerStatus;
    readonly mode: SchedulerMode;
}
/**
 * Build a scheduler bound to the injected task/carrier/clock surface.
 * Returns { tick, status, start, stop, mode }.
 */
export declare function createScheduler(options?: SchedulerOptions): Scheduler;
