/**
 * Shared contracts for DTi's source (data-source) tool system — Phase 1.
 *
 * These types are the single source of truth for the later gateway and page
 * layers. The gateway, adapters and console are not wired yet.
 */
export const SOURCE_ACTIONS = ['search', 'fetch', 'latest'];
/** Every non-skip call/adapter error, plus gateway rejections. */
export const SOURCE_ERROR_KINDS = [
    'unknown_source', 'role_unknown', 'action_not_allowed', 'invalid_args',
    'disabled', 'role_not_granted', 'capability_denied', 'credential_missing',
    'budget_exhausted', 'temporarily_blocked',
    'rate_limited', 'auth', 'quota', 'blocked', 'timeout', 'network',
    'bad_response', 'config', 'not_found', 'unknown',
];
