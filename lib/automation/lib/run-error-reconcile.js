/**
 * Subagent failure reconciliation.
 *
 * A subagent's tool errors do not reliably bubble to the run-level listener, so
 * each leaf role writes them next to the workspace instead. This module folds
 * those files back into the run's error list, using the session tree to keep
 * only the descendants of this run.
 */
import { existsSync, readFileSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { pushRunError } from './session-runner-support.js';
function isObjectLike(value) {
    return value !== null && typeof value === 'object';
}
export async function reconcileRecordedErrors(errors, workspacePath, mainSessionId, sinceMs, controller) {
    if (!workspacePath)
        return;
    const dir = join(workspacePath, '.dsh-run-errors');
    if (!existsSync(dir))
        return;
    const norm = (value) => String(value ?? '').replace(/^session-/, '');
    let allowed;
    try {
        if (controller && typeof controller.list === 'function') {
            const res = await controller.list({});
            const boxed = res && typeof res === 'object' && 'value' in res;
            const value = boxed ? res.value : res;
            const rows = Array.isArray(value) ? value : [];
            if (rows.length > 0) {
                const parents = new Map();
                for (const row of rows) {
                    if (!isObjectLike(row))
                        continue;
                    const r = row;
                    const id = norm(r.sessionId ?? r.id);
                    if (id)
                        parents.set(id, norm(r.parentSessionId));
                }
                if (parents.size > 0) {
                    allowed = new Set([norm(mainSessionId)]);
                    let grew = true;
                    while (grew) {
                        grew = false;
                        for (const [id, parent] of parents) {
                            if (!allowed.has(id) && parent && allowed.has(parent)) {
                                allowed.add(id);
                                grew = true;
                            }
                        }
                    }
                }
            }
        }
    }
    catch {
        allowed = undefined;
    }
    let names = [];
    try {
        names = readdirSync(dir);
    }
    catch {
        return;
    }
    for (const name of names) {
        if (!name.endsWith('.jsonl'))
            continue;
        const full = join(dir, name);
        const fileId = norm(name.slice(0, -'.jsonl'.length));
        try {
            if (allowed) {
                if (!allowed.has(fileId))
                    continue;
            }
            else if (statSync(full).mtimeMs < sinceMs - 1000)
                continue;
        }
        catch {
            continue;
        }
        let text = '';
        try {
            text = readFileSync(full, 'utf8');
        }
        catch {
            continue;
        }
        for (const line of text.split('\n')) {
            if (!line.trim())
                continue;
            let row;
            try {
                row = JSON.parse(line);
            }
            catch {
                continue;
            }
            pushRunError(errors, {
                message: row.message,
                code: row.code,
                phase: typeof row.phase === 'string' ? row.phase : 'tool',
                severity: row.severity === 'warn' ? 'warn' : 'error',
                ...(typeof row.tool === 'string' ? { tool: row.tool } : {}),
                ...(typeof row.callId === 'string' ? { callId: row.callId } : {}),
            });
        }
        try {
            unlinkSync(full);
        }
        catch { /* keep going */ }
    }
}
