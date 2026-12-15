/** One parsed role line from a template frontmatter block. */
export interface TemplateRole {
    id: string;
    wave: number;
    output?: string;
    prompt?: string;
}
/** A loaded template, as consumed by the automation tools. */
export interface Template {
    id: string;
    /** Shipped revision. A bump lets existing tasks tell a stale definition from a current one. */
    version: number;
    title: string;
    description: string;
    cadence: string;
    time: string;
    timezone: string;
    weekdays: number[];
    /** Monthly templates only: which day to fire on. Absent means the 1st. */
    dayOfMonth: number | 'last' | undefined;
    category: string;
    /** Domain this template belongs to (digital-twin / policy / tech / health). */
    domain: string;
    output: string;
    roles: TemplateRole[];
    variables: string[];
    /**
     * The authored order: what this task must produce, in the author's words.
     * Kept apart from `body`, which is plugin-owned execution scaffolding the
     * runner emits itself (run header, run_id, wave plan). Folding the body into
     * the order duplicated the whole prompt and put a run transcript where the
     * user's own instruction belongs.
     */
    instruction: string;
    body: string;
}
export interface TemplateArgs {
    date?: string;
    runId?: string;
    week?: string;
    month?: string;
    workspaceRoot?: string;
}
export interface TemplateConfig {
    /**
     * Workspace a preview is rendered against. A preview is a sample, so it names
     * the caller's own workspace; nothing is stored from it.
     */
    workspaceRoot: string;
}
export interface TemplateDefaults {
    date: string;
    runId: string;
    week: string;
    month: string;
    workspaceRoot: string;
    reportRoot: string;
}
interface ParsedFrontmatter {
    meta: Record<string, unknown>;
    body: string;
}
export declare function parseScalar(value: string): string | string[];
export declare function parseFrontmatter(text: string): ParsedFrontmatter;
export declare function loadTemplates(dir: string): Promise<Template[]>;
export declare function renderTemplate(template: Template, vars: Record<string, string>): string;
export declare function unresolvedVars(text: string): string[];
export declare function defaultVars(_template: Template, args: TemplateArgs, config: TemplateConfig): TemplateDefaults;
export {};
