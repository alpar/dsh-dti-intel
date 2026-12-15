/** A locale tree: nested plain objects whose leaves are strings. */
export type LocaleTable = {
    [key: string]: string | LocaleTable;
};
export type LocaleCode = 'zh' | 'en';
export declare const LOCALES: Record<LocaleCode, LocaleTable>;
export declare const DEFAULT_LOCALE: LocaleCode;
export declare function translate(locale: unknown, key: unknown, vars?: Record<string, unknown>): string;
/** Build a translator bound to one locale. */
export declare function translator(locale: unknown): (key: unknown, vars?: Record<string, unknown>) => string;
export declare function resolveLocale(candidate: unknown): string;
