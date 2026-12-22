import type { SourceStore } from './source-store.js';
import type { ObservationErrorKind, SourceDef, SourceItem } from './types.js';
export declare const DEFAULT_CALL_TIMEOUT_MS = 10000;
export declare const DEFAULT_BATCH_DEADLINE_MS = 30000;
export declare const DEFAULT_MAX_BATCH_CALLS = 16;
export declare const DEFAULT_CONCURRENCY = 4;
export declare const DEFAULT_PER_SOURCE = 2;
export declare const DEFAULT_LIMIT = 5;
/**
 * Ceiling for one call's item count.
 *
 * ggzy returns 20 notices per page, so a 20-item cap could never read past the
 * first page — one task run saw 23 candidates while the same keyword had 613
 * notices upstream. 60 lets the tender adapter page through what the caller
 * asked for without unbounded fan-out.
 */
export declare const MAX_LIMIT = 60;
export declare const OBSERVATION_WINDOW_MS: number;
export interface SourceCallInput {
    source: string;
    action: string;
    query?: string;
    url?: string;
    since?: string;
    until?: string;
    limit?: number;
}
export interface SourceCallErrorBody {
    kind: ObservationErrorKind;
    message: string;
    retryable: boolean;
}
export interface SourceCallSuccess {
    ok: true;
    source: string;
    action: string;
    items: SourceItem[];
    count: number;
    ms: number;
    revision: number;
}
export interface SourceCallFailure {
    ok: false;
    error: SourceCallErrorBody;
    revision: number;
}
export type SourceCallResult = SourceCallSuccess | SourceCallFailure;
export interface SourceStateViewItem {
    id: string;
    name: string;
    kind: string;
    description: string;
    actions: readonly string[];
    enabled: boolean;
    granted: boolean;
    credentialOk: boolean;
    budget: number;
    state: string;
    recovering: boolean;
    halfOpenInFlight: boolean;
}
export interface SourceStateView {
    revision: number;
    role: string;
    sources: SourceStateViewItem[];
    blocked: Array<{
        id: string;
        reason: string;
    }>;
}
export interface SourceAdapterResult {
    ok: boolean;
    outcome?: 'ok' | 'partial';
    items?: SourceItem[];
    ms?: number;
    error?: {
        kind?: string;
        message?: string;
        retryable?: boolean;
    };
}
export interface SourceAdapterContext {
    signal?: AbortSignal;
}
export type SourceAdapter = (def: SourceDef, input: SourceCallInput, context: SourceAdapterContext) => Promise<SourceAdapterResult>;
export interface SourceGatewayDeps {
    store: SourceStore;
    now?: () => string;
    hasCredential?: (refs: readonly string[]) => Promise<boolean> | boolean;
    callAdapter?: SourceAdapter;
    callTimeoutMs?: number;
    batchDeadlineMs?: number;
    maxBatchCalls?: number;
    concurrencyLimit?: number;
    perSourceLimit?: number;
}
export interface SourceCallContext {
    runId: string;
    signal?: AbortSignal;
}
export interface SourceCallBatchInput {
    calls: SourceCallInput[];
    concurrency?: number;
}
export type SourceBatchEntry = SourceCallResult & {
    index: number;
    duplicateOf?: number;
};
export interface SourceCallBatchResult {
    ok: boolean;
    revision: number;
    results?: SourceBatchEntry[];
    summary?: {
        total: number;
        unique: number;
        ok: number;
        fail: number;
        skip: number;
        ms: number;
    };
    error?: SourceCallErrorBody;
}
export interface SourceGateway {
    state(role: string): Promise<SourceStateView>;
    call(role: string, input: SourceCallInput, context: SourceCallContext): Promise<SourceCallResult>;
    callBatch(role: string, input: SourceCallBatchInput, context: SourceCallContext): Promise<SourceCallBatchResult>;
    resetBudgets(runId?: string): void;
}
export declare function knownRole(role: string): boolean;
/** A role may call sources only when its capability-derived allow-list carries a retrieval capability. */
export declare function roleHasRetrievalCapability(role: string): boolean;
export declare function createSourceGateway(deps: SourceGatewayDeps): SourceGateway;
