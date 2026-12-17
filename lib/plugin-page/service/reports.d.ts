import type { PageContext, PageHandlers } from './context.js';
/** An art file larger than this stays a file reference; the card must not balloon. */
export declare const INLINE_IMAGE_MAX_BYTES: number;
/**
 * Total size of all emitted data URIs in one report. Measured on the pictorial
 * renderer after the duplicate-art fix: 0/1/2/3/5 two-MiB images produce
 * 0.23/2.89/5.56/8.23/13.56 MiB of HTML. A 6 MiB encoded-image budget keeps two
 * full-size illustrations inline (5.56 MiB with CSS) and forces later ones to
 * stay file references, so the page stays bounded.
 */
export declare const INLINE_IMAGE_TOTAL_ENCODED_MAX_BYTES: number;
/**
 * Turn local image references into data URIs so the pictorial card can show
 * the painter's art. The reading view is served from the plugin page, whose
 * origin cannot fetch workspace files, so a plain relative src would 404.
 * References are resolved against the workspace root first, then the reports
 * folder, and a resolved path must stay inside the workspace (realpath, so a
 * `../` escape is refused) and under the size cap; anything else keeps its
 * original text rather than breaking the report.
 */
export declare function inlineReportImages(markdown: string, reportFile: string): string;
export declare function createReportsService(ctx: PageContext): PageHandlers;
