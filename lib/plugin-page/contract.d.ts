/**
 * Single source of truth for the page host contract: route paths, body limits,
 * paging clamps and error codes. The route table, services and tests import
 * from here so a path or limit can never drift between the two halves.
 */
/** Sidebar row id, shared with the browser half. */
export declare const PANEL_ID = "dti-daily";
/** Plugin entry name. */
export declare const PLUGIN_NAME = "dti-daily-page";
/** URL prefix the browser half fetches; drift = the page never loads (test pins both). */
export declare const PAGE_ROUTE = "/dti-page";
/** Request body cap. Refused before buffering so a huge body cannot exhaust memory. */
export declare const MAX_BODY_BYTES: number;
/** All machine-readable error codes the page host may return. */
export declare const ERROR_CODES: {
    readonly unauthorized: "unauthorized";
    readonly forbidden: "forbidden";
    readonly methodNotAllowed: "method_not_allowed";
    readonly badRequest: "bad_request";
    readonly invalidJson: "invalid_json";
    readonly bodyTooLarge: "body_too_large";
    readonly notFound: "not_found";
    readonly invalidRequest: "invalid_request";
    readonly readFailed: "read_failed";
    readonly reportNotFound: "report_not_found";
    readonly runNotFound: "run_not_found";
    readonly taskNotFound: "task_not_found";
    readonly templateNotFound: "template_not_found";
    readonly templateHasNoTiming: "template_has_no_timing";
    readonly cancelUnavailable: "cancel_unavailable";
    readonly cancelFailed: "cancel_failed";
    /** The run holds no live turn: nothing was cancelled, and nothing is wrong. */
    readonly cancelNotRunning: "cancel_not_running";
    readonly patchFailed: "patch_failed";
    readonly saveFailed: "save_failed";
    readonly createFailed: "create_failed";
    readonly copyFailed: "copy_failed";
    readonly hibernateFailed: "hibernate_failed";
    readonly syncFailed: "sync_failed";
    readonly unknownAction: "unknown_action";
    readonly actionFailed: "action_failed";
    readonly templateCreateFailed: "template_create_failed";
    readonly invalidSecret: "invalid_secret";
    readonly credentialsUnavailable: "credentials_unavailable";
};
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
/** Default HTTP status for each error code. Callers may override when a code maps contextually. */
export declare const ERROR_STATUS: Readonly<Record<string, number>>;
/**
 * Status for an error raised by the task service.
 *
 * The service speaks in its own codes (`NOT_FOUND`, `INVALID_ORIGIN`, ...) that
 * are not part of the page contract. Mapping them here — instead of a ternary
 * at each call site — keeps an unmapped code from leaking to the client, which
 * is what happened with `INVALID_ORIGIN`: it reached the browser untranslated.
 */
export declare function statusForServiceError(code: string | undefined): number;
/** The contract code a client should see for a service error. */
export declare function codeForServiceError(code: string | undefined): string;
