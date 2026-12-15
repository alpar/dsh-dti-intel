/**
 * Minimal i18n for the DTi Intel plugin.
 *
 * Two hard rules:
 *   - a missing key returns the key itself, never throws: a typo must not take
 *     the whole tool or card down.
 *   - {placeholder} substitution is literal, so a value containing "$" is safe.
 *
 * The client bundle cannot import this file (it is loaded through the module
 * loader with a fixed factory), so lib/client.js carries a copy of the same
 * lookup logic. test/i18n.test.mjs asserts both produce identical output.
 */
import zh from '../../locale/zh.json' with { type: 'json' };
import en from '../../locale/en.json' with { type: 'json' };
export const LOCALES = { zh, en };
export const DEFAULT_LOCALE = 'zh';
function isLocale(value) {
    return value === 'zh' || value === 'en';
}
function dig(table, path) {
    let node = table;
    for (const part of String(path).split('.')) {
        if (node === null || typeof node !== 'object')
            return undefined;
        node = node[part];
    }
    return node;
}
export function translate(locale, key, vars) {
    const table = isLocale(locale) ? LOCALES[locale] : LOCALES[DEFAULT_LOCALE];
    let text = dig(table, key);
    if (typeof text !== 'string') {
        // Fall back to the default locale before giving up.
        text = dig(LOCALES[DEFAULT_LOCALE], key);
    }
    if (typeof text !== 'string')
        return key;
    if (!vars)
        return text;
    return text.replace(/\{(\w+)\}/g, (whole, name) => {
        const value = vars[name];
        return value === undefined || value === null ? whole : String(value);
    });
}
/** Build a translator bound to one locale. */
export function translator(locale) {
    return (key, vars) => translate(locale, key, vars);
}
export function resolveLocale(candidate) {
    const table = candidate ? LOCALES[String(candidate)] : undefined;
    return table ? String(candidate) : DEFAULT_LOCALE;
}
