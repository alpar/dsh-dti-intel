/**
 * Runs tab data: run state normalization, history/wave/scheduler reads and the
 * dashboard summary. Heatmap/health/notice aggregates live in insights.ts.
 *
 * Everything derives from records on disk; missing or torn files read as an
 * empty result so the status endpoint is always answerable.
 */
import { normalizeRunStatus } from '../../automation/runs/run-status.js';
import { canonRuns, localDateKey } from './run-model.js';
import { runsSnapshot } from './run-snapshot.js';
/** Human labels for the canonical run states (CapGen seven-state parity). */
export const RUN_STATE_LABELS = {
    queued: 'queued', starting: 'starting', running: 'running',
    succeeded: 'succeeded', failed: 'failed', canceled: 'canceled',
    timed_out: 'timed_out', blocked_requires_user: 'needs_user',
    unknown_after_restart: 'unknown', skipped_overlap: 'skipped',
    missed: 'missed', unknown: 'unknown',
};
/** Map a stored run to its canonical state plus a stable UI label. */
export function runStateOf(run) {
    const status = normalizeRunStatus(run?.status);
    return { status, label: RUN_STATE_LABELS[status] ?? 'unknown' };
}
/**
 * The state chips on the Runs page are buckets, not literal statuses. Every
 * counter and every aggregate that shows a "failed" number reads these, so the
 * heatmap header and the list chips cannot drift apart: a canceled run is a
 * failure to the reader, and the calendar used to count only `failed`, showing
 * 8 where the list showed 27.
 */
export const RUN_STATE_BUCKETS = {
    active: ['queued', 'starting', 'running'],
    failed: ['failed', 'timed_out', 'canceled', 'blocked_requires_user', 'unknown_after_restart'],
};
/** True when a canonical state belongs to the reader's `failed` bucket. */
export function isFailedState(status) {
    return RUN_STATE_BUCKETS.failed.includes(String(status));
}
/** Filter runs by canonical state and trigger window (days back from `now`). */
export function filterRuns(runs, options = {}) {
    const state = String(options.state || 'all');
    // days=0 means "all time"; only clamp when a positive window was requested.
    const requestedDays = Number(options.days) || 0;
    const days = requestedDays > 0 ? Math.max(1, Math.min(120, requestedDays)) : 0;
    const taskId = String(options.taskId || '');
    const now = options.now ? new Date(options.now) : new Date();
    const cutoff = days > 0 ? now.getTime() - days * 86400000 : -Infinity;
    // The counts already use these buckets, so the filter must use the same ones
    // or "进行中 1" would open an empty list.
    const statusBucket = RUN_STATE_BUCKETS;
    return canonRuns(runs).filter(run => {
        // A skipped occurrence never ran: it is scheduling accounting (the previous
        // run still held the task), not a run the list should show.
        if (runStateOf(run).status === 'skipped_overlap')
            return false;
        if (taskId && String(run.taskId || '') !== taskId)
            return false;
        const { status } = runStateOf(run);
        if (state !== 'all') {
            const bucket = statusBucket[state];
            if (bucket === undefined ? status !== state : !bucket.includes(status))
                return false;
        }
        const at = Date.parse(run.startedAt);
        if (days > 0 && Number.isFinite(at) && at < cutoff)
            return false;
        return true;
    });
}
/**
 * Per-state counts over a task/day window, for the Runs page filter chips.
 * State is the normalized canonical state, so aliases never split a bucket.
 */
