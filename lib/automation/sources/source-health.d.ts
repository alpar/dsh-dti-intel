import type { ObservationErrorKind, ObservationOutcome, SourceErrorKind } from './types.js';
export type SourceHealthShape = 'standalone-sources' | 'candidates-source_health' | 'none';
export interface NormalizedHealthEntry {
    /** Resolved source id, or 'unmapped' when no alias matched. */
    sourceId: string;
    rawName: string;
    outcome: ObservationOutcome;
    errorKind?: ObservationErrorKind;
    count: number;
    message: string;
    rawStatus: string;
}
export interface NormalizedSourceHealth {
    shape: SourceHealthShape;
    entries: NormalizedHealthEntry[];
}
export interface OutcomeCounts {
    ok: number;
    fail: number;
    skip: number;
    partial: number;
}
/** Text -> error kind for legacy failure messages. Order matters. */
export declare function classifyHealthError(text: unknown): SourceErrorKind;
export interface StatusNormalization {
    outcome: ObservationOutcome;
    errorKind?: ObservationErrorKind;
    recognized: boolean;
}
/** Map a raw status to the observation outcome. Unknown statuses are conservative fails. */
export declare function normalizeHealthStatus(rawStatus: unknown, message: string): StatusNormalization;
/**
 * Normalize one candidates document or one standalone source_health.json.
 * Precedence: doc.sources (standalone) first, then doc.source_health
 * (candidates). Never both — reading both would double count.
 */
export declare function normalizeSourceHealthDocument(doc: unknown): NormalizedSourceHealth;
export declare function countOutcomes(entries: readonly Pick<NormalizedHealthEntry, 'outcome'>[]): OutcomeCounts;
/** successRate = ok / (ok + fail + partial). skip is excluded; no data -> null. */
export declare function successRateOf(counts: Pick<OutcomeCounts, 'ok' | 'fail' | 'partial'>): number | null;
