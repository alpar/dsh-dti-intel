/**
 * The report format contract: one definition of what a DTI report looks like.
 *
 * Before this module the same rules lived in three places — the acceptance gate,
 * the HTML renderer and the writing skill — and they drifted (the skill said a
 * research topic has five sections while the persona said four). Any surface that
 * needs to know the shape of a report imports it from here, so changing a rule is
 * one edit instead of three or four.
 *
 * Pure data and pure functions: no DSH imports, no I/O.
 */
/** One of the four categories a daily report must cover. */
export interface ReportCategory {
    /** Stable key used by the analysis JSON. */
    key: string;
    /** The emoji that marks an entry of this category. */
    emoji: string;
    /** The Chinese label shown in prose and in the UI. */
    label: string;
}
/** The four categories, in the order a report should present them. */
export declare const REPORT_CATEGORIES: readonly ReportCategory[];
/** The default domain: the built-in digital-twin templates and their taxonomy. */
export declare const DEFAULT_DOMAIN = "digital-twin";
/**
 * Per-domain daily-report categories for the other built-in domain templates.
 * Each domain keeps its own taxonomy so a policy or health report is not judged
 * against the digital-twin categories. Unknown domains fall back to
 * REPORT_CATEGORIES via categoriesForDomain().
 */
export declare const DOMAIN_CATEGORIES: Readonly<Record<string, readonly ReportCategory[]>>;
/** The categories a daily report of a given domain should draw from. */
export declare function categoriesForDomain(domain: unknown): readonly ReportCategory[];
/** Which domain a report filename belongs to; unknown names default to digital-twin. */
export declare function domainOfReportFile(file: unknown): string;
/** Daily report entry bounds. */
export declare const DAILY_MIN_ITEMS = 15;
export declare const DAILY_MAX_ITEMS = 25;
/** Report kinds, matching the filename families the page lists. */
export type ReportKind = 'daily' | 'weekly' | 'monthly' | 'research';
/** The emoji a document title may open with; kept beside the templates. */
export declare const TITLE_EMOJI: readonly string[];
/** The emoji that opens every report title and every Feishu card title. */
export declare const REPORT_TITLE_EMOJI = "\uD83D\uDCF0";
/**
 * ISO week token for a calendar date: `YYYY-Www`, with the ISO week-year.
 *
 * The week-year is not the calendar year: 2027-01-01 belongs to 2026-W53. Using
 * the calendar year produced a token that no reader could reconcile, and the
 * earlier `ceil((day + 3) / 7)` was week-of-month, which restarts every month —
 * 2026-12-09 came out as W02 instead of W50. Every caller that formats a week
 * token goes through here so there is one answer.
 */
export declare function isoWeekToken(year: number, month: number, day: number): string;
/** The period token a report title carries: daily YYYY-MM-DD, weekly YYYY-Www, monthly YYYY-MM. */
export declare function reportTitlePeriod(cadence: unknown, year: number, month: number, day: number): string;
/** One report title everywhere: emoji + task name + period, the same as the Feishu card. */
export declare function buildReportTitle(name: unknown, period: string, emoji?: string): string;
/**
 * Prefixes a writer may still put on a conclusion. They are stripped before
 * rendering, because the position of the paragraph already says it is the lead.
 */
export declare const LEAD_PREFIXES: readonly string[];
/** The quote prefixes that select a secondary block. */
export declare const SECONDARY_PREFIXES: Readonly<Record<string, string>>;
/**
 * The research section labels a topic may carry (事件链 / 影响判断 / …).
 *
 * Two render shapes depend on them: an h4 whose text is one of these labels is
 * a quiet section marker, while any other h4 (趋势1、转折点2、上期 T1…) carries
 * the item's own title weight. A body paragraph that opens with one of these
 * labels plus a colon is promoted to that same section marker at render time,
 * so a monthly writer that writes 「影响判断（置信度 medium）：…」 as prose still
 * lands in the same ladder as one that wrote a real h4.
 */
export declare const SECTION_LABELS: readonly string[];
/** Whether an h4 text is a section label rather than a content heading. */
export declare function isSectionLabel(text: unknown): boolean;
/**
 * Split a prefixed paragraph into its section label and body. The label may
 * carry a short parenthetical note (「影响判断（推断，置信度 medium）」); the
 * colon is consumed. Returns undefined when the paragraph is not prefixed.
 */
