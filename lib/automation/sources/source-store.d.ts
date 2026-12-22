import type { DomainTable } from '../storage/domain-access.js';
import { type SourceStateEvent } from './source-state.js';
import type { EntryProbeRecord, ObservationErrorKind, ObservationOrigin, ObservationOutcome, ProbeResult, SourceMetaRecord, SourceObservationRecord, SourceProbeRecord, SourceSettingsRecord, SourceStateLogRecord, SourceStateRecord } from './types.js';
export declare const SOURCE_TABLES: readonly ["source_settings", "source_meta", "source_probes", "source_observations", "source_state", "source_state_log"];
export type SourceTableName = (typeof SOURCE_TABLES)[number];
export interface SourceStoreDeps {
    table(name: SourceTableName): DomainTable | undefined;
    now?: () => string;
    defaultBudget?: number;
    maxObservationRows?: number;
    retentionMs?: number;
}
export interface SourceSettingsPatch {
    enabled?: boolean;
    roles?: string[];
    budget?: number;
    entryUrls?: string[];
}
export interface ObservationDelta {
    runId: string;
    sourceId: string;
    role: string;
    settingsRevision: number;
    outcome: ObservationOutcome;
    errorKind?: ObservationErrorKind;
    message?: string;
    count?: number;
    ms?: number;
    at?: string;
    origin?: ObservationOrigin;
}
export declare function observationKey(runId: string, sourceId: string, role: string, settingsRevision: number): string;
export interface SourceStore {
    ensureSeeded(): Promise<void>;
    getMeta(): SourceMetaRecord;
    listSettings(): SourceSettingsRecord[];
    getSettings(sourceId: string): SourceSettingsRecord | undefined;
    updateSettings(sourceId: string, patch: SourceSettingsPatch): Promise<{
        settings: SourceSettingsRecord;
        revision: number;
    }>;
    getProbe(sourceId: string): SourceProbeRecord | undefined;
    putProbe(sourceId: string, result: ProbeResult): Promise<SourceProbeRecord>;
    /** Replace the per-entry fetch results for a manual channel. */
    putEntryProbes(sourceId: string, entries: Record<string, EntryProbeRecord>, at: string): Promise<SourceProbeRecord>;
    getState(sourceId: string): SourceStateRecord | undefined;
    applyStateEvent(sourceId: string, event: SourceStateEvent): Promise<{
        state: SourceStateRecord;
        changed: boolean;
    }>;
    recordObservation(delta: ObservationDelta): Promise<SourceObservationRecord>;
    listObservations(sourceId?: string): SourceObservationRecord[];
    listStateLog(sourceId: string, limit?: number): SourceStateLogRecord[];
    importLegacyRun(input: {
        runId: string;
        doc: unknown;
        at?: string;
    }): Promise<{
        imported: number;
        skipped: boolean;
    }>;
}
export declare function createSourceStore(deps: SourceStoreDeps): SourceStore;
