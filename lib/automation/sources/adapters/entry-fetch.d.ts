/**
 * Entry-page fetch for manual channels (the tender URL coverage list).
 *
 * These sites expose no callable search API, so the only honest way to say an
 * entry page "works" is to fetch it and find text. A 200 with an empty body is
 * a failure here, not a pass: a captcha wall or a JS-only shell answers 200 and
 * still gives the collector nothing to read.
 *
 * Most government tender portals publish on plain http, so this path allows
 * http as well as https. The SSRF guard still rejects private addresses.
 */
import type { FetchTextDeps } from './http.js';
export type EntryStatus = 'ok' | 'empty' | 'fail';
export interface EntryProbeResult {
    url: string;
    status: EntryStatus;
    at: string;
    httpStatus: number | null;
    ms: number;
    /** Visible text characters after scripts/styles/tags are stripped. */
    chars: number;
    /** Page title when the response carries one. */
    title: string | null;
    /** Error class when status is fail (network/blocked/timeout/bad_response). */
    kind: string | null;
    detail: string;
    /** How many HTTP attempts this verdict took (1 when it worked first time). */
    attempts?: number;
    /**
     * How the text was obtained. `http` is a plain fetch; `render` means the page
     * is client-rendered and a headless browser supplied the text.
     */
    mode?: 'http' | 'render';
}
/** Below this the page has no article text worth handing to the collector. */
export declare const MIN_ENTRY_TEXT_CHARS = 200;
/**
 * Fetch budget for one entry page.
 *
 * Government portals answer slowly and drop the first connection often enough
 * that a single attempt reads as "site is down" when it is merely busy, so each
 * page gets a longer timeout and a few backed-off retries.
 */
export declare const ENTRY_TIMEOUT_MS = 30000;
export declare const ENTRY_MAX_ATTEMPTS = 4;
/** Base delay between attempts; doubles each time (0.8s, 1.6s, 3.2s). */
export declare const ENTRY_RETRY_BASE_MS = 800;
/**
 * Failures worth another attempt.
 *
 * Network blips, timeouts and 5xx/429 responses can clear on their own. A 412
 * anti-bot wall, a certificate error or a 404 will answer the same way every
 * time, so retrying them only makes the check slower without changing the
 * verdict.
 */
export declare function isRetryableKind(kind: string | null): boolean;
/** Visible text of an HTML page: enough to judge whether there is content. */
export declare function visibleText(html: string): string;
export declare function pageTitle(html: string): string | null;
export interface EntryProbeDeps extends FetchTextDeps {
    /**
     * Render settings, kept separate from the HTTP deps: both sides have a
     * `timeoutMs`, and sharing the name made the two budgets ambiguous.
     */
    renderEnabled?: boolean;
    renderTimeoutMs?: number;
    renderModulePaths?: readonly string[];
    /** Per-attempt timeout; defaults to {@link ENTRY_TIMEOUT_MS}. */
    timeoutMs?: number;
    /** Total attempts including the first; defaults to {@link ENTRY_MAX_ATTEMPTS}. */
    maxAttempts?: number;
    /** Injectable sleep so tests do not wait out the real backoff. */
    sleep?: (ms: number) => Promise<void>;
    /** Replace the browser renderer in tests. */
    renderImpl?: (url: string) => Promise<{
        ok: boolean;
        text: string;
        title?: string | null;
        reason?: string;
        message?: string;
    }>;
    now?: () => string;
}
/**
 * Fetch one entry page and report what actually came back.
 *
 * `ok` requires real text, not merely a 200: an empty or challenge page is
 * reported as such so the console can show which addresses are worth fetching.
 */
export declare function probeEntryPage(url: string, deps?: EntryProbeDeps): Promise<EntryProbeResult>;
/** Readable site name: stored label, else the page title, else the host. */
export declare function siteNameFor(url: string, title: string | null, storedName?: string): string;