export function runCounts(runs, options = {}) {
    const requestedDays = Number(options.days) || 0;
    const days = requestedDays > 0 ? Math.max(1, Math.min(120, requestedDays)) : 0;
    const taskId = String(options.taskId || '');
    const now = options.now ? new Date(options.now) : new Date();
    const cutoff = days > 0 ? now.getTime() - days * 86400000 : -Infinity;
    const counts = { all: 0, active: 0, succeeded: 0, failed: 0 };
    for (const run of canonRuns(runs)) {
        if (runStateOf(run).status === 'skipped_overlap')
            continue;
        if (taskId && String(run.taskId || '') !== taskId)
            continue;
        const at = Date.parse(run.startedAt);
        if (days > 0 && Number.isFinite(at) && at < cutoff)
            continue;
        const { status } = runStateOf(run);
        counts.all += 1;
        if (RUN_STATE_BUCKETS.active.includes(status))
            counts.active += 1;
        else if (status === 'succeeded')
            counts.succeeded += 1;
        else if (isFailedState(status))
            counts.failed += 1;
    }
    return counts;
}
/** Detail projection for one run: every stored field, normalized once. */
export function runDetail(runs, key) {
    const rows = canonRuns(runs);
    return rows.find(run => String(run.runId || '') === key || String(run.sessionId || '') === key || String(run.taskId || '') === key);
}
/**
 * Run history is append-only JSONL under the pipeline root: one line per
 * finished run. Malformed lines are skipped rather than failing the page.
 */
/**
 * Parsed run history, cached against the file's mtime and size.
 *
 * One board request reads this log more than once (window, task rows, health),
 * and each read used to split and parse the whole file. The log is append-only,
 * so mtime+size is an exact change signal.
 */
/**
 * Read every run record from the storage-domain `runs` table.
 *
 * Run records are persistent data and live only in the domain. This used to
 * accept a directory and parse `runs.jsonl` as well, which meant two sources of
 * truth: a scheduled run wrote the table while a manually triggered one wrote
 * the file, so the page showed only half the history. One source now.
 * @param runTable - the domain's `runs` table.
 * @param limit - maximum rows to return, newest first.
 * @returns normalized rows, newest first.
 */
export function readRunHistory(runTable, limit = 40) {
    if (runTable === undefined || typeof runTable.entries !== 'function')
        return [];
    // One board request reads this three times (summary, aggregate, notices), and
    // each pass normalized up to `runScanLimit` rows. The memo reuses the previous
    // result only when the table's *content* is unchanged — a run is written twice
    // under the same key (running, then terminal), so a length check would serve
    // stale rows. See run-snapshot.ts for why this is not a TTL cache.
    return runsSnapshot(runTable, limit, () => {
        const rows = [];
        for (const [, value] of runTable.entries()) {
            if (!value || typeof value !== 'object')
                continue;
            rows.push(normalizeRun(value));
        }
        rows.sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0));
        return rows.slice(0, Math.max(1, Number(limit) || 40));
    });
}
const DEFAULT_MONEY = { currency: 'USD', symbol: '$', decimals: 2, rate: 1, fxRates: {} };
const MONEY_TTL_MS = 60_000;
const moneyCache = new WeakMap();
function moneyMetaFromState(state) {
    if (state === null || typeof state !== 'object')
        return null;
    const config = state.config;
    if (config === null || typeof config !== 'object')
        return null;
    const cfg = config;
    const currency = typeof cfg.currency === 'string' && /^[A-Z]{3}$/.test(cfg.currency) ? cfg.currency : 'USD';
    const symbol = typeof cfg.symbol === 'string' && cfg.symbol.length > 0 ? cfg.symbol : (currency === 'CNY' ? '¥' : '$');
    const decimals = Number.isFinite(Number(cfg.decimals)) ? Math.max(0, Math.min(10, Math.floor(Number(cfg.decimals)))) : 2;
    const rate = Number(cfg.exchangeRate);
    const fxRates = {};
    if (cfg.fxRates !== null && typeof cfg.fxRates === 'object') {
        for (const [key, value] of Object.entries(cfg.fxRates)) {
            const n = Number(value);
            if (Number.isFinite(n) && n > 0)
                fxRates[key] = n;
        }
    }
    return { currency, symbol, decimals, rate: Number.isFinite(rate) && rate > 0 ? rate : 1, fxRates };
}
/**
 * Resolve dsh-cost-meter's display currency from its own config. The plugin
 * owns pricing, currency and rounding, so ask it rather than assume USD. The
 * result is cached briefly per service instance: the setting rarely changes and
 * getState/getLocalState is far heavier than the cost join itself.
 */
