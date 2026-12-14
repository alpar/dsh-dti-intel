export { reportIssueNo } from './report-issue.js';
export type { IssueRow } from './report-issue.js';
export { reportTitle, reportItemCount, reportSummary, reportCategory } from './report-derived.js';
/**
 * The period token a report filename declares, or undefined for a backup.
 *
 * The grammar lives in the report contract: the Feishu card derives its
 * fallback title from the same token, so a filename rule change is one edit.
 */
export declare function reportPeriodOf(name: string): string | undefined;
export interface ReportRow {
    date: string;
    key: string;
    file: string;
    title: string;
    items: number;
    bytes: number;
    createdAt: string;
    category: string;
    summary: string;
    /**
     * Workspace that holds this report's body, for an index row read from the
     * storage domain. Absent on a row derived from a live scan, where the caller
     * already knows the root it scanned.
     */
    workspacePath?: string;
}
export interface ReportDigestItem {
    title: string;
    source: string;
    /** The item's own one-line impact, when the report carries one. */
    impact?: string;
    /** A caveat/scope note for the item. */
    note?: string;
    /** Event date shown with the source. */
    date?: string;
    /** One-step evidence grade: 一手 / 二手 / 聚合 / 转述. */
    grade?: string;
    /** The item's body text without its heading, for card rendering. */
    text?: string;
}
export interface ReportDigest {
    title: string;
    summary: string;
    items: ReportDigestItem[];
    /** Meta line under the title (period, count, sources). */
    meta?: string;
    /** Report kind label for the card subtitle. */
    kind?: string;
}
export interface ReportHtmlInput {
    title?: unknown;
    markdown?: unknown;
    date?: unknown;
    kind?: unknown;
    /** Issue number for the edition line, counted by the caller from the index. */
    issue?: unknown;
    /** Kept for callers that still pass a category; the report generator always uses the front page. */
    layout?: unknown;
}
/**
 * Calendar position of a report key as epoch ms, so daily, weekly and monthly
 * keys sort on one axis. Daily uses its date, weekly its ISO week start,
 * monthly the first of the month. Invalid keys sort to the bottom.
 */
export declare function reportSortKey(key: unknown): number;
/** Newest first. Only files that look like a dated report are listed. */
export declare function listReports(reportRoot: string): ReportRow[];
/**
 * Reports across every workspace that owns some.
 *
 * Runs write into their own workspace, so there is no single directory that
 * holds them all. Duplicates (a copy left behind by an older build) resolve to
 * the newest file for a given key, which is the one the run actually produced.
 * @param roots - workspace roots to scan; missing or unreadable ones are skipped.
 * @returns every report, newest first.
 */
export declare function listReportsAcross(roots: readonly string[]): ReportRow[];
/** The period token of a report key: a date, an ISO week, or a month. */
export declare function reportPeriod(key: unknown): string;
/**
 * Full markdown for one report. Accepts the stable stem key from listReports
 * (`2026-W02-research-brief`) and the legacy date prefix (`2026-12-03`), so old
 * deep links keep working while weekly/monthly reports become openable.
 */
export declare function resolveReportPath(reportRoot: string, date: unknown): string | undefined;
export declare function readReport(reportRoot: string, date: unknown): string | undefined;
/** Minimal markdown → HTML for the report subset (headings, quote, list, links). */
export declare function markdownToHtml(markdown: unknown): string;
/**
 * The single report HTML generator. Every report opens as a newspaper front
 * page, whatever category or task produced it. `layout` is accepted only so
 * older callers keep compiling; it no longer changes the output.
 */
export declare function renderReportHtml(input?: ReportHtmlInput): string;
/**
 * The retired single-column reading view. Kept solely so the markdown-to-HTML
 * detail tests can keep checking their parsing rules; no production path calls
 * it. New report HTML must go through renderReportHtml.
 */
export declare function renderLegacyReportHtml({ title, markdown, date, kind }?: ReportHtmlInput): string;
/** Parse a report markdown into a Feishu digest: summary plus top item titles. */
export declare function reportDigest(text: unknown): ReportDigest;
