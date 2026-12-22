/**
 * Single source of truth for the page host contract: route paths, body limits,
 * paging clamps and error codes. The route table, services and tests import
 * from here so a path or limit can never drift between the two halves.
 */
/** Sidebar row id, shared with the browser half. */
export const PANEL_ID = 'dti-daily';
/** Plugin entry name. */
export const PLUGIN_NAME = 'dti-daily-page';
/** URL prefix the browser half fetches; drift = the page never loads (test pins both). */
export const PAGE_ROUTE = '/dti-page';
/** Request body cap. Refused before buffering so a huge body cannot exhaust memory. */
export const MAX_BODY_BYTES = 64 * 1024;
/** All machine-readable error codes the page host may return. */
export const ERROR_CODES = {
    unauthorized: 'unauthorized',
    forbidden: 'forbidden',
    methodNotAllowed: 'method_not_allowed',
    badRequest: 'bad_request',
    invalidJson: 'invalid_json',
    bodyTooLarge: 'body_too_large',
    notFound: 'not_found',
    invalidRequest: 'invalid_request',
    readFailed: 'read_failed',
    reportNotFound: 'report_not_found',
    runNotFound: 'run_not_found',
    taskNotFound: 'task_not_found',
    templateNotFound: 'template_not_found',
    templateHasNoTiming: 'template_has_no_timing',
    cancelUnavailable: 'cancel_unavailable',
    cancelFailed: 'cancel_failed',
    /** The run holds no live turn: nothing was cancelled, and nothing is wrong. */
    cancelNotRunning: 'cancel_not_running',
    patchFailed: 'patch_failed',
    saveFailed: 'save_failed',
    createFailed: 'create_failed',
    copyFailed: 'copy_failed',
    hibernateFailed: 'hibernate_failed',
    syncFailed: 'sync_failed',
    unknownAction: 'unknown_action',
    actionFailed: 'action_failed',
    templateCreateFailed: 'template_create_failed',
    invalidSecret: 'invalid_secret',
    credentialsUnavailable: 'credentials_unavailable',
};
/** Default HTTP status for each error code. Callers may override when a code maps contextually. */
export const ERROR_STATUS = {
    [ERROR_CODES.unauthorized]: 401,
    [ERROR_CODES.forbidden]: 403,
    [ERROR_CODES.methodNotAllowed]: 405,
    [ERROR_CODES.badRequest]: 400,
    [ERROR_CODES.invalidJson]: 400,
    [ERROR_CODES.bodyTooLarge]: 413,
    [ERROR_CODES.notFound]: 404,
    [ERROR_CODES.invalidRequest]: 400,
    [ERROR_CODES.readFailed]: 500,
    [ERROR_CODES.reportNotFound]: 404,
    [ERROR_CODES.runNotFound]: 404,
    [ERROR_CODES.taskNotFound]: 404,
    [ERROR_CODES.templateNotFound]: 404,
    [ERROR_CODES.templateHasNoTiming]: 422,
    [ERROR_CODES.cancelUnavailable]: 503,
    [ERROR_CODES.cancelFailed]: 422,
    [ERROR_CODES.cancelNotRunning]: 409,
    [ERROR_CODES.patchFailed]: 400,
    [ERROR_CODES.saveFailed]: 422,
    [ERROR_CODES.createFailed]: 422,
    [ERROR_CODES.copyFailed]: 422,
    [ERROR_CODES.hibernateFailed]: 422,
    [ERROR_CODES.syncFailed]: 422,
    [ERROR_CODES.unknownAction]: 400,
    [ERROR_CODES.actionFailed]: 422,
    [ERROR_CODES.templateCreateFailed]: 422,
    [ERROR_CODES.invalidSecret]: 400,
    [ERROR_CODES.credentialsUnavailable]: 503,
};
/**
 * Status for an error raised by the task service.
 *
 * The service speaks in its own codes (`NOT_FOUND`, `INVALID_ORIGIN`, ...) that
 * are not part of the page contract. Mapping them here — instead of a ternary
 * at each call site — keeps an unmapped code from leaking to the client, which
 * is what happened with `INVALID_ORIGIN`: it reached the browser untranslated.
 */
export function statusForServiceError(code) {
    switch (code) {
        case 'NOT_FOUND': return 404;
        case 'INVALID_INPUT': return 400;
        case 'INVALID_ORIGIN': return 409;
        case 'UPSTREAM': return 503;
        case 'NOT_CONFIGURED': return 503;
        default: return 422;
    }
}
/** The contract code a client should see for a service error. */
export function codeForServiceError(code) {
    switch (code) {
        case 'NOT_FOUND': return ERROR_CODES.notFound;
        case 'INVALID_INPUT': return ERROR_CODES.badRequest;
        case 'INVALID_ORIGIN': return ERROR_CODES.invalidRequest;
        case 'UPSTREAM':
        case 'NOT_CONFIGURED': return ERROR_CODES.cancelUnavailable;
        default: return ERROR_CODES.actionFailed;
    }
}
