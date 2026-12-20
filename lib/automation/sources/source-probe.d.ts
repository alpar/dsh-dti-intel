/**
 * Source console probe runner (Phase 4).
 *
 * Probes go through the same source adapter as real calls, but their results
 * live in sourceProbes (not sourceObservations) and never affect successRate.
 * A probe can be attempted in any source state.
 */
import type { SourceAdapter } from './source-gateway.js';
import type { ProbeResult, SourceDef } from './types.js';
export type SourceProber = (def: SourceDef) => Promise<ProbeResult>;
export declare function createSourceProber(adapter: SourceAdapter): SourceProber;
