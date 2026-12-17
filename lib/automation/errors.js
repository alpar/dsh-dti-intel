import { messageOf } from '../shared/guards.js';
/**
 * Typed error codes for the DTi Intel plugin.
 *
 * Callers (and the agent itself) need to branch on WHY something failed, not
 * parse an English sentence. Three classes cover every failure this plugin has:
 *   INVALID_INPUT   - the caller passed something the plugin refuses
 *   NOT_CONFIGURED  - a required setting or credential is missing
 *   UPSTREAM        - the host service (schedule / credentials) failed
 */
export const ErrorCode = {
    INVALID_INPUT: 'INVALID_INPUT',
    NOT_CONFIGURED: 'NOT_CONFIGURED',
    UPSTREAM: 'UPSTREAM',
};
/** The error every DTI module throws; `code` is one of `ErrorCode`. */
export class DtiError extends Error {
    code;
    detail;
    constructor(code, message, detail) {
        super(message);
        this.name = 'DtiError';
        this.code = code;
        if (detail !== undefined)
            this.detail = detail;
    }
}
const DISPATCH_PHASE = Symbol.for('dti.dispatchPhase');
/**
 * Mark where a run failed. The scheduler must never guess retryability from an
 * error message: only a `prepare` failure happened before a Session existed.
 */
export function markDispatchPhase(error, phase) {
    if ((typeof error === 'object' && error !== null) || typeof error === 'function') {
        try {
            Object.defineProperty(error, DISPATCH_PHASE, { value: phase, configurable: true });
        }
        catch { /* frozen object */ }
        return error;
    }
    const wrapped = new DtiError(ErrorCode.UPSTREAM, messageOf(error));
    Object.defineProperty(wrapped, DISPATCH_PHASE, { value: phase });
    return wrapped;
}
export function dispatchPhaseOf(error) {
    if (error === null || (typeof error !== 'object' && typeof error !== 'function'))
        return undefined;
    const phase = error[DISPATCH_PHASE];
    return phase === 'prepare' ? phase : undefined;
}
export function invalidInput(message, detail) {
    return new DtiError(ErrorCode.INVALID_INPUT, message, detail);
}
export function notConfigured(message, detail) {
    return new DtiError(ErrorCode.NOT_CONFIGURED, message, detail);
}
export function upstream(message, detail) {
    return new DtiError(ErrorCode.UPSTREAM, message, detail);
}
/** Wrap a host-service call so its failures carry the UPSTREAM code. */
export async function guardUpstream(label, run) {
    try {
        return await run();
    }
    catch (error) {
        if (error instanceof DtiError)
            throw error;
        throw upstream(label + ' failed: ' + messageOf(error));
    }
}
