/**
 * Credential tab service: write-only secrets behind the settings page.
 *
 * The settings card cannot call a host tool, so the "credentials" tab talks to
 * these routes instead. A value goes to the host credentials service (the same
 * encrypted record store `dti_secret_set` writes) and never comes back out: a
 * read answers `configured` plus a mask, exactly like `dti_secret_status`.
 *
 * Why a tab instead of environment variables: an anonymous collector shares the
 * 60-requests-per-hour ceiling of the whole egress IP, which is what turned every
 * GitHub call into 403. Encrypted storage keeps the token out of argv, out of
 * logs and out of the workspace.
 */
import { ERROR_CODES } from '../contract.js';
import { PageError } from '../errors.js';
/**
 * Every credential this plugin resolves on its own.
 *
 * Deliberately one row: Feishu (IM plugin state), AnySearch/Wind/Fuyao (CapGen)
 * and the CX MCP header belong to the plugins that own them, so listing them
 * here would invite the page to overwrite another plugin's secret.
 */
export const CREDENTIAL_FIELDS = Object.freeze([
    { ref: 'GITHUB_TOKEN', label: 'GitHub access token', purpose: 'runs the GitHub releases collector (5000 req/h instead of 60)', optional: true },
]);
/** The ref the requested row names, or a 400 when the page asked for a stranger. */
function fieldOf(raw) {
    const wanted = String(raw ?? '').trim();
    if (wanted === '') {
        throw new PageError(ERROR_CODES.invalidRequest, 'ref_required', { status: 400, reason: 'ref_required' });
    }
    const found = CREDENTIAL_FIELDS.find(row => row.ref === wanted);
    if (found === undefined) {
        throw new PageError(ERROR_CODES.invalidRequest, 'unknown_credential', { status: 400, reason: 'unknown_credential' });
    }
    return found;
}
/**
 * Validate a secret before it is stored.
 *
 * Same bounds as `dti_secret_set` (8-256, no whitespace): a pasted token often
 * carries a trailing newline, and storing that would fail later at request time
 * where the cause is much harder to read.
 */
function valueOf(raw) {
    const value = String(raw ?? '').trim();
    if (value.length < 8 || value.length > 256 || /\s/.test(value)) {
        throw new PageError(ERROR_CODES.invalidRequest, 'invalid_secret', { status: 400, reason: 'invalid_secret' });
    }
    return value;
}
/** The host credentials service, or a 503 when this profile has none. */
function serviceOf(ctx) {
    const service = ctx.getCredentials();
    if (service === undefined) {
        throw new PageError(ERROR_CODES.actionFailed, 'credentials_unavailable', { status: 503, reason: 'credentials_unavailable' });
    }
    return service;
}
/** One row as the page renders it: status and mask only, never the value. */
async function rowOf(ctx, field) {
    const service = ctx.getCredentials();
    if (service === undefined) {
        return { ref: field.ref, purpose: field.purpose, optional: field.optional, configured: false, writable: false, mask: '' };
    }
    let info = {};
    try {
        info = (await service.describe(field.ref) || {});
    }
    catch {
        info = {};
    }
    return {
        ref: field.ref,
        purpose: field.purpose,
        optional: field.optional,
        configured: info.configured === true,
        writable: info.writable !== false,
        mask: String(info.masked ?? info.mask ?? ''),
    };
}
export function createCredentialHandlers(ctx) {
    return {
        'credentials.list': async (request) => {
            const rows = [];
            for (const field of CREDENTIAL_FIELDS)
                rows.push(await rowOf(ctx, field));
            request.json(200, { ok: true, rows });
        },
        'credentials.set': async (request) => {
            const body = await request.body();
            const field = fieldOf(body.ref);
            const value = valueOf(body.value);
            const service = serviceOf(ctx);
            await service.set(field.ref, value);
            request.json(200, { ok: true, row: await rowOf(ctx, field) });
        },
        'credentials.clear': async (request) => {
            const body = await request.body();
            const field = fieldOf(body.ref);
            const service = serviceOf(ctx);
            await service.unset(field.ref);
            request.json(200, { ok: true, row: await rowOf(ctx, field) });
        },
    };
}
