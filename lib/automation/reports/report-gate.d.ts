/**
 * Report acceptance gate. Pure functions, no DSH imports.
 *
 * The split this module encodes: anything the plugin can *observe* is enforced
 * here, and only the rest is left to the template. A template sentence is a
 * request; a gate is a fact. Counts, required sections, forbidden markup and
 * source links are all observable in the produced file, so they must not be
 * trusted to the prompt.
 */
import { DAILY_MAX_ITEMS, DAILY_MIN_ITEMS } from './report-contract.js';
import type { ReportCategory } from './report-contract.js';
/**
 * The gate reads the shared contract; these aliases keep the historical export
 * names so callers and tests do not have to change.
 */
export { DAILY_MIN_ITEMS, DAILY_MAX_ITEMS };
export declare const DAILY_CATEGORIES: readonly ReportCategory[];
/**
 * A daily report must span at least this many categories to stay broad. The
 * taxonomy is multi-domain, so requiring every category every day would be
 * unrealistic; a minimum spread keeps the report from collapsing into one beat.
 */
export declare const MIN_DAILY_CATEGORIES = 3;
export interface ReportFailure {
    code: string;
    detail: string;
    samples?: string[];
}
export interface ReportVerdict {
    ok: boolean;
    entries: number;
    categories: string[];
    failures: ReportFailure[];
    warnings: string[];
}
export interface ReportGateOptions {
    min?: unknown;
    max?: unknown;
    /** Report kind: `daily` enforces the news-list bounds; others do not. */
    kind?: unknown;
    /** Category set to check against; defaults to the digital-twin taxonomy. */
    categories?: readonly ReportCategory[];
}
export interface NumberedEntryBlock {
    heading: string;
    text: string;
}
/** Count entries: numbered headings first, then inline-linked bullets. */
export declare function countEntries(markdown: unknown): number;
/** Entries that carry no dated source link cannot be verified later. */
export declare function entriesMissingSource(markdown: unknown): string[];
/** Which of the given categories actually appear at a structural line start. */
export declare function categoriesPresent(markdown: unknown, categories?: readonly ReportCategory[]): string[];
/**
 * Run every observable check. Returns a verdict the page and the pipeline both
 * read, so "the report passed" means one thing everywhere.
 */
export declare function checkDailyReport(markdown: unknown, options?: ReportGateOptions): ReportVerdict;
