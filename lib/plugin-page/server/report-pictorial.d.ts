/**
 * Pictorial layout renderer for DTi reports — a bedtime-storybook page, rebuilt
 * from the reference storybook template (warm paper, kaiti prose, per-character
 * pinyin, chapter cards with a tinted accent, a moral card and the DSH whale
 * signing off).
 *
 * The three-band shape stays: a masthead, a content band that simply grows with
 * the story (no height cap — a long tale must not be trimmed to fit a frame),
 * and a footer. What changed is the reading experience inside: every paragraph
 * is wrapped in ruby annotations (pictorial-pinyin.ts), dialogue quotes are
 * tinted for read-aloud, and the toolbar carries a pinyin toggle (remembered in
 * localStorage) plus the moon reading-progress meter.
 *
 * The renderer stays a pure function over text: every image reference it
 * understands has already been inlined into a data URI by the caller. A
 * placeholder the writer left (`> 插画位：…`) renders as a dashed frame, so an
 * unmerged draft still previews with dignity.
 */
export interface PictorialInput {
    title?: unknown;
    markdown?: unknown;
    date?: unknown;
    /** Issue line segment shown under the masthead title, same as the newspaper. */
    issue?: unknown;
}
/**
 * The storybook page: toolbar (brand, pinyin toggle, moon progress), masthead,
 * chapter sections and the whale footer. Long stories simply make the page
 * longer: the content band is the page, the masthead and footer ride its ends.
 */
export declare function renderPictorialHtml(input?: PictorialInput): string;
