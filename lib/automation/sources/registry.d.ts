/**
 * The static source catalog. Settings/probes/observations live in storageDomain;
 * only the definitions here are code.
 */
import type { SourceDef } from './types.js';
export declare const SOURCES: readonly SourceDef[];
export declare function sourceById(id: string): SourceDef | undefined;
export declare function listSources(): readonly SourceDef[];
/** Resolve a raw legacy source label (id, display name, or alias regex) to a source id. */
export declare function resolveSourceId(rawName: unknown): string | null;
