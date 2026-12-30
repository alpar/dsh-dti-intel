/**
 * Read the durable turn boundary out of a finished session log.
 *
 * The host writes `turn/end` into the session log, and that is the only durable
 * proof of how a turn ended. A live run reads the same event through the Agent;
 * this module is the after-the-fact path used by startup recovery, for runs
 * whose own finalize step never ran.
 *
 * The log is a concatenation of zstd frames. Node's own decompressor stops after
 * the first frame, so the whole file is decoded with the `zstd` CLI when it is
 * available; without it the caller falls back to "cannot prove".
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { isRecord } from '../../shared/guards.js';
/**
 * The host's session log directory.
 *
 * Resolved from the DSH home directly rather than by walking up from a data
 * root: that inversion assumed one fixed directory depth, so any layout change
 * silently pointed the reader at a directory that does not exist and every
 * recovery fell back to "cannot prove".
 * @param env - environment to read `DSH_HOME` from.
 * @returns the sessions directory, or '' when no home can be determined.
 */
export function sessionsRootFor(env = process.env) {
    const explicit = String(env.DSH_HOME || '').trim();
    const home = explicit.length > 0 ? explicit : join(homedir(), '.dsh');
    return home ? join(home, 'sessions') : '';
}
/**
 * Last `turn/end` reason for one session, or undefined when it cannot be read.
 *
 * Never throws: a recovery helper that fails must leave the run "unknown", not
 * break startup.
 */
