/**
 * Error-text handling, in the one place that decides what a failure message may
 * carry across a boundary.
 *
 * Three surfaces handle failure text and they are NOT the same job, which is why
 * this module does not try to unify them into one function:
 *
 *  1. `sanitizeRunMessage` — text crossing the STORAGE boundary, into a run row
 *     that outlives the process. Redacts credentials, control bytes and host
 *     paths, then compacts and caps. Lives here.
 *  2. `digestLongMessage` — compaction only, no redaction. Used by (1) and
 *     re-exported here because it is part of the same concern.
 *  3. `errorResponse` in `plugin-page/errors.ts` — a thrown error turned into an
 *     HTTP body, rendered in the user's own browser on the same machine. It is
 *     deliberately NOT redacted and NOT routed through here: redacting it would
 *     hide the user's own mistyped path from the user, which is the opposite of
 *     helpful. A test pins that it stays unredacted.
 *
 * Order is semantics, not style: redact BEFORE compacting (see
 * `sanitizeRunMessage`). Compacting first would hand the digest already-split
 * lines, and `HOST_PATH_PATTERN` could miss a path that spans them.
 */
/** How much of a failure message is kept; CapGen keeps 2000, so long stack traces survive. */
export const MAX_ERROR_MESSAGE_CHARS = 2000;
/** Bodies longer than this are compacted instead of stored whole. */
export const ERROR_DIGEST_TRIGGER = 400;
const ERROR_DIGEST_CHARS = 1200;
const ERROR_SIGNAL_LINE_MAX = 200;
const ERROR_SIGNAL_MAX_LINES = 8;
const ERROR_TAIL_MAX_LINES = 5;
const SECRET_PATTERNS = [
    /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi,
    /\bsk-[A-Za-z0-9_-]{8,}/g,
    // A bare long token is only redacted when it looks like a key (mixed case and
    // digits); a plain run of one character is more likely test text or padding.
    // Do NOT widen this to "any 32+ characters": run records legitimately contain
    // base64 fixtures and long hashed file names, and redacting those would make
    // the records unreadable while catching nothing.
    /\b(?=[A-Za-z0-9_-]{32,}\b)(?=[^\s]*[A-Z])(?=[^\s]*[a-z])(?=[^\s]*\d)[A-Za-z0-9_-]+\b/g,
];
/**
 * Only an absolute path is redacted, and only up to its last separator: a stack
 * trace keeps its file name and line number, which is the useful part. Matching
 * to end-of-line would swallow the rest of the frame.
 */
