/**
 * Field derivation for "add this template as a task".
 *
 * The add flow is an entry point, not a form: the browser sends whatever the
 * user edited while the template was dormant, and every absent field has to
 * fall back to the template's own value. Keeping that precedence here — out of
 * the route handler — makes each rule testable and keeps the handler to
 * orchestration.
 */
import { CATEGORIES as TASK_CATEGORIES } from '../../automation/tasks/task-model.js';
function text(value) {
    return typeof value === 'string' ? value.trim() : '';
}
/** The schedule kind a resolved timing block describes. */
export function timingKindOf(timing) {
    if (timing === null || typeof timing !== 'object')
        return '';
    const kind = String(timing.kind || '');
    // A cron rule can only express a monthly day in this product.
    return kind === 'cron' ? 'monthly' : kind;
}
/**
 * The order to run. The browser's edit wins; otherwise the authored order, the
 * prompt, then the summary — never an empty string.
 */
export function instructionFor(template, override) {
    return text(override?.instruction)
        || text(template.instruction)
        || text(template.prompt)
        || text(template.summary) || text(template.title);
}
/** The display title, defaulting to the template's own. */
export function titleFor(template, override) {
    return text(override?.title) || text(template.title);
}
/**
 * The short description. An explicit empty string is an override (the user
 * cleared it); only an absent field falls back to the template summary.
 */
export function descriptionFor(template, override) {
    if (override?.description !== undefined)
        return text(override.description).slice(0, 500);
    return text(template.summary).slice(0, 500);
}
/**
 * The DTI category code. The browser override wins; otherwise the template's
 * own `category` (already normalized to a whitelisted key by the catalog)
 * beats the cadence, so a daily-scheduled monitor or newspaper template keeps
 * its class. Cadence and the resolved timing are the final fallbacks.
 */
export function categoryFor(template, override, timingKind) {
    const candidates = [override?.category, template.category, template.cadence, timingKind];
    for (const candidate of candidates) {
        const value = text(candidate);
        if (TASK_CATEGORIES.includes(value))
            return value;
    }
    return 'daily';
}
/**
 * Which workspace the new task runs in.
 *
 * The add button sends no workspace at all, so an untouched template has to
 * land in the configured default. But a workspace the user picked on the
 * template's own config page is a real decision and must survive the add —
 * reading only the request dropped it on every activation.
 */
export function resolveWorkspace(input) {
    const workspace = text(input.requested) || text(input.stored) || text(input.fallback);
    if (workspace === '')
        return { workspace: '', workspaceTitle: '' };
    if (text(input.requested) !== '') {
        return { workspace, workspaceTitle: text(input.requestedTitle) || input.titleOf(workspace) };
    }
    if (text(input.stored) !== '') {
        return { workspace, workspaceTitle: text(input.storedTitle) || input.titleOf(workspace) };
    }
    return { workspace, workspaceTitle: input.titleOf(workspace) };
}
