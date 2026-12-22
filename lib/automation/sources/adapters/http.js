/**
 * SSRF-safe HTTP text fetch for source adapters (Phase 3).
 *
 * Every URL (including each redirect target) is validated: https only,
 * hostname inside the source's allowedHosts, and its resolved addresses are
 * public (private / loopback / link-local / CGNAT are refused). Redirects are
 * followed manually for at most 3 hops.
 */
import { lookup as dnsLookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { Readable } from 'node:stream';
export function hostAllowed(hostname, allowedHosts) {
    // '*' is the webfetch source's deliberate "any public host" gate; the
    // https-only and DNS/private-address checks in checkHost still apply.
    if (allowedHosts.includes('*'))
        return true;
    const host = hostname.toLowerCase().replace(/\.$/, '');
    for (const a of allowedHosts) {
        const allowed = a.toLowerCase().replace(/\.$/, '');
        if (allowed.length === 0)
            continue;
        if (host === allowed)
            return true;
        if (host.endsWith('.' + allowed))
            return true;
    }
    return false;
}
function isPrivateV4(address) {
    const p = address.split('.').map(Number);
    if (p.length !== 4 || p.some(n => !Number.isInteger(n) || n < 0 || n > 255))
        return true;
    if (p[0] === 10 || p[0] === 127 || p[0] === 0)
        return true;
    if (p[0] === 169 && p[1] === 254)
        return true;
    if (p[0] === 192 && p[1] === 168)
        return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31)
        return true;
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
        return true;
    return false;
}
export function isPrivateAddress(address) {
    const a = address.trim().toLowerCase().replace(/^\[|\]$/g, '');
    if (a.length === 0)
        return true;
    if (a === 'localhost' || a.endsWith('.local') || a.endsWith('.internal'))
        return true;
    if (isIP(a) === 4)
        return isPrivateV4(a);
    if (isIP(a) === 6) {
        if (a === '::' || a === '::1')
            return true;
        if (a.startsWith('fc') || a.startsWith('fd') || a.startsWith('fe80'))
            return true;
        if (a.startsWith('::ffff:'))
            return isPrivateV4(a.slice(7));
        return false;
    }
    return false;
}
async function defaultLookup(hostname) {
    const rows = await dnsLookup(hostname, { all: true });
    return rows.map(r => r.address);
}
async function checkHost(url, allowedHosts, lookupHost, allowHttp = false) {
    const hostname = url.hostname.replace(/^\[|\]$/g, '');
    const protocolOk = url.protocol === 'https:' || (allowHttp && url.protocol === 'http:');
    if (!protocolOk)
        return { ok: false, kind: 'blocked', message: allowHttp ? 'only http(s) URLs are allowed' : 'only https URLs are allowed' };
    if (!hostAllowed(hostname, allowedHosts))
        return { ok: false, kind: 'blocked', message: 'host not in allowedHosts: ' + hostname };
    if (isPrivateAddress(hostname))
        return { ok: false, kind: 'blocked', message: 'private/loopback host: ' + hostname };
    if (isIP(hostname) !== 0)
        return { ok: true, address: hostname };
    {
        try {
            const addresses = await lookupHost(hostname);
            if (addresses.length === 0)
                return { ok: false, kind: 'network', message: 'DNS returned no address: ' + hostname };
            if (addresses.some(a => isPrivateAddress(a)))
                return { ok: false, kind: 'blocked', message: 'DNS resolved to a private address: ' + hostname };
            return { ok: true, address: addresses[0] };
        }
        catch {
            return { ok: false, kind: 'network', message: 'DNS lookup failed: ' + hostname };
        }
    }
}
function pinnedFetch(url, address, init) {
    return new Promise((resolve, reject) => {
        const controllerSignal = init.signal;
        let settled = false;
        const headers = init.headers instanceof Headers
            ? Object.fromEntries(init.headers.entries())
            : { ...(init.headers ?? {}) };
        const method = init.method ?? 'GET';
        const body = typeof init.body === 'string' ? init.body : undefined;
        if (body !== undefined && !Object.keys(headers).some(name => name.toLowerCase() === 'content-length')) {
            headers['content-length'] = String(Buffer.byteLength(body));
        }
        // A plain-http entry page must still be pinned to the resolved address, so
        // the transport follows the URL scheme instead of always using TLS.
        const send = url.protocol === 'http:' ? httpRequest : httpsRequest;
        const request = send(url, {
            method,
            headers,
            ...(isIP(url.hostname) === 0 ? { servername: url.hostname } : {}),
            lookup: (_hostname, options, callback) => {
                const family = isIP(address);
                if (options.all === true)
                    callback(null, [{ address, family }]);
                else
                    callback(null, address, family);
            },
        }, response => {
            const responseHeaders = new Headers();
            for (const [name, value] of Object.entries(response.headers)) {
                if (Array.isArray(value))
                    for (const item of value)
                        responseHeaders.append(name, item);
                else if (typeof value === 'string')
                    responseHeaders.set(name, value);
            }
            const status = response.statusCode || 502;
            const body = [204, 205, 304].includes(status)
                ? null
                : Readable.toWeb(response);
            resolve(new Response(body, { status, headers: responseHeaders }));
            settled = true;
            response.once('end', cleanup);
            response.once('close', cleanup);
        });
        const abort = () => { request.destroy(new Error('request aborted')); };
        const cleanup = () => controllerSignal?.removeEventListener('abort', abort);
        if (controllerSignal?.aborted)
            abort();
        else
            controllerSignal?.addEventListener('abort', abort, { once: true });
        request.once('error', error => {
            cleanup();
            if (!settled)
                reject(error);
        });
        request.end(body);
    });
}
async function readBoundedText(response, maxChars) {
    if (response.body === null || response.body === undefined) {
        const text = await response.text();
        if (text.length > maxChars)
            throw new RangeError('response too large');
        return text;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let bytes = 0;
    let text = '';
    try {
        for (;;) {
            const chunk = await reader.read();
            if (chunk.done)
                break;
            bytes += chunk.value.byteLength;
            // UTF-8 uses at most four bytes per Unicode scalar. Cancel before a
            // hostile response can be fully buffered, then apply the exact char cap.
            if (bytes > maxChars * 4) {
                await reader.cancel();
                throw new RangeError('response too large');
            }
            text += decoder.decode(chunk.value, { stream: true });
            if (text.length > maxChars) {
                await reader.cancel();
                throw new RangeError('response too large');
            }
        }
        text += decoder.decode();
        if (text.length > maxChars)
            throw new RangeError('response too large');
        return text;
    }
    finally {
        reader.releaseLock();
    }
}
export async function fetchText(urlString, options, deps = {}) {
    const fetchImpl = deps.fetchImpl;
    const lookupHost = deps.lookupHost ?? defaultLookup;
    const timeoutMs = options.timeoutMs ?? deps.timeoutMs ?? 10_000;
    const maxChars = options.maxChars ?? deps.maxChars ?? 2_000_000;
    if (options.signal?.aborted === true)
        return { ok: false, kind: 'timeout', message: 'request aborted' };
    let current = urlString;
    for (let hop = 0; hop <= 3; hop += 1) {
        let url;
        try {
            url = new URL(current);
        }
        catch {
            return { ok: false, kind: 'invalid_args', message: 'invalid URL' };
        }
        const allowed = await checkHost(url, options.allowedHosts, lookupHost, options.allowHttp === true);
        if (!allowed.ok)
            return allowed;
        if (options.signal?.aborted === true)
            return { ok: false, kind: 'timeout', message: 'request aborted' };
        const controller = new AbortController();
        let timedOut = false;
        let externallyAborted = false;
        const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
        const onAbort = () => { externallyAborted = true; controller.abort(); };
        options.signal?.addEventListener('abort', onAbort, { once: true });
        let response;
        try {
            const init = {
                method: options.method ?? 'GET',
                redirect: 'manual',
                headers: options.headers,
                ...(options.body === undefined ? {} : { body: options.body }),
                signal: controller.signal,
            };
            response = fetchImpl
                ? await fetchImpl(url.toString(), init)
                : await pinnedFetch(url, allowed.address, init);
        }
        catch (error) {
            clearTimeout(timer);
            options.signal?.removeEventListener('abort', onAbort);
            return { ok: false, kind: timedOut || externallyAborted ? 'timeout' : 'network', message: error instanceof Error ? error.message : String(error) };
        }
        if ([301, 302, 303, 307, 308].includes(response.status)) {
            clearTimeout(timer);
            options.signal?.removeEventListener('abort', onAbort);
            const location = response.headers.get('location');
            if (location === null) {
                await response.body?.cancel().catch(() => undefined);
                return { ok: false, kind: 'bad_response', message: 'redirect without location' };
            }
            let nextUrl;
            try {
                nextUrl = new URL(location, url);
            }
            catch {
                await response.body?.cancel().catch(() => undefined);
                return { ok: false, kind: 'invalid_args', message: 'invalid redirect URL' };
            }
            if (nextUrl.origin !== url.origin && options.headers !== undefined)
                options = { ...options, headers: undefined };
            // A redirected POST must not replay its form body to the next location.
            // 303 is explicitly GET; 301/302/307/308 are treated the same here so a
            // source can never post to a URL the caller did not address.
            if ((options.method ?? 'GET') !== 'GET')
                options = { ...options, method: 'GET', body: undefined };
            await response.body?.cancel().catch(() => undefined);
            current = nextUrl.toString();
            continue;
        }
        if (!response.ok) {
            await response.body?.cancel().catch(() => undefined);
            clearTimeout(timer);
            options.signal?.removeEventListener('abort', onAbort);
            // 412/418/451 are how anti-bot walls answer a plain fetch: a retry gets the
            // same refusal, so they are `blocked` rather than the generic
            // `bad_response` (which is retryable and made the check 4x slower).
            const kind = response.status === 429 || response.status === 503
                ? 'rate_limited'
                : response.status === 404
                    ? 'not_found'
                    : response.status === 401 || response.status === 403
                        ? 'auth'
                        : response.status === 412 || response.status === 418 || response.status === 451
                            ? 'blocked'
                            : 'bad_response';
            return { ok: false, kind, message: 'HTTP ' + String(response.status) };
        }
        let text;
        try {
            text = await readBoundedText(response, maxChars);
        }
        catch (error) {
            clearTimeout(timer);
            options.signal?.removeEventListener('abort', onAbort);
            if (error instanceof RangeError)
                return { ok: false, kind: 'bad_response', message: 'response too large' };
            return { ok: false, kind: timedOut || externallyAborted ? 'timeout' : 'network', message: error instanceof Error ? error.message : String(error) };
        }
        clearTimeout(timer);
        options.signal?.removeEventListener('abort', onAbort);
        const hs = response.headers;
        const setCookie = typeof hs.getSetCookie === 'function' ? hs.getSetCookie() : undefined;
        return { ok: true, text, status: response.status, url: current, ...(setCookie === undefined ? {} : { setCookie }) };
    }
    return { ok: false, kind: 'bad_response', message: 'too many redirects' };
}
