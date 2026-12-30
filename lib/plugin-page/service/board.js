import { buildNotices, buildRunHealth, readRunHistory, readSchedulerState, schedulerHealth, summarize } from '../server/index.js';
/**
 * Attach the session-log resume fact to run rows before the health aggregate
 * reads them, the same serve-time flag the runs list carries.
 */
function withResumeEvidence(ctx, runs) {
    return runs.map(run => {
        const sessionId = String(run.sessionId || '');
        if (sessionId.length === 0)
            return run;
        const evidence = ctx.autoResumeOf(sessionId, String(run.runId || ''));
        return evidence !== undefined && evidence.resumed ? { ...run, resumed: true } : run;
    });
}
/** The shared `days` window: reports by mtime, runs by start time. */
async function collectWindow(ctx, days) {
    // Both sides read the storage domain: the report index and the run records.
    // No filesystem scan, so a workspace that was cleaned or moved cannot make
    // the board disagree with what the runs actually recorded.
    await ctx.readyRuns();
    let reports = await ctx.reportIndex();
    let runs = readRunHistory(ctx.runRoot, ctx.runScanLimit);
    if (days > 0) {
        // Same window rule as /reports: report files by mtime, runs by start.
        const cutoff = Date.now() - days * 86400000;
        const isoCut = new Date(cutoff).toISOString().slice(0, 10);
        reports = reports.filter(report => {
            const at = Date.parse(String(report.createdAt || ''));
            return Number.isFinite(at) ? at >= cutoff : String(report.date || '') >= isoCut;
        });
        runs = runs.filter(run => {
            const at = Date.parse(run.startedAt);
            return Number.isFinite(at) ? at >= cutoff : false;
        });
    }
    return { reports, runs: withResumeEvidence(ctx, runs) };
}
function reportCards(reports) {
    return reports.slice(0, 12).map(report => ({
        date: report.date,
        title: report.title,
        items: report.items,
        bytes: report.bytes,
    }));
}
/**
 * Scheduler liveness for the health panel: a live status when the host wires
 * one, otherwise the persisted fire watermark the page can actually read.
 */
function schedulerOf(ctx, tasks) {
    let live;
    try {
        live = typeof ctx.getSchedulerStatus === 'function' ? ctx.getSchedulerStatus() : undefined;
    }
    catch {
        live = undefined;
    }
    return schedulerHealth(tasks, readSchedulerState(ctx.schedulerRoot), live);
}
export function createBoardService(ctx) {
    return {
        async 'board.notices'(request) {
            await ctx.readyRuns();
            const runs = readRunHistory(ctx.runRoot, 500);
            const tasks = await ctx.listPageTasks();
            request.json(200, { notices: buildNotices(runs, tasks) });
        },
        async 'board.summary'(request) {
            const days = Number(request.url.searchParams.get('days')) || 0;
            const { reports, runs } = await collectWindow(ctx, days);
            let tasks = [];
            try {
                tasks = await ctx.listPageTasks();
            }
            catch {
                tasks = [];
            }
            request.json(200, {
                ...summarize(reports, runs, tasks),
                // One aggregate so the board does not fan out to four endpoints.
                health: buildRunHealth(runs, tasks, { days, scheduler: schedulerOf(ctx, tasks) }),
                cards: reportCards(reports),
                notices: buildNotices(runs, tasks),
            });
        },
        async 'board.aggregate'(request) {
            const days = Number(request.url.searchParams.get('days')) || 0;
            const { reports, runs } = await collectWindow(ctx, days);
            let tasks = [];
            try {
                tasks = await ctx.listPageTasks();
            }
            catch {
                tasks = [];
            }
            request.json(200, {
                ok: true,
                generatedAt: new Date().toISOString(),
                summary: summarize(reports, runs, tasks),
                health: buildRunHealth(runs, tasks, { days, scheduler: schedulerOf(ctx, tasks) }),
                notices: buildNotices(runs, tasks),
                cards: reportCards(reports),
                tasks,
                runs,
                reports,
            });
        },
    };
}
