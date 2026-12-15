/**
 * Field derivation for "add this template as a task".
 *
 * The add flow is an entry point, not a form: the browser sends whatever the
 * user edited while the template was dormant, and every absent field has to
 * fall back to the template's own value. Keeping that precedence here — out of
 * the route handler — makes each rule testable and keeps the handler to
 * orchestration.
 */
/** A template row as the catalog exposes it. */
export interface TemplateRowLike {
    id?: unknown;
    title?: unknown;
    summary?: unknown;
    instruction?: unknown;
    prompt?: unknown;
    cadence?: unknown;
    timeZone?: unknown;
}
/** What the browser may override when adding a template. */
export interface AddOverrideLike {
    title?: unknown;
    description?: unknown;
    instruction?: unknown;
    category?: unknown;
    workspace?: unknown;
    workspaceTitle?: unknown;
}
/** The schedule kind a resolved timing block describes. */
export declare function timingKindOf(timing: unknown): string;
/**
 * The order to run. The browser's edit wins; otherwise the authored order, the
 * prompt, then the summary — never an empty string.
 */
export declare function instructionFor(template: TemplateRowLike, override?: AddOverrideLike): string;
/** The display title, defaulting to the template's own. */
export declare function titleFor(template: TemplateRowLike, override?: AddOverrideLike): string;
/**
 * The short description. An explicit empty string is an override (the user
 * cleared it); only an absent field falls back to the template summary.
 */
export declare function descriptionFor(template: TemplateRowLike, override?: AddOverrideLike): string;
/**
 * The DTI category code. `template.category` is a frontmatter display label,
 * not a code, so the cadence and the resolved timing are the safe sources.
 */
export declare function categoryFor(template: TemplateRowLike, override: AddOverrideLike | undefined, timingKind: string): string;
/** Inputs the workspace resolution needs from the host. */
export interface WorkspaceResolutionInput {
    /** What the browser sent, when it sent one. */
    requested: string;
    /** What the created row already carries (the template's own choice). */
    stored: string;
    /** The profile default. */
    fallback: string;
    /** Resolves a workspace id to its display title. */
    titleOf: (id: string) => string;
    /** A title the browser sent alongside the id. */
    requestedTitle?: string;
    /** A title already stored on the row. */
    storedTitle?: string;
}
/**
 * Which workspace the new task runs in.
 *
 * The add button sends no workspace at all, so an untouched template has to
 * land in the configured default. But a workspace the user picked on the
 * template's own config page is a real decision and must survive the add —
 * reading only the request dropped it on every activation.
 */
export declare function resolveWorkspace(input: WorkspaceResolutionInput): {
    workspace: string;
    workspaceTitle: string;
};
