/**
 * Runs service: run history, wave detail, run detail, cancel, heatmap and the
 * scheduler snapshot. The engine's runs.jsonl is the only source of truth.
 */
import { ERROR_CODES } from '../contract.js';
import { pageByCursor, parsePaging } from '../server/paging.js';
import { badRequest } from '../errors.js';
import { attachRoleCosts, buildHeatmap, filterRuns, readRunHistory, readSchedulerState, readWaveHistory, runCounts, runDetail, summarizeHeatmap, } from '../server/index.js';
/** Stable row id used as the paging cursor: a run's own id, else its session. */
function runKeyOf(run) {
    return String(run.runId || run.sessionId || '');
}
/**
 * Attach the host's auto-resume fact to one run row.
 *
 * The run row itself is written before a restart; the host then continues the
 * same session in a fresh turn, so the stored `canceled` is a fact about the
 * interrupted turn, not about the work. The session log is the durable proof,
 * so the flag is read at serve time and never overwrites the stored status.
 */
function withAutoResume(ctx, run) {
    const sessionId = String(run.sessionId || '');
    if (sessionId.length === 0)
        return run;
    const evidence = ctx.autoResumeOf(sessionId, String(run.runId || ''));
    return evidence !== undefined && evidence.resumed ? { ...run, resumed: true } : run;
}
export function createRunsService(ctx) {
    return {
        async 'runs.list'(request) {
            await ctx.readyRuns();
            // Legacy rows may carry no session pointer; repairing here means the
            // list heals itself on the first open instead of waiting for a DTI session.
            try {
                await ctx.syncRunSessionLinks();
            }
            catch { /* a repair failure must not empty the list */ }
            const all = readRunHistory(ctx.runRoot, ctx.runScanLimit);
            const taskId = request.url.searchParams.get('taskId') || '';
            const state = request.url.searchParams.get('state') || 'all';
            const days = Number(request.url.searchParams.get('days')) || 0;
            const filtered = filterRuns(all, { taskId, state, days });
            // Cursor paging, shared with every other list (see server/paging.ts).
            const paging = parsePaging(request.url);
            const page = pageByCursor(filtered, paging, runKeyOf);
            // Counts ignore the state filter so every chip shows its own total.
            const counts = runCounts(all, { taskId, days });
            const rows = await attachRoleCosts(ctx, page.items);
            request.json(200, {
                runs: rows.map(row => withAutoResume(ctx, { ...row, errors: [] })), total: page.total, limit: paging.limit, counts,
                nextBefore: page.nextBefore,
                hasMore: page.hasMore,
                invalidCursor: page.invalidCursor,
            });
        },
        async 'runs.waves'(request) {
            await ctx.readyRuns();
            const runKey = request.params.id || '';
            const waves = readWaveHistory(ctx.runRoot, runKey);
            request.json(200, { runId: runKey, waves, total: waves.length });
        },
        async 'runs.detail'(request) {
            await ctx.readyRuns();
            try {
                await ctx.syncRunSessionLinks();
            }
            catch { /* see runs.list */ }
            const key = request.url.searchParams.get('key') || '';
            if (!key)
                throw badRequest('key is required');
            const detail = runDetail(readRunHistory(ctx.runRoot, ctx.runScanLimit), key);
            if (!detail) {
                request.json(404, { error: ERROR_CODES.runNotFound, key });
                return;
            }
            const [withCost] = await attachRoleCosts(ctx, [detail]);
            request.json(200, { run: withAutoResume(ctx, withCost) });
        },
        async 'runs.history'(request) {
            await ctx.readyRuns();
            // Run history now comes from the engine's own runs.jsonl: the host
            // delivery log is not part of the execution path anymore.
            const id = request.url.searchParams.get('id') || '';
            if (!id)
                throw badRequest('id is required');
            const limit = Math.max(1, Math.min(100, Number(request.url.searchParams.get('limit')) || 20));
            const matched = readRunHistory(ctx.runRoot, 500)
                .filter(run => String(run.taskId || '') === id);
            // `total` is the match count, not the page size: reporting the sliced
            // length made "20 / 20" look complete when 200 runs matched.
            request.json(200, { items: matched.slice(0, limit).map(run => withAutoResume(ctx, run)), total: matched.length });
        },
        async 'runs.cancel'(request) {
            // Cancellation is a write to a live session, not a run-record edit.
            const body = await request.body();
            const sessionId = String(body.sessionId ?? '');
            if (!sessionId)
                throw badRequest('sessionId is required');
            // A task run is a session tree, not one session: the lead session spawns
            // subagent sessions, and `sessionController.cancel` stops only the one it
            // is handed. Cancelling the root alone left every child agent running, and
            // their completion notices later woke the cancelled run into a second full
            // turn. Stop the root and drain its tree first (CapGen's runner does the
            // same); the controller is only the fallback when no live Agent is
            // reachable for the id.
            const stoppedTree = await ctx.stopSession(sessionId);
            if (stoppedTree.canceled) {
                request.json(200, { ok: true });
                return;
            }
            if (stoppedTree.found) {
                // The Agent exists but holds no live turn, so nothing was interrupted.
                // Answering `ok: true` here is what made a cancel look accepted while the
                // run went on to finish green; say so instead of pretending.
                request.json(409, {
                    error: ERROR_CODES.cancelNotRunning,
                    reason: 'not_running',
                    status: stoppedTree.status,
                });
                return;
            }
            const sessionController = (() => {
                try {
                    return ctx.getSessionController();
                }
                catch {
                    return undefined;
                }
            })();
            if (!sessionController || typeof sessionController.cancel !== 'function') {
                request.json(503, { error: ERROR_CODES.cancelUnavailable });
                return;
            }
            try {
                const result = sessionController.cancel({ sessionId });
                request.json(200, { ok: true, result });
            }
            catch (error) {
                request.json(422, { error: ERROR_CODES.cancelFailed });
            }
        },
        async 'runs.heatmap'(request) {
            await ctx.readyRuns();
            const year = ['1', 'true', 'yes'].includes(String(request.url.searchParams.get('year') || ''));
            const months = Number(request.url.searchParams.get('months')) || 0;
            const days = Number(request.url.searchParams.get('days')) || 28;
            const taskId = request.url.searchParams.get('taskId') || '';
            // A full-year window can hold far more rows than the old 31-day strip;
            // read enough history that the year view is complete, not truncated.
            const runs = readRunHistory(ctx.runRoot, year || months > 0 ? 4000 : 500);
            const cells = buildHeatmap(runs, { year, months, days, taskId });
            const summary = summarizeHeatmap(cells);
            request.json(200, {
                cells, summary, year, months, days, taskId,
                range: cells.length > 0 ? { start: cells[0].date, end: cells[cells.length - 1].date } : null,
            });
        },
        async 'scheduler.status'(request) {
            await ctx.readyRuns();
            // Read-only scheduler snapshot. Prefer a live scheduler.status() when one
            // is wired on this ctx; otherwise fall back to what the automation layer
            // persisted (runs/scheduler.json) plus the local task table.
            const tasks = await ctx.listPageTasks();
            const persisted = readSchedulerState(ctx.schedulerRoot);
            let live;
            if (ctx.getSchedulerStatus) {
                try {
                    live = ctx.getSchedulerStatus();
                }
                catch {
                    live = undefined;
                }
            }
            if (live !== undefined && (live === null || typeof live !== 'object'))
                live = undefined;
            const record = (live && typeof live === 'object' ? live : {});
            const leases = Object.entries(persisted.leases).map(([taskId, lease]) => {
                const row = (lease && typeof lease === 'object' ? lease : {});
                return {
                    taskId,
                    runId: String(row.runId ?? ''),
                    startedAt: String(row.startedAt ?? ''),
                };
            });
            const activeTasks = tasks.filter(row => row.status === 'active');
            const upcoming = activeTasks.map(row => row.nextRunAt).filter(Boolean).sort();
            const finiteOr = (value) => (Number.isFinite(Number(value)) ? Number(value) : null);
            request.json(200, {
                ok: true,
                mode: live && typeof record.mode === 'string' ? record.mode : 'unknown',
                source: live ? 'live' : 'file',
                running: live && typeof record.running === 'boolean' ? record.running : null,
                ticking: live ? Boolean(record.ticking) : false,
                intervalMs: live ? finiteOr(record.intervalMs) : null,
                leaseMs: live ? finiteOr(record.leaseMs) : null,
                // Cross-process ownership: a standby scheduler fires nothing, so the
                // state has to be visible here or it looks like a silent outage.
                ownerId: live && typeof record.ownerId === 'string' ? record.ownerId : null,
                ownerActive: live ? record.ownerActive === true : null,
                taskCount: tasks.length,
                activeCount: activeTasks.length,
                pausedCount: tasks.length - activeTasks.length,
                nextRunAt: upcoming[0] || '',
                lastFiredAt: persisted.lastFiredAt,
                leases,
                generatedAt: new Date().toISOString(),
            });
        },
    };
}
