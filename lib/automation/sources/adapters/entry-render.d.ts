export type RenderOutcome = {
    ok: true;
    text: string;
    title: string | null;
    ms: number;
} | {
    ok: false;
    reason: 'unavailable' | 'timeout' | 'error';
    message: string;
    ms: number;
};
export interface RenderDeps {
    /** Extra module paths to try, highest priority first. */
    modulePaths?: readonly string[];
    timeoutMs?: number;
    /** Rendering is skipped entirely when false; used by tests. */
    enabled?: boolean;
}
/** How long a page gets to load before the render is abandoned. */
export declare const RENDER_TIMEOUT_MS = 30000;
/** Extra wait after load, so a client-rendered list has time to appear. */
export declare const RENDER_SETTLE_MS = 2500;
type PlaywrightModule = {
    chromium?: {
        launch(options?: Record<string, unknown>): Promise<BrowserLike>;
    };
};
type BrowserLike = {
    newPage(): Promise<PageLike>;
    close(): Promise<void>;
};
type PageLike = {
    goto(url: string, options?: Record<string, unknown>): Promise<unknown>;
    waitForTimeout(ms: number): Promise<void>;
    evaluate<T>(fn: () => T): Promise<T>;
    title(): Promise<string>;
};
/**
 * Load Playwright from the first location that has it.
 *
 * The result is cached, including the negative answer: a host without
 * Playwright should not pay a filesystem scan on every page check.
 */
export declare function loadPlaywright(deps?: RenderDeps): Promise<PlaywrightModule | null>;
/** Test seam: forget what was discovered. */
export declare function resetRendererCache(): void;
/**
 * Render one URL and return the visible text.
 *
 * `unavailable` means Playwright is not installed — the caller should keep the
 * HTTP-only verdict rather than report a failure. `timeout` and `error` are real
 * failures worth reporting as such.
 */
export declare function renderPageText(url: string, deps?: RenderDeps): Promise<RenderOutcome>;
/** Kept for symmetry with the HTTP path; the user agent a render presents. */
export declare const RENDER_USER_AGENT = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
/** Read a Playwright version string when the package is present, else null. */
export declare function playwrightVersion(deps?: RenderDeps): Promise<string | null>;
export {};
