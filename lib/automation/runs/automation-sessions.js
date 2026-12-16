/**
 * Registry of sessions that belong to an automation run.
 *
 * The unattended guard has to know whether the session behind a tool call is a
 * scheduled run or a person chatting; role identity is not enough because the
 * lead of a run is an ordinary preset. The runner registers every session it
 * creates (main plus children) here, and clears them when the run settles.
 *
 * Ids are normalised once so `session-abc` and `abc` cannot disagree.
 */
const ACTIVE = new Set();
/** Strip the host's `session-` prefix; any other form is kept verbatim. */
function keyOf(value) {
    return String(value ?? '').trim().replace(/^session-/, '');
}
/** Mark one session as belonging to a live automation run. */
export function markAutomationSession(value) {
    const key = keyOf(value);
    if (key)
        ACTIVE.add(key);
    return key;
}
/** Forget one session, once its run has settled. */
export function unmarkAutomationSession(value) {
    const key = keyOf(value);
    if (key)
        ACTIVE.delete(key);
}
/** Whether this session belongs to a live automation run. */
export function hasAutomationSession(value) {
    const key = keyOf(value);
    return key !== '' && ACTIVE.has(key);
}
/** Drop every registration; used when the plugin unloads. */
export function clearAutomationSessions() {
    ACTIVE.clear();
}
