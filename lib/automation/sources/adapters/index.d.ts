/**
 * Phase 3 source adapters.
 *
 * First batch: Google News RSS (also backs WeChat via a site: query), Bing News
 * RSS, Hacker News Algolia, arXiv Atom, GitHub Search API.
 * Other sources intentionally return a config error until their adapter lands.
 */
import type { SourceAdapter } from '../source-gateway.js';
import { type FetchTextDeps } from './http.js';
export interface AdapterDeps {
    fetchImpl?: typeof fetch;
    lookupHost?: FetchTextDeps['lookupHost'];
    /** Read one credential value (GITHUB_TOKEN) from the host credential service. */
    getSecret?: (ref: string) => Promise<string>;
    timeoutMs?: number;
    maxChars?: number;
    now?: () => string;
}
export declare function createSourceAdapters(deps?: AdapterDeps): SourceAdapter;
