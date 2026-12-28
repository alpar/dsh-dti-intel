/**
 * Parsing and derived data for monitor reports (the v4 "画报系列" renderer).
 *
 * Kept apart from report-monitor.ts so the renderer file stays focused on HTML:
 * this module owns the Markdown field-line contract, grouped view models,
 * amount/date/deadline helpers and the source/quality panel parsers.
 */
export interface MonitorInput {
    title?: unknown;
    markdown?: unknown;
    date?: unknown;
    issue?: unknown;
}
export type GroupKey = 'tender' | 'award' | 'mixed' | 'correction' | 'patent' | 'other';
export type FieldKey = 'code' | 'buyer' | 'winner' | 'region' | 'amount' | 'published' | 'deadline' | 'summary' | 'link' | 'pub' | 'applicant' | 'inventor' | 'filing' | 'pubdate' | 'ptype' | 'domain' | 'platform' | 'project';
export interface MonitorLink {
    label: string;
    href: string;
}
export interface MonitorEntry {
    /** Position in the file, used as a stable tiebreaker when sorting by amount. */
    index: number;
    title: string;
    code: string;
    region: string;
    fields: Partial<Record<FieldKey, string>>;
    links: MonitorLink[];
    /** Unrecognised prose lines of the entry block (legacy narrative body). */
    body: string;
    legacy: boolean;
}
export interface MonitorSection {
    heading: string;
    kind: 'group' | 'source' | 'quality' | 'other';
    group: GroupKey;
    lines: string[];
    entries: MonitorEntry[];
}
export interface MonitorDocument {
    rawTitle: string;
    preamble: string[];
    sections: MonitorSection[];
    isPatent: boolean;
}
export interface GroupView {
    key: GroupKey;
    heading: string;
    entries: MonitorEntry[];
}
/** Normalise a field label: drop markdown/spaces, fold the full-width slash. */
export declare function normLabel(label: string): string;
export declare const FIELD_ALIASES: Readonly<Record<string, FieldKey>>;
export declare function escapeHtml(text: unknown): string;
export declare function plainText(text: unknown): string;
/** Tiny Markdown inline renderer: only **bold** and http(s) links. */
export declare function inline(text: unknown): string;
export declare function findLinks(text: string): MonitorLink[];
export declare function parseFieldLine(line: string): {
    key: FieldKey;
    value: string;
} | undefined;
export declare function dateToken(raw: unknown): string;
export declare function extractLegacyFields(text: string): Partial<Record<FieldKey, string>>;
export declare function stripNumberPrefix(heading: string): string;
export declare function extractParenthesisedCode(title: string): string;
export declare function parseEntry(rawHeading: string, lines: readonly string[], index: number, patentDoc: boolean, sectionHeading: string): MonitorEntry;
export declare function classifyGroup(heading: string, patentDoc: boolean): GroupKey;
export declare function classifySection(sec: {
    heading: string;
    entries: MonitorEntry[];
}): MonitorSection['kind'];
/** Split a Markdown report into title, preamble and sections (H2 → H3 entries). */
export declare function parseMonitorReport(markdown: unknown): MonitorDocument;
/**
 * Whether a body has the watch-list shape, whatever its file is called.
 *
 * The board infers a report's layout from its file name, so a monitor report
 * whose name drifted (an older build shipped no output convention) would fall
 * to the newspaper front page while its body is a watch list. Entries carry
 * the decision: only watch-list entries parse into whitelisted field rows
 * (`公开号：`, `项目编号：`, …), a numbered daily digest does not, so a
 * floor of three structured entries separates the two without a category.
 */
export declare function monitorShaped(markdown: unknown): boolean;
export declare const GROUP_META: Readonly<Record<GroupKey, {
    label: string;
    foot: string;
    letter: string;
    color: string;
    kpiClass: string;
    dotClass: string;
    groupClass: string;
}>>;
export declare const GROUP_ORDER: readonly GroupKey[];
export declare function groupsOf(doc: MonitorDocument): GroupView[];
export interface AmountInfo {
    value: number | null;
    num: string;
    unit: string;
    note: string;
    raw: string;
}
export declare const AMOUNT_RE: RegExp;
export declare function amountOf(entry: MonitorEntry): AmountInfo | undefined;
export declare function dateOnly(raw: unknown): string;
export declare function shortDate(raw: unknown): string;
export interface Deadline {
    entry: MonitorEntry;
    days: number;
    label: string;
    time: string;
    weekday: string;
}
export declare function deadlineOf(entry: MonitorEntry, reportDate: string): {
    days: number;
    label: string;
    time: string;
    weekday: string;
} | undefined;
export declare function deadlinesOf(doc: MonitorDocument, groups: GroupView[], reportDate: string): Deadline[];
export declare function patentCategory(entry: MonitorEntry): 'app' | 'grant' | 'pct' | 'other';
export declare function bulletItems(lines: readonly string[]): string[];
export declare function splitList(text: string): string[];
export interface SourcePanel {
    channels: string[];
    keywordRows: Array<{
        label: string;
        values: string[];
    }>;
    notes: string[];
}
export declare function sourcePanelsOf(doc: MonitorDocument): SourcePanel;
export interface QualityNotes {
    items: string[];
    heading: string;
}
export declare function qualityOf(doc: MonitorDocument): QualityNotes;
