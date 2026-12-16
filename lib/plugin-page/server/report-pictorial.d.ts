/**
 * Pictorial layout renderer for DTi reports — the picture-card counterpart of
 * the newspaper front page (report-newspaper.ts).
 *
 * A pictorial is one long card in three fixed bands: a masthead, a content
 * band that simply grows with the story (no height cap — a long tale must not
 * be trimmed to fit a frame), and a signature footer with the mascot. The
 * writer owns the words, the painter owns the art, and the lead merges them;
 * this renderer only decides how the merged markdown looks, so it stays a pure
 * function over text: every image reference it understands has already been
 * inlined into a data URI by the caller. A placeholder line the writer left
 * (`> 插画位：…`) renders as a soft dashed frame, so an unmerged draft still
 * previews with dignity instead of losing a block.
 *
 * Kept out of `reports.ts` for the same reason the newspaper renderer is: one
 * file per layout, both under the source-size budget.
 */
export interface PictorialInput {
    title?: unknown;
    markdown?: unknown;
    date?: unknown;
    /** Issue line segment shown under the masthead title, same as the newspaper. */
    issue?: unknown;
}
/**
 * The pictorial HTML document. Long stories simply make the card longer: the
 * content band is the page, the masthead and footer ride its ends.
 */
export declare function renderPictorialHtml(input?: PictorialInput): string;
