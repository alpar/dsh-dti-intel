/**
 * DTI run status model. Pure functions, no DSH imports.
 *
 * CapGen settles a run from the agent's turn-boundary reason via `outcomeOf`.
 * DTI's execution lives in the host schedule service, so the plugin cannot see
 * the raw turn event. What it can own is the *outcome vocabulary* and the rules
 * that map an observed signal to a terminal status, plus the idempotency key
 * that stops a late duplicate delivery from second-settling a run.
 *
 * Pipeline writers and the page read the same module, so "success/failed/unknown"
 * means one thing everywhere.
 */
export declare const ACTIVE: readonly ["queued", "starting", "running"];
export declare const TERMINAL: readonly ["succeeded", "failed", "canceled", "timed_out", "blocked_requires_user", "unknown_after_restart", "skipped_overlap"];
export type ActiveStatus = (typeof ACTIVE)[number];
export type TerminalStatus = (typeof TERMINAL)[number];
export type RunStatus = ActiveStatus | TerminalStatus | 'unknown';
export declare function isActive(status: unknown): boolean;
export declare function isTerminal(status: unknown): boolean;
export interface OutcomeSignal {
    kind?: string;
    blocked?: boolean;
    hasTurnBoundary?: boolean;
    timeout?: boolean;
}
/**
 * Map an observed turn-end signal to a terminal status (CapGen `outcomeOf`
 * parity, trimmed to signals a DTI pipeline can actually observe).
 */
export declare function outcomeOf(signal?: OutcomeSignal | null | undefined): TerminalStatus;
export declare function normalizeRunStatus(value: unknown): RunStatus;