async function resolveMoneyMeta(meter) {
    if (meter === null || typeof meter !== 'object')
        return DEFAULT_MONEY;
    const cached = moneyCache.get(meter);
    if (cached !== undefined && Date.now() - cached.at < MONEY_TTL_MS)
        return cached.meta;
    const service = meter;
    for (const name of ['getLocalState', 'getState']) {
        const read = service[name];
        if (typeof read !== 'function')
            continue;
        try {
            const meta = moneyMetaFromState(await read.call(service));
            if (meta !== null) {
                moneyCache.set(meter, { at: Date.now(), meta });
                return meta;
            }
        }
        catch { /* fall through to the next reader, then USD */ }
    }
    return DEFAULT_MONEY;
}
/**
 * Amount in the display currency. Frozen per-call values (costCny/costEur) win
 * when present; otherwise the USD book value is converted with the configured
 * rate. Mirrors dsh-cost-meter's own displayCostOf.
 */
function displayAmountOf(row, money) {
    const frozen = money.currency === 'CNY' ? row.costCny : money.currency === 'EUR' ? row.costEur : undefined;
    if (frozen !== undefined && Number.isFinite(frozen) && !(frozen === 0 && row.cost > 0))
        return frozen;
    if (money.currency === 'USD')
        return row.cost;
    const rate = Number(money.fxRates[money.currency] ?? money.rate);
    return row.cost * (Number.isFinite(rate) && rate > 0 ? rate : 1);
}
function costId(value) {
    return String(value || '').replace(/^session-/, '');
}
function finiteOrZero(value) {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : 0;
}
/**
 * Attach per-session cost to each run's role metrics.
 *
 * Cost lives in another plugin and changes as its ledger flushes, so it is
 * joined on read, never frozen into the run record. The service caps a query at
 * 100 ids, so a page is queried in chunks. Missing or absent cost-meter simply
 * leaves the rows without cost; the page hides the column instead of showing 0.
 */
export async function attachRoleCosts(ctx, runs) {
    const ids = [...new Set(runs.flatMap(run => run.roleMetrics.map(metric => metric.sessionId)).filter(Boolean))];
    if (ids.length === 0)
        return runs;
    let meter;
    try {
        meter = ctx.getCostMeter();
    }
    catch {
        return runs;
    }
    const query = meter?.getSessionListCosts;
    if (typeof query !== 'function')
        return runs;
    const money = await resolveMoneyMeta(meter);
    const byId = new Map();
    for (let offset = 0; offset < ids.length; offset += 100) {
        const chunk = ids.slice(offset, offset + 100);
        try {
            const rows = await query.call(meter, { sessionIds: chunk, period: 'total' });
            for (const item of Array.isArray(rows) ? rows : []) {
                if (item === null || typeof item !== 'object')
                    continue;
                const row = item;
                if (row.found !== true)
                    continue;
                const cost = finiteOrZero(row.cost || row.apiCost);
                const cny = Number(row.costCny);
                const eur = Number(row.costEur);
                byId.set(costId(row.id), {
                    cost,
                    ...(Number.isFinite(cny) && cny >= 0 ? { costCny: cny } : {}),
                    calls: finiteOrZero(row.calls),
                    input: finiteOrZero(row.input),
                    output: finiteOrZero(row.output),
                    cacheRead: finiteOrZero(row.cacheRead),
                    displayCost: displayAmountOf({
                        cost,
                        costCny: Number.isFinite(cny) ? cny : undefined,
                        costEur: Number.isFinite(eur) ? eur : undefined,
                    }, money),
                    currency: money.currency,
                    symbol: money.symbol,
                    decimals: money.decimals,
                });
            }
        }
        catch { /* cost is an enhancement: a failed join must not empty the list */ }
    }
    if (byId.size === 0)
        return runs;
    for (const run of runs) {
        for (const metric of run.roleMetrics) {
            const cost = byId.get(costId(metric.sessionId));
            if (cost !== undefined)
                metric.cost = cost;
        }
    }
    return runs;
}
/** Positive milliseconds or zero: a torn record must not print NaN. */
function positiveMs(value) {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : 0;
}
/**
 * Normalize per-session role metrics. Rows without a role/session or a positive
 * wall time are dropped: they cannot be placed on the timeline. Older records
 * have no `activeMs`, so it falls back to the wall time rather than showing 0.
 */