export declare function splitSectionPrefix(text: unknown): {
    label: string;
    rest: string;
} | undefined;
/** The emoji character class shared by every heading parser. */
export declare const EMOJI_CLASS = "[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{FE0F}\\u{200D}]";
/**
 * Which report kind a filename belongs to. Mirrors the filename families the
 * page lists, so a rule change lands in one place.
 */
export declare function reportKindOf(file: unknown): ReportKind;
/** Strip a leading conclusion prefix, leaving the sentence itself. */
export declare function stripLeadPrefix(text: unknown): string;
/** Whether a heading line still carries a prefix that should have been dropped. */
export declare function hasLeadPrefix(text: unknown): boolean;
/**
 * One report's opening heading, as text plus where it came from.
 *
 * Two readers need this and used to parse it separately: the board renders a
 * list row's title, and the Feishu card puts the same words in its header.
 * They want different *levels* (a `###` body entry is a title for nobody, but
 * an older report may only carry one) and different decoration (the board
 * strips the 📰, the card keeps it), so the rule is one parser with a level
 * choice rather than two regexes that drift.
 */
export interface ReportHeading {
    /** Heading text with markup, tags and entities removed. */
    text: string;
    /** Where it was written: a markdown `#` line or an html `h1`/`h2` tag. */
    kind: 'markdown' | 'html';
    /** Leading `#` count (markdown only); 1–6. */
    level: number;
    /** Character offset in the body the heading was found at. */
    index: number;
}
/**
 * Read the first document heading of a report.
 * @param content - the report body (markdown or html).
 * @param options - `levels` limits which markdown levels count; `'any'` accepts
 *   a `###` body entry, which only the board's oldest reports need. HTML is
 *   always h1/h2: a report's `h3` is a section.
 * @returns the heading, or undefined when the body opens without one.
 */
export declare function reportHeading(content: unknown, options?: {
    levels?: readonly number[] | 'any';
}): ReportHeading | undefined;
/**
 * The period token a report filename declares: `2026-12-11`, `2026-W50`, `2026-12`.
 *
 * The card derives its fallback title and the board sorts rows by this same
 * token, so the grammar lives here instead of in either reader.
 * @param file - report filename, with or without a directory.
 * @returns the token, or undefined for a backup / a name with no period.
 */
export declare function reportPeriodToken(file: unknown): string | undefined;
/**
 * The series a report belongs to: its filename with the period token removed.
 *
 * `2026-12-11-newspaper.md` and `policy-daily-2026-W50.md` yield `newspaper` and
 * `policy-daily`. Two reports share a series exactly when the same task would
 * have written both, so the series is the key an issue number counts along.
 * Deriving it from the name (rather than from a task id) is what makes the count
 * survive a reindex: the report index is rebuilt by scanning the workspaces, and
 * a file on disk carries no task id.
 * @param file - report filename, with or without a directory.
 * @returns the series slug, or undefined for a backup / a name with no period.
 */
export declare function reportSeries(file: unknown): string | undefined;
/** One published report, as far as the issue count cares. */
export interface IssueSource {
    /** Report filename (with or without a directory). */
    file: string;
    /** Period token the report declares, e.g. `2026-12-11` / `2026-W50` / `2026-12`. */
    date?: string;
}
/**
 * The issue number a report being written right now should carry.
 *
 * Counting rule: within one series, every already-published period at or before
 * the current one counts once, and the new report is one more. Consequences that
 * are deliberate:
 * - Re-running the same period is idempotent: the period it is about is already
 *   counted, so a retry keeps the same number instead of skipping one.
 * - The count never resets at a year boundary, so `第 038 期` keeps reading as a
 *   publication count rather than a calendar counter.
 * - Backups and files without a period token never count.
 *
 * @param rows - already-published reports (any order, any workspace).
 * @param series - series slug from {@link reportSeries}; the report's own.
 * @param period - the period this report covers, from {@link reportTitlePeriod}.
 * @returns the 1-based issue number; 1 when nothing in the series was published yet.
 */
export declare function issueNoFor(rows: readonly IssueSource[], series: string, period: string): number;
