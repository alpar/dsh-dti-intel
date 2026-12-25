/**
 * Integrity of the images a report embeds as `data:` URIs.
 *
 * A report written by an LLM can arrive with its inline base64 cut short: the
 * tool argument was truncated by the model's output limit, or a chunk was lost
 * while copying the payload. The markdown still "looks" like a report (it has
 * headings, prose and `![alt](data:image/…)` lines) and the file is not empty,
 * so neither the publisher nor the artifact check noticed — the page simply
 * showed a broken picture and the run was recorded as succeeded.
 *
 * This module is the observable gate for that: decode every inline image and
 * prove its payload is intact (base64 round-trip, SVG tag balance, bitmap
 * signature). It is pure and has no DSH imports, so the publisher (tool), the
 * run artifact check and the page can share one verdict.
 */
export type ReportImageProblemKind = 'image' | 'placeholder';
export interface ReportImageProblem {
    readonly kind: ReportImageProblemKind;
    /** 1-based position among the report's inline images (undefined for a placeholder). */
    readonly index?: number;
    /** The image's alt text, so the writer can find the broken line. */
    readonly alt?: string;
    /** Short, technical reason (shown in the tool error / run error). */
    readonly reason: string;
}
export interface ReportImageAudit {
    /** How many `data:` image references were inspected. */
    readonly images: number;
    readonly problems: readonly ReportImageProblem[];
}
/**
 * Audit every inline data-URI image in a report and any leftover placeholder.
 *
 * Empty `problems` means every image is decodable and structurally sound.
 */
export declare function auditReportImages(markdown: unknown): ReportImageAudit;
/** One-line summary for a tool error / run error message. */
export declare function describeImageProblems(problems: readonly ReportImageProblem[]): string;
