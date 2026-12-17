/**
 * Typed error codes for the DTi Intel plugin.
 *
 * Callers (and the agent itself) need to branch on WHY something failed, not
 * parse an English sentence. Three classes cover every failure this plugin has:
 *   INVALID_INPUT   - the caller passed something the plugin refuses
 *   NOT_CONFIGURED  - a required setting or credential is missing
 *   UPSTREAM        - the host service (schedule / credentials) failed
 */
export declare const ErrorCode: {
    readonly INVALID_INPUT: "INVALID_INPUT";
    readonly NOT_CONFIGURED: "NOT_CONFIGURED";
    readonly UPSTREAM: "UPSTREAM";
};
/** The error every DTI module throws; `code` is one of `ErrorCode`. */
export declare class DtiError extends Error {
    code: string;
    detail?: unknown;
    constructor(code: string, message: string, detail?: unknown);
}
/** A dispatch failure before a Session exists is safe for the scheduler to retry. */
export type DispatchPhase = 'prepare';
/**
 * Mark where a run failed. The scheduler must never guess retryability from an
 * error message: only a `prepare` failure happened before a Session existed.
 */
export declare function markDispatchPhase<T>(error: T, phase: DispatchPhase): T;
export declare function dispatchPhaseOf(error: unknown): DispatchPhase | undefined;
export declare function invalidInput(message: string, detail?: unknown): DtiError;
export declare function notConfigured(message: string, detail?: unknown): DtiError;
export declare function upstream(message: string, detail?: unknown): DtiError;
/** Wrap a host-service call so its failures carry the UPSTREAM code. */
export declare function guardUpstream<T>(label: string, run: () => T | Promise<T>): Promise<T>;