function normalizeRoleMetrics(value) {
    if (!Array.isArray(value))
        return [];
    const rows = [];
    for (const item of value) {
        if (item === null || typeof item !== 'object')
            continue;
        const row = item;
        const role = String(row.role || '').trim();
        const sessionId = String(row.sessionId || '').trim();
        const wallMs = positiveMs(row.wallMs);
        if (role.length === 0 || sessionId.length === 0 || wallMs === 0)
            continue;
        const activeMs = positiveMs(row.activeMs) || wallMs;
        rows.push({
            role,
            sessionId,
            startedAt: String(row.startedAt || ''),
            finishedAt: String(row.finishedAt || ''),
            wallMs,
            activeMs,
            events: positiveMs(row.events),
            steps: positiveMs(row.steps),
            toolCalls: positiveMs(row.toolCalls),
            turns: positiveMs(row.turns),
        });
    }
    return rows
        .map((row, index) => ({ row, index, at: Date.parse(row.startedAt) }))
        .sort((left, right) => {
        const a = Number.isFinite(left.at) ? left.at : Number.POSITIVE_INFINITY;
        const b = Number.isFinite(right.at) ? right.at : Number.POSITIVE_INFINITY;
        return a === b ? left.index - right.index : a - b;
    })
        .map(item => item.row);
}
function normalizeRun(row) {
    return {
        runId: String(row.runId ?? ''),
        taskId: String(row.taskId ?? ''),
        title: String(row.title ?? ''),
        // Keep the raw status here — callers may rely on the original value. The
        // dashboard/heatmap/alerts normalize aliases at their entry (canonRuns), so
        // success/passed/succeeded still land in one bucket without rewriting storage.
        status: String(row.status ?? 'unknown'),
        startedAt: String(row.startedAt ?? ''),
        finishedAt: String(row.finishedAt ?? ''),
        durationMs: Number(row.durationMs ?? 0),
        steps: Number(row.steps ?? 0),
        toolCalls: Number(row.toolCalls ?? 0),
        errorCount: Number(row.errorCount ?? 0),
        trigger: String(row.trigger ?? ''),
        sessionId: String(row.sessionId ?? ''),
        message: String(row.message ?? ''),
        // Per-error detail (severity + message + code) the runner captures, so the
        // Runs page can expand a run into an error list instead of one summary line.
        errors: Array.isArray(row.errors)
            ? row.errors.map(item => {
                const error = (item && typeof item === 'object' ? item : {});
                return {
                    at: String(error.at || ''),
                    phase: String(error.phase || ''),
                    severity: String(error.severity || 'error'),
                    message: String(error.message || ''),
                    code: String(error.code || ''),
                    ...(typeof error.tool === 'string' && error.tool.length > 0 ? { tool: error.tool } : {}),
                    ...(typeof error.callId === 'string' && error.callId.length > 0 ? { callId: error.callId } : {}),
                    ...(typeof error.call === 'string' && error.call.length > 0 ? { call: error.call } : {}),
                };
            }).filter(item => item.message.length > 0)
            : [],
        // The runner records these richer fields; keep them for the expanded view
        // instead of throwing away useful execution facts in normalization.
        waves: Array.isArray(row.waves) ? row.waves : [],
        roles: Array.isArray(row.roles) ? row.roles : [],
        roleMetrics: normalizeRoleMetrics(row.roleMetrics),
        runtime: row.runtime && typeof row.runtime === 'object' ? row.runtime : {},
        delivery: row.delivery && typeof row.delivery === 'object' ? row.delivery : undefined,
    };
}
/**
 * Wave-level history for one run.
 *
 * The domain keeps a run's wave and agent layers inside its own record, so
 * there is no per-run directory to open and no second file format to parse.
 * `runKey` may be a runId, or a sessionId/taskId that resolves back to one.
 * A traversal-shaped input reads as an empty list so the page degrades instead
 * of throwing.
 */
