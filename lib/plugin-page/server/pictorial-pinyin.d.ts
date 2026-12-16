/**
 * One tone-marked reading per character; '' where nothing is annotated
 * (punctuation, latin, digits, a merged 儿). Sandhi output ('bu5') is normalised
 * to the zero tone before conversion — pinyin-pro does not read a 5.
 */
export declare function annotatePinyin(text: string): string[];
/**
 * The paragraph as ruby markup: one <ruby> per annotated character, plain text
 * elsewhere, dialogue quotes tinted for read-aloud. HTML-escaping happens here,
 * so callers can hand it raw markdown prose.
 */
export declare function rubyHtml(text: string): string;
