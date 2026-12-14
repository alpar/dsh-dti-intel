/** The timing union the host schedule service accepts. */
export interface TemplateTiming {
    kind: string;
    [key: string]: unknown;
}
/** Frontmatter/JSON template metadata. Values stay unknown until narrowed. */
export interface TemplateMeta {
    id?: unknown;
    title?: unknown;
    summary?: unknown;
    category?: unknown;
    trigger?: unknown;
    timeZone?: unknown;
    timezone?: unknown;
    prompt?: unknown;
    builtin?: unknown;
    cadence?: unknown;
    time?: unknown;
    weekdays?: unknown;
    dayOfMonth?: unknown;
    output?: unknown;
    variables?: unknown;
    instruction?: unknown;
    version?: unknown;
    description?: unknown;
    timing?: unknown;
    [key: string]: unknown;
}
export interface TemplateRow {
    id: string;
    version?: number;
    title: string;
    summary: string;
    category: string;
    trigger: string;
    timeZone: string;
    prompt?: string;
    builtin: boolean;
    cadence?: string;
    time?: string;
    weekdays?: number[];
    dayOfMonth?: number | 'last';
    output?: string;
    variables?: string[];
    instruction?: string;
    body?: string;
    source?: string;
    timing: TemplateTiming;
}
export interface ParsedFrontmatter {
    meta: TemplateMeta;
    body: string;
}
/**
 * CapGen template order: daily -> weekly -> monthly -> once, then title.
 * Used by both the JSON and markdown template lists so the UI order is stable.
 */
export declare function compareTemplates(a: TemplateRow | null | undefined, b: TemplateRow | null | undefined): number;
/**
 * Templates are plain JSON files under <root>/templates. A template is only
 * offered when it parses and declares a title and a prompt.
 */
export declare function listTemplates(templateRoot: string): TemplateRow[];
/**
 * Turn a template into the timing union the schedule service accepts.
 * Templates written by hand carry a human "trigger" line, so the clock and the
 * weekday set are parsed back out of it instead of being retyped. Returns null
 * when nothing usable can be derived: the caller then hides the add button
 * rather than sending a rule the host will reject.
 */
/** Read the day-of-month back out of a resolved timing, so a row can carry it. */
export declare function timingDayOfMonth(timing: unknown): number | 'last' | undefined;
export declare function templateTiming(parsed: unknown, fallbackZone?: string): TemplateTiming;
/**
 * "每月1日 09:00" and "每月 15 号" both name a day of month. Returns null when
 * the text is not monthly, so the weekday and daily paths stay unaffected.
 */
export declare function dayOfMonthFromTrigger(trigger: unknown): number | null;
/** "每周一、周三" and "每周一,周三" both yield [1, 3]; "每天" yields []. */
export declare function weekdaysFromTrigger(trigger: unknown): number[];
/** Clamp a structured timing to the two shapes this page can edit. */
export declare function normalizeTiming(timing: unknown, fallbackZone?: string): TemplateTiming;
/** Host stores "HH:mm:ss.SSS"; a bare "HH:mm" would be rejected. */
export declare function normalizeClock(value: unknown): string;
/**
 * Markdown templates carry frontmatter (cadence, output, variables)
 * and a body with {{placeholders}}. They are the richer source, so they win over
 * a JSON template with the same id.
 */
export declare function listMarkdownTemplates(dir: string): TemplateRow[];
/**
 * The task-category key a template row carries.
 *
 * Frontmatter may state a category outright; otherwise the cadence is the key.
 * Anything outside the task model's whitelist resolves to 'daily', so the row
 * and the resolved task agree instead of the task silently becoming 'research'.
 */
export declare function taskCategoryKey(category: unknown, cadence: unknown): string;
/** Human trigger line rebuilt from cadence fields, never hand-written. */
export declare function describeCadence(meta: TemplateMeta | null | undefined): string;
/** Minimal frontmatter reader: key: value, and [a, b] lists. */
export declare function parseFrontmatter(text: unknown): ParsedFrontmatter;
/** Placeholders still present after rendering. */
export declare function unresolvedPlaceholders(text: unknown): string[];
