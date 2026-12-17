/**
 * The one frontmatter reader for authored task templates.
 *
 * Both the automation loader and the page template catalog read markdown
 * templates; keeping separate parsers made `roles:` work in one surface and
 * disappear in the other, and made a body without frontmatter trim in only one
 * of them. This module is pure and owns that syntax so both callers agree.
 */
export interface ParsedFrontmatter {
    meta: Record<string, unknown>;
    body: string;
}
/** Parse a scalar or an inline `[a, "b"]` list from one frontmatter value. */
export declare function parseScalar(value: string): string | string[];
/** Parse YAML-shaped template frontmatter; body is always trimmed. */
export declare function parseFrontmatter(text: unknown): ParsedFrontmatter;
