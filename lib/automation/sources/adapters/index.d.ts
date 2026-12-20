/**
 * Phase 3 source adapters.
 *
 * First batch: Google News RSS (also backs WeChat via a site: query), Bing News
 * RSS, Hacker News Algolia, arXiv Atom, GitHub Search API.
 * Other sources intentionally return a config error until their adapter lands.
 */
import type { SourceAdapter } from '../source-gateway.js';
import { type FetchTextDeps } from './http.js';
export interface HostWebSearchSource {
    url?: unknown;
    title?: unknown;
    snippet?: unknown;
    summary?: unknown;
    publishedAt?: unknown;
}
/** The host's ctx.web.search, narrowed to what the websearch adapter needs. */
export type HostWebSearch = (request: {
    query: string;
    maxResults: number;
}, signal?: AbortSignal) => Promise<{
    sources?: readonly HostWebSearchSource[];
}>;
/** Read ctx.web.search from a plugin context; undefined on a host without dsh-web. */
export declare function hostWebSearchOf(ctx: unknown): HostWebSearch | undefined;
export interface AdapterDeps {
    fetchImpl?: typeof fetch;
    lookupHost?: FetchTextDeps['lookupHost'];
    /** Read one credential value (GITHUB_TOKEN) from the host credential service. */
    getSecret?: (ref: string) => Promise<string>;
    /** Host web search service (ctx.web.search) — the harness's configured provider. */
    hostSearch?: HostWebSearch;
    timeoutMs?: number;
    maxChars?: number;
    now?: () => string;
}
export declare function createSourceAdapters(deps?: AdapterDeps): SourceAdapter;
