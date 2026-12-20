/**
 * Minimal, dependency-free RSS / Atom parsing for source adapters.
 * Only the handful of fields the source gateway returns are extracted.
 */
export interface ParsedFeedItem {
    title: string;
    link: string;
    publishedAt?: string;
    summary?: string;
    sourceName?: string;
}
export declare function toIsoDate(value: string | undefined): string | undefined;
export declare function parseRssItems(xml: string): ParsedFeedItem[];
export declare function parseAtomEntries(xml: string): ParsedFeedItem[];
