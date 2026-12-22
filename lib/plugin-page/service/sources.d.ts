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
export interface EntryView {
    url: string;
    name: string;
    status: 'ok' | 'empty' | 'fail' | 'pending';
    at: string | null;
    chars: number;
    httpStatus: number | null;
    detail: string;
    /** Failure class (network/timeout/blocked/...) so the row can name its cause. */
    kind: string | null;
    /** HTTP attempts taken; 1 when it worked first time. */
    attempts: number;
    /** How the text was obtained: plain fetch or headless render. */
    mode: string | null;
}
export declare function createSourcesService(ctx: PageContext): PageHandlers;