export function readLastTurnEndFromLog(sessionsRoot, sessionId) {
    const root = String(sessionsRoot || '').trim();
    const id = String(sessionId || '').trim();
    if (!root || !id)
        return undefined;
    let dirs = [];
    try {
        dirs = readdirSync(root, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .map(entry => entry.name);
    }
    catch {
        return undefined;
    }
    for (const dir of dirs) {
        const file = join(root, dir, id, 'session.v4.jsonl.zstd');
        if (!existsSync(file))
            continue;
        try {
            const out = spawnSync('zstd', ['-dc', file], {
                encoding: 'utf8',
                maxBuffer: 256 * 1024 * 1024,
                timeout: 10_000,
            });
            if (out.status !== 0 || typeof out.stdout !== 'string' || out.stdout.length === 0)
                return undefined;
            let last;
            for (const line of out.stdout.split('\n')) {
                if (!line.includes('turn/end'))
                    continue;
                try {
                    const row = JSON.parse(line);
                    if (row && row.type === 'turn/end')
                        last = row.data?.reason;
                }
                catch { /* one malformed line must not hide the rest */ }
            }
            return last;
        }
        catch {
            return undefined;
        }
    }
    return undefined;
}
/**
 * The report-publish calls a finished session actually made, with the content
 * that was submitted.
 *
 * Used by the after-the-fact image audit: once the bad report has been
 * replaced, the file on disk is sound and the run record would never learn
 * that a truncated version had been published. The session log is the durable
 * evidence of what the tool was called with.
 *
 * Returns [] when the log cannot be read (no zstd, missing file): a repair
 * helper that cannot prove anything must stay silent.
 */
export function readPublishedReportCalls(sessionsRoot, sessionId) {
    const root = String(sessionsRoot || '').trim();
    const id = String(sessionId || '').trim();
    if (!root || !id)
        return [];
    let dirs = [];
    try {
        dirs = readdirSync(root, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .map(entry => entry.name);
    }
    catch {
        return [];
    }
    for (const dir of dirs) {
        const file = join(root, dir, id, 'session.v4.jsonl.zstd');
        if (!existsSync(file))
            continue;
        let stdout = '';
        try {
            const out = spawnSync('zstd', ['-dc', file], {
                encoding: 'utf8',
                maxBuffer: 256 * 1024 * 1024,
                timeout: 10_000,
            });
            if (out.status !== 0 || typeof out.stdout !== 'string' || out.stdout.length === 0)
                return [];
            stdout = out.stdout;
        }
        catch {
            return [];
        }
        const calls = new Map();
        for (const line of stdout.split('\n')) {
            if (!line.includes('dti_report_publish'))
                continue;
            try {
                const row = JSON.parse(line);
                if (row?.type !== 'tool/call' || row.data?.name !== 'dti_report_publish')
                    continue;
                const rawArgs = typeof row.data.arguments === 'string' ? row.data.arguments : undefined;
                if (rawArgs === undefined)
                    continue;
                const args = JSON.parse(rawArgs);
                const content = typeof args.content === 'string' ? args.content : '';
                if (content.length === 0)
                    continue;
                const callId = String(row.data.callId || '');
                calls.set(callId, {
                    callId,
                    name: String(args.name || ''),
                    content,
                    at: typeof row.time === 'number' ? new Date(row.time).toISOString() : '',
                });
            }
            catch { /* one malformed line must not hide the rest */ }
        }
        return [...calls.values()];
    }
    return [];
}
function sourceKindOf(source) {
    return isRecord(source) ? String(source.kind || '') : '';
}
/** A host continuation message (`user/message` or the queued inbox splice). */
function isAutoResumeMessage(row) {
    if (row.type !== 'user/message' && row.type !== 'agent/inbox/spliced')
        return false;
    const data = isRecord(row.data) ? row.data : undefined;
    if (data === undefined)
        return false;
    if (sourceKindOf(data.source) === 'session-auto-resume')
        return true;
    if (Array.isArray(data.inserted)) {
        return data.inserted.some(item => isRecord(item) && sourceKindOf(item.source) === 'session-auto-resume');
    }
    return false;
}
/** A host `retry` message (empty prompt) that continues a failed turn. */
function isRetryMessage(row) {
    if (row.type !== 'user/message' && row.type !== 'agent/inbox/spliced')
        return false;
    const data = isRecord(row.data) ? row.data : undefined;
    if (data === undefined)
        return false;
    if (sourceKindOf(data.source) === 'retry')
        return true;
    if (Array.isArray(data.inserted)) {
        return data.inserted.some(item => isRecord(item) && sourceKindOf(item.source) === 'retry');
    }
    return false;
}
/** The run id a DTI task prompt names on its `运行: <runId>` line. */
function promptRunIds(row) {
    if (row.type !== 'user/message' && row.type !== 'agent/inbox/spliced')
        return [];
    const data = isRecord(row.data) ? row.data : undefined;
    if (data === undefined)
        return [];
    const ids = [];
    const collect = (content) => {
        if (!Array.isArray(content))
            return;
        for (const part of content) {
            if (!isRecord(part) || typeof part.text !== 'string')
                continue;
            for (const line of part.text.split('\n')) {
                const trimmed = line.trim();
                if (!trimmed.startsWith('运行:'))
                    continue;
                const value = trimmed.slice('运行:'.length).trim();
                if (value.length > 0)
                    ids.push(value);
            }
        }
    };
    collect(data.content);
    if (Array.isArray(data.inserted)) {
        for (const item of data.inserted) {
            if (isRecord(item))
                collect(item.content);
        }
    }
    return ids;
}
/**
 * Scan decoded session-log text for a continuation of a failed or interrupted turn.
 *
 * The host writes a user message with `source.kind: 'session-auto-resume'`
 * (and may also splice the same message into the inbox) when it continues a
 * turn that a restart interrupted. A failed turn can also be continued by the
 * host's `retry` message, or by re-delivering the same run's DTI task prompt
 * (for example via edit-and-resend) after the earlier turn ended unfinished.
 * "Resumed" needs more than the message: a turn must actually start or end
 * after it, otherwise a queued-but-never-run continuation would still be
 * labelled as resumed.
 */
export function scanAutoResume(text, runId) {
    const wantedRunId = String(runId || '').trim();
    let sawResume = false;
    let continued = false;
    let completed = false;
    let sawTurnEnd = false;
    let lastTurnEndKind = '';
    for (const line of String(text || '').split('\n')) {
        if (!line.includes('turn/')
            && !line.includes('user/message')
            && !line.includes('agent/inbox/spliced'))
            continue;
        let row;
        try {
            row = JSON.parse(line);
        }
        catch {
            continue;
        }
        if (row.type === 'turn/end') {
            const data = isRecord(row.data) ? row.data : undefined;
            const reason = data !== undefined && isRecord(data.reason) ? data.reason : undefined;
            const kind = String(reason?.kind || '');
            sawTurnEnd = true;
            lastTurnEndKind = kind;
            if (sawResume) {
                continued = true;
                completed = kind === 'completed';
            }
            continue;
        }
        if (row.type === 'turn/start') {
            if (sawResume)
                continued = true;
            continue;
        }
        if (row.type !== 'user/message' && row.type !== 'agent/inbox/spliced')
            continue;
        if (isAutoResumeMessage(row)) {
            sawResume = true;
            continue;
        }
        // Only a turn that ended unfinished can be "continued" by a retry or a
        // re-delivered task prompt; the first delivery of the prompt is not one.
        if (!sawTurnEnd || lastTurnEndKind === 'completed')
            continue;
        if (isRetryMessage(row)) {
            sawResume = true;
            continue;
        }
        if (wantedRunId.length > 0 && promptRunIds(row).includes(wantedRunId)) {
            sawResume = true;
        }
    }
    return { resumed: sawResume && continued, completed };
}
/** Cache keyed by file, invalidated by the file's mtime + size (appends move both). */
const resumeCache = new Map();
/**
 * Read the host auto-resume evidence for one session, or undefined when its
 * log cannot be read. The decoded result is cached against `mtime + size` so a
 * runs list does not re-decompress every log on every request.
 */
export function readAutoResumeEvidence(sessionsRoot, sessionId, runId) {
    const root = String(sessionsRoot || '').trim();
    const id = String(sessionId || '').trim();
    const wantedRunId = String(runId || '').trim();
    if (!root || !id)
        return undefined;
    let dirs = [];
    try {
        dirs = readdirSync(root, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .map(entry => entry.name);
    }
    catch {
        return undefined;
    }
    for (const dir of dirs) {
        const file = join(root, dir, id, 'session.v4.jsonl.zstd');
        if (!existsSync(file))
            continue;
        try {
            const info = statSync(file);
            const cacheKey = file + '\u0000' + wantedRunId;
            const cached = resumeCache.get(cacheKey);
            if (cached !== undefined && cached.mtimeMs === info.mtimeMs && cached.size === info.size)
                return cached.value;
            const out = spawnSync('zstd', ['-dc', file], {
                encoding: 'utf8',
                maxBuffer: 256 * 1024 * 1024,
                timeout: 10_000,
            });
            if (out.status !== 0 || typeof out.stdout !== 'string' || out.stdout.length === 0)
                return undefined;
            const value = scanAutoResume(out.stdout, wantedRunId);
            resumeCache.set(cacheKey, { mtimeMs: info.mtimeMs, size: info.size, value });
            return value;
        }
        catch {
            return undefined;
        }
    }
    return undefined;
}
/** Cache keyed by file, invalidated by the file's mtime + size (appends move both). */
const turnSpanCache = new Map();
/**
 * Scan decoded session-log text for turn boundaries.
 *
 * A `turn/start` opens a span and the matching `turn/end` closes it. An
 * unfinished turn is closed at the log's last event time so a crashed run
 * still shows how far it got instead of losing the whole bar.
 */
export function scanTurnSpans(text) {
    const spans = [];
    let lastAt = 0;
    for (const line of String(text || '').split('\n')) {
        if (line.length === 0)
            continue;
        const isTurn = line.includes('turn/start') || line.includes('turn/end');
        // A trailing open turn closes at the log's last event, which is often a
        // step/start or tool event, so every line's time counts toward lastAt.
        let at = 0;
        let type = '';
        if (isTurn) {
            let row;
            try {
                row = JSON.parse(line);
            }
            catch {
                continue;
            }
            at = Number(row.time);
            type = String(row.type || '');
        }
        else {
            const marker = line.indexOf('"time":');
            if (marker < 0)
                continue;
            const match = /^\d+/.exec(line.slice(marker + 7));
            if (match === null)
                continue;
            at = Number(match[0]);
        }
        if (!Number.isFinite(at) || at <= 0)
            continue;
        if (at > lastAt)
            lastAt = at;
        if (type === 'turn/start') {
            spans.push({ startAt: at, endAt: 0 });
        }
        else if (type === 'turn/end') {
            for (let i = spans.length - 1; i >= 0; i -= 1) {
                if (spans[i].endAt === 0) {
                    spans[i].endAt = Math.max(at, spans[i].startAt);
                    break;
                }
            }
        }
    }
    for (const span of spans) {
        if (span.endAt === 0 && lastAt > span.startAt)
            span.endAt = lastAt;
    }
    return spans
        .filter(span => span.endAt > span.startAt)
        .map(span => ({ startedAt: new Date(span.startAt).toISOString(), finishedAt: new Date(span.endAt).toISOString() }));
}
/** Cached session-log path per (root, session id), verified before reuse. */
const logPathCache = new Map();
/** Find one session's durable log file under the sessions root, or undefined. */
export function findSessionLogFile(sessionsRoot, sessionId) {
    const root = String(sessionsRoot || '').trim();
    const id = String(sessionId || '').trim();
    if (!root || !id)
        return undefined;
    const key = root + '\u0000' + id;
    const known = logPathCache.get(key);
    if (known !== undefined && existsSync(known))
        return known;
    let dirs = [];
    try {
        dirs = readdirSync(root, { withFileTypes: true })
            .filter(entry => entry.isDirectory())
            .map(entry => entry.name);
    }
    catch {
        return undefined;
    }
    for (const dir of dirs) {
        const file = join(root, dir, id, 'session.v4.jsonl.zstd');
        if (!existsSync(file))
            continue;
        logPathCache.set(key, file);
        return file;
    }
    return undefined;
}
/**
 * Per-turn spans for one session, read from its durable log.
 *
 * Historical run records predate `roleMetrics.segments`; their session logs
 * still hold every turn boundary, so the runs page joins them at read time
 * instead of rewriting stored records. Cached against mtime + size so a page
 * load does not re-decompress the same log twice.
 */
export function readTurnSegmentsFromLog(sessionsRoot, sessionId) {
    const file = findSessionLogFile(sessionsRoot, sessionId);
    if (file === undefined)
        return [];
    try {
        const info = statSync(file);
        const cached = turnSpanCache.get(file);
        if (cached !== undefined && cached.mtimeMs === info.mtimeMs && cached.size === info.size)
            return cached.value;
        const out = spawnSync('zstd', ['-dc', file], {
            encoding: 'utf8',
            maxBuffer: 256 * 1024 * 1024,
            timeout: 10_000,
        });
        if (out.status !== 0 || typeof out.stdout !== 'string' || out.stdout.length === 0)
            return [];
        const value = scanTurnSpans(out.stdout);
        turnSpanCache.set(file, { mtimeMs: info.mtimeMs, size: info.size, value });
        return value;
    }
    catch {
        return [];
    }
}
