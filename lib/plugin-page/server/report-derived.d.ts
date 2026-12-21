/**
 * Title from the report's opening heading, falling back to the file name.
 *
 * The emoji that opens a document title ("📰 行业情报 …") is decoration, not
 * part of the title: strip it so a page <title>, a card header and a list row all
 * show the same words whether the writer put it first or last. The heading rule
 * itself lives in the report contract — the Feishu card reads the same text,
 * only without stripping the emoji — so the two surfaces cannot disagree about
 * what the report is called. `levels: 'any'` keeps the board's older tolerance
 * for a report that only ever carried a `###` opening line.
 */
export declare function reportTitle(text: unknown, fallback: string): string;
/**
 * Item count from the "共 N 条" summary line. Monitor reports use numbered
 * `### 1. 名称` entries and need not carry that phrase, so fall back to the
 * numbered entry headings; 0 when neither signal exists.
 */
export declare function reportItemCount(text: unknown): number;
/**
 * Category id for the card icon/chip. Inferred from the file name so a renamed
 * or hand-added report still lands in a sane bucket; unknown stays generic.
 */
export declare function reportCategory(file: unknown): string;
/**
 * Card digest, 150–200 characters: enough to read as a summary instead of a
 * teaser. Prefers the report's 当日要点 bullets, joined at sentence boundary;
 * falls back to the first body paragraphs. Skips headings, quotes, tables and
 * metadata lines such as "来源 / 链接 / 共 N 条". No raw markdown survives.
 */
export declare function reportSummary(text: unknown, limit?: number): string;
/**
 * Derived fields are expensive (the whole body is read and parsed), and this
 * list runs on every board and reports request. Cache them against the file's
 * mtime and size, which is exactly the signal that the content changed.
 */
interface ReportDerived {
    title: string;
    items: number;
    summary: string;
}
export declare function derivedFor(full: string, _name: string, period: string, mtimeMs: number, size: number): ReportDerived | undefined;
export {};
