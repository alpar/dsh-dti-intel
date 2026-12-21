/**
 * Tender and patent source adapters.
 *
 * `tender-cn` uses the public search endpoint of the national public-resource
 * trading platform (POST form, JSON records). `patent` uses the public Google
 * Patents XHR query (JSON, publication-date filtered). Both are read-only and
 * credential-free. They live apart from the news/social adapters so each file
 * keeps one reason to change.
 */
import type { SourceAdapterResult, SourceCallInput } from '../source-gateway.js';
import type { SourceDef } from '../types.js';
import { type FetchTextDeps } from './http.js';
export interface TenderPatentDeps {
    fetchImpl?: typeof fetch;
    lookupHost?: FetchTextDeps['lookupHost'];
    timeoutMs?: number;
    maxChars?: number;
}
/**
 * Search public tender / award notices on www.ggzy.gov.cn.
 *
 * The endpoint rejects GET (400) and only applies a time filter when both
 * TIMEBEGIN and TIMEEND are sent. Without a full range we ask for its recent
 * window (DEAL_TIME=05) and filter returned days locally. `DEAL_STAGE` is not
 * set: callers search by keyword and classify notice types from the title /
 * summary (e.g. 采购公告 / 中标公告 / 合同 / 结果公示).
 */
export declare function fetchTenderCn(def: SourceDef, input: SourceCallInput, deps: TenderPatentDeps): Promise<SourceAdapterResult>;
/**
 * Search Google Patents (covering CNIPA / USPTO / EPO / WIPO publications).
 *
 * `after` / `before` on `publication:` are exclusive; we shift by one day so
 * the caller's `since` / `until` are inclusive. The endpoint throttles bursts
 * with HTTP 503, which fetchText maps to `rate_limited`.
 */
export declare function fetchPatent(def: SourceDef, input: SourceCallInput, deps: TenderPatentDeps): Promise<SourceAdapterResult>;