/**
 * Find one run's record in the table by runId, sessionId or taskId.
 * @param table - the run-record table.
 * @param key - any of those three identifiers.
 * @returns the matching record, or undefined.
 */
function resolveRunRow(table, key) {
    const direct = table.get(key);
    if (direct !== undefined)
        return direct;
    for (const [, value] of table.entries()) {
        if (!value || typeof value !== 'object')
            continue;
        const row = value;
        if (row.runId === key || row.sessionId === key || row.taskId === key)
            return value;
    }
    return undefined;
}
export function readWaveHistory(runTable, runKey) {
    const key = String(runKey ?? '').trim();
    // A path segment, never a path: reject separators and dot segments outright.
    if (!key || key === '.' || key === '..' || key.includes('/') || key.includes('\\'))
        return [];
    if (runTable === undefined || typeof runTable.get !== 'function')
        return [];
    // The domain keeps a run's wave and agent layers inside its own record, so
    // there is no per-run directory to open and no second file format to parse.
    const row = resolveRunRow(runTable, key);
    const waves = row && Array.isArray(row.waves)
        ? row.waves
        : [];
    return waves.filter(w => w && typeof w === 'object');
}
/**
 * Scheduler state from the domain's `scheduler` table
 * (`{ lastFiredAt: {taskId: iso}, leases: {taskId: {runId, startedAt}} }`). The
 * page shows this snapshot; it never drives the scheduler. A missing document
 * reads as empty maps so the status endpoint is always answerable.
 */
export function readSchedulerState(schedulerTable) {
    // Scheduler watermarks live in the domain's own `scheduler` table; the run
    // table carries no scheduler document and there is no file to fall back to.
    if (schedulerTable === undefined || typeof schedulerTable.get !== 'function') {
        return { lastFiredAt: {}, leases: {} };
    }
    const state = schedulerTable.get('state');
    if (!state || typeof state !== 'object')
        return { lastFiredAt: {}, leases: {} };
    const asMap = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
    return {
        lastFiredAt: asMap(state.lastFiredAt),
        leases: asMap(state.leases),
    };
}
/** Dashboard counters for the overview tab; every number is derived, never guessed. */
export function summarize(reports, runs, tasks) {
    // A skipped occurrence is scheduling accounting, not a run: counting it here
    // made the overview disagree with the run list, which excludes it. "Today" is
    // the reader's calendar day, not UTC — a 06:00 Beijing run belongs to today.
    const rows = canonRuns(runs).filter(run => runStateOf(run).status !== 'skipped_overlap');
    const today = localDateKey(new Date());
    const todayRuns = rows.filter(run => localDateKey(run.startedAt) === today);
    const ok = rows.filter(run => run.status === 'succeeded').length;
    return {
        reportCount: reports.length,
        latestReport: (reports[0]?.date ?? ''),
        latestReportItems: (reports[0]?.items ?? 0),
        taskCount: tasks.length,
        enabledTasks: tasks.filter(task => task.enabled).length,
        runCount: rows.length,
        todayRuns: todayRuns.length,
        successCount: ok,
        failureCount: rows.filter(run => run.status === 'failed').length,
        totalErrors: rows.reduce((sum, run) => sum + (Number(run.errorCount) || 0), 0),
    };
}
