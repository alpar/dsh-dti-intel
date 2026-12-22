/**
 * Source console probe runner (Phase 4).
 *
 * Probes go through the same source adapter as real calls, but their results
 * live in sourceProbes (not sourceObservations) and never affect successRate.
 * A probe can be attempted in any source state.
 *
 * A manual channel has no adapter, so its probe fetches each configured entry
 * page for real and requires text back. A 200 with an empty shell is reported
 * as such: only a page that gave the collector something to read passes.
 */
import type { SourceAdapter } from './source-gateway.js';
import type { EntryProbeRecord, ProbeResult, SourceDef } from './types.js';
import { type EntryProbeDeps } from './adapters/entry-fetch.js';
export type SourceProber = (def: SourceDef) => Promise<ProbeResult>;
export interface EntryProbeOutcome {
    probe: ProbeResult;
    entries: Record<string, EntryProbeRecord>;
    entriesAt: string;
}
export interface SourceProberDeps {
    /** Entry pages the user saved for a manual channel, read at probe time. */
    readEntryUrls?: (sourceId: string) => readonly string[];
    /** Labels the registry ships per address, so the list opens with real names. */
    readEntryNames?: (sourceId: string) => Record<string, string>;
    fetchEntryDeps?: EntryProbeDeps;
    /** Called as each page settles, so a slow check can report progress. */
    onEntryDone?: (entry: EntryProbeRecord, done: number, total: number) => void;
}
/**
 * Fetch every entry page and summarise the result for the source row.
 *
 * The row passes only when at least one page gave real text; pages that failed
 * are counted so the drawer can point at them. Running them two at a time keeps
 * twenty government portals from opening twenty sockets at once.
 */
export declare function probeEntryList(sourceId: string, urls: readonly string[], deps: SourceProberDeps): Promise<EntryProbeOutcome>;
export declare function createSourceProber(adapter: SourceAdapter, deps?: SourceProberDeps): SourceProber;