const HOST_PATH_PATTERN = /(?:[A-Za-z]:\\|\/(?:Users|home|app|var|tmp|opt)\/)[^\s"'`:()]+[\\/][^\s"'`:()]*/g;
/** A line that carries a failure cause rather than bulk tool output. */
const FAILURE_SIGNAL_LINE = /(\[exit code: [1-9]\d*\]|npm ERR!|\berrno \d+|\b(?:error|traceback|exception|fatal|panic|failed|failure|cannot|could not|unable to|no such file|permission denied|denied)\b|"status"\s*:\s*"(?:fail|failed|error|timeout)"|"error"\s*:\s*"[^"]+"|\b(?:ENOENT|EACCES|ECONNREFUSED|ETIMEDOUT|EAI_AGAIN|ERR_[A-Z_]+)\b|\bHTTP[:/ ]?[1-5]\d\d\b)/i;
function isFailureSignalLine(line) {
    if (line.length === 0)
        return false;
    if (/^[\[\]{}(),:;]+$/.test(line))
        return false;
    if (/"status"\s*:\s*"ok"/i.test(line) && !/"error"\s*:\s*"[^"]+"/i.test(line))
        return false;
    if (/"error"\s*:\s*""/i.test(line))
        return false;
    return FAILURE_SIGNAL_LINE.test(line);
}
function clipSignalLine(line) {
    return line.length > ERROR_SIGNAL_LINE_MAX ? line.slice(0, ERROR_SIGNAL_LINE_MAX - 1) + '\u2026' : line;
}
/**
 * Compact a long failure body to its locating facts. A body with no explicit
 * error line keeps its opening lines so the source still shows.
 *
 * The digest opens with the first failure line itself: the runs page folds it
 * to a single line, so a summary header or a section label there would be the
 * only thing the reader sees. Counts and exit codes stay out for that reason —
 * the exit marker is a failure line already, and the row carries the code.
 */
export function digestLongMessage(text) {
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    const seen = new Set();
    const signals = [];
    for (const line of lines) {
        if (!isFailureSignalLine(line))
            continue;
        const clipped = clipSignalLine(line);
        if (seen.has(clipped))
            continue;
        seen.add(clipped);
        signals.push(clipped);
        if (signals.length >= ERROR_SIGNAL_MAX_LINES)
            break;
    }
    const tail = [];
    for (let i = lines.length - 1; i >= 0 && tail.length < ERROR_TAIL_MAX_LINES; i -= 1) {
        const line = lines[i];
        if (/^[\[\]{}(),:;]+$/.test(line))
            continue;
        if (/"status"\s*:\s*"ok"/i.test(line) || /"error"\s*:\s*""/i.test(line))
            continue;
        const clipped = clipSignalLine(line);
        if (seen.has(clipped))
            continue;
        seen.add(clipped);
        tail.unshift(clipped);
    }
    const out = [];
    if (signals.length > 0) {
        for (const line of signals)
            out.push(line);
    }
    else {
        for (const line of lines) {
            if (/^[\[\]{}(),:;]+$/.test(line))
                continue;
            out.push(clipSignalLine(line));
            if (out.length >= 3)
                break;
        }
    }
    // The tail helps when it holds a crash frame; for a JSON/report dump with an
    // explicit cause the trailing lines are just bulk, so skip them.
    const tailHelps = signals.length === 0 || /(Traceback|\n\s*at\s|\n\s*File\s")/i.test(text);
    if (tailHelps && tail.length > 0) {
        for (const line of tail)
            out.push(line);
    }
    // The transport reason is appended after ' \u2014 ' by the caller; it is short and
    // meaningful, so keep it even when the bulk body is compacted away.
    const reasonAt = text.lastIndexOf(' \u2014 ');
    if (reasonAt >= 0) {
        const reason = clipSignalLine(text.slice(reasonAt + 3).replace(/\s*\n\s*/g, ' ').trim());
        if (reason.length > 0 && !seen.has(reason))
            out.push('\u539f\u56e0\uff1a' + reason);
    }
    let digest = out.join('\n');
    if (digest.length > ERROR_DIGEST_CHARS)
        digest = digest.slice(0, ERROR_DIGEST_CHARS - 1) + '\u2026';
    return digest;
}
/**
 * Strip what must not persist: control bytes, credentials and host paths.
 *
 * Exposed separately from `sanitizeRunMessage` so a caller that only wants
 * redaction (and will do its own compaction, or none) is not forced to inherit
 * the digest. Redaction must run first whenever both happen.
 */
export function sanitizeForStorage(value, options = {}) {
    let text = typeof value === 'string' ? value : String(value ?? '');
    text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    text = text.replace(/\r\n?/g, '\n');
    for (const pattern of SECRET_PATTERNS)
        text = text.replace(pattern, '[redacted]');
    text = text.replace(HOST_PATH_PATTERN, '[path]');
    const trimmed = text.trim();
    const max = Number(options.max);
    if (!Number.isFinite(max) || max <= 0)
        return trimmed;
    return trimmed.length > max ? trimmed.slice(0, max - 3) + '...' : trimmed;
}
/**
 * Error text crossing the storage boundary. Keep the readable cause, drop
 * credentials, control bytes and host paths. A short message tells the reader
 * nothing about what the run actually did, so the cap is generous.
 *
 * Redaction happens BEFORE compaction, on purpose: the digest may split a body
 * into lines, and a host path spanning a split would slip past the path pattern.
 */
export function sanitizeRunMessage(value) {
    const redacted = sanitizeForStorage(value);
    // Compact long tool dumps before the length cap, so the cap never truncates
    // the cause. Short messages (SSRF, one-line errors) pass through untouched.
    let compact = redacted;
    if (redacted.length > ERROR_DIGEST_TRIGGER || /\[exit code: [1-9]\d*\]/.test(redacted)) {
        // Bound the scan first so a multi-megabyte dump does not cost a full pass;
        // the head names the source, the tail holds the crash.
        const scan = redacted.length > 200000
            ? redacted.slice(0, 8000) + '\n…\n' + redacted.slice(-8000)
            : redacted;
        const digest = digestLongMessage(scan);
        if (digest.length < compact.length)
            compact = digest;
    }
    return compact.length > MAX_ERROR_MESSAGE_CHARS
        ? compact.slice(0, MAX_ERROR_MESSAGE_CHARS - 3) + '...'
        : compact;
}
/** The message of any thrown value, without redaction or truncation. */
export function errorMessageOf(value) {
    if (value instanceof Error)
        return value.message;
    if (value !== null && typeof value === 'object' && 'message' in value)
        return String(value.message);
    return String(value ?? '');
}
