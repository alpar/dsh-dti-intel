import type { PageContext, PageHandlers } from './context.js';
export type SourceTone = 'ok' | 'degraded' | 'fail' | 'off' | 'unknown';
export interface SourceStats {
    ok: number;
    fail: number;
    skip: number;
    partial: number;
    calls: number;
    count: number;
    rate: number | null;
}
export declare function createSourcesService(ctx: PageContext): PageHandlers;
