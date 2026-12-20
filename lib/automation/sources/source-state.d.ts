/**
 * Durable source health state machine (Phase 1, pure).
 *
 * source_state is a persisted state, not recomputed from a window on every
 * event. successRate here is an input (ok/(ok+fail+partial), skip excluded);
 * probe results never enter successRate. A failed state blocks gateway calls
 * until its cooldown; one half-open call is then allowed and its result drives
 * the next state.
 */
import type { ObservationOutcome, SourceStateRecord } from './types.js';
export declare const FAIL_RATE = 0.5;
export declare const RECOVER_RATE = 0.8;
export declare const FAIL_COOLDOWN_MS: number;
export declare const MAX_COOLDOWN_MS: number;
export declare const HALF_OPEN_LEASE_MS: number;
export type SourceStateEvent = {
    type: 'observation';
    at: string;
    outcome: ObservationOutcome;
    rate: number | null;
} | {
    type: 'probe';
    at: string;
    ok: boolean;
} | {
    type: 'half-open-start';
    at: string;
    owner?: string;
} | {
    type: 'half-open-result';
    at: string;
    ok: boolean;
} | {
    type: 'half-open-expire';
    at: string;
};
export declare function createUnknownSourceState(sourceId: string, at: string): SourceStateRecord;
export declare function cooldownElapsed(state: SourceStateRecord, at: string): boolean;
export declare function leaseExpired(state: SourceStateRecord, at: string): boolean;
/** True only for the single half-open attempt after a fail cooldown has elapsed. */
export declare function canStartHalfOpen(state: SourceStateRecord, at: string): boolean;
export declare function reduceSourceState(prev: SourceStateRecord, event: SourceStateEvent): SourceStateRecord;
