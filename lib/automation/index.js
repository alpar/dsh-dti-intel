/**
 * DTi Intel automation plane.
 *
 * Entry point only: the plugin config schema, `apply`, and the wiring of the
 * three tool families. Tool definitions live in `./tools/*`; the task table,
 * runner seam and scheduler are assembled in `./assembly`.
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import z from '@deepseek-ai/schemastery';
import { createAutomationRuntime } from './assembly.js';
import { reconcileStaleRuns } from './runs/run-reconcile.js';
import { lastTurnEnd } from './runs/session-runner-support.js';
import { outcomeOf } from './runs/run-status.js';
import { readLastTurnEndFromLog, sessionsRootFor } from './runs/session-log.js';
import { readSessionIndex, repairRunSessions } from './runs/run-session-repair.js';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { registerTemplateTools } from './tools/template.js';
import { registerTaskTools } from './tools/task.js';
import { registerSecretTools } from './tools/secret.js';
import { registerSchedulerTools } from './tools/scheduler.js';
export const name = 'dti-automation';
export const inject = ['tools', 'schedule', 'credentials', 'storageDomain'];
const HERE = dirname(fileURLToPath(import.meta.url));
export const Config = z.object({
    templateDir: z.string().default(join(HERE, 'templates')),
    // A run's files go to its own workspace. This is only the fallback for a run
    // that has none (a headless host, or a task with no workspace registered).
    defaultCwd: z.string().default(process.cwd()),
    /**
     * An older build's `tasks.json`, imported once on upgrade. Empty means
     * "nothing to migrate" — a fresh install must never read a path it did not name.
     */
    legacyTaskFile: z.string().default(''),
    timezone: z.string().default('Asia/Shanghai'),
    locale: z.string().default('zh'),
    // S7 own scheduler: the local task table is now the only execution source.
    // The switch stays as the rollback seam; false re-enters observe-only mode.
    useOwnScheduler: z.boolean().default(true),
    schedulerIntervalMs: z.number().default(60000),
    schedulerLeaseMs: z.number().default(1800000),
    // Optional explicit subagent provider for scheduled runs; empty = first
    // provider registered in this host.
    subagentProvider: z.string().default(''),
    /**
     * One-time workspace move. When both are absolute paths and differ, the
     * plugin repoints task, run and report records from the old workspace to the
     * new one once on startup. Idempotent: after the move nothing matches, so a
     * restart is a no-op. Empty means no migration.
     */
    workspaceMigrationFrom: z.string().default(''),
    workspaceMigrationTo: z.string().default(''),
});
/**
 * Assemble the automation plane: build the runtime first, then register the
 * seven tools grouped by family. Every tool description resolves through
 * t('tools.*') and every user-facing error through t('errors.*') inside its
 * family module.
 */
export function apply(ctx, config) {
    const runtime = createAutomationRuntime(ctx, config);
    // One-time upgrade step: move an older build's task table into the host's
    // storage domain. Only meaningful when the domain actually exists — a host
    // without one (or a test fixture) keeps its own empty table, so importing the
    // live install's file there would hand it production data.
    void (async () => {
        await runtime.readyDomain();
        // A workspace move runs first: it only repoints records, and it is
        // idempotent, so running it before the legacy import cannot double-write.
        await runtime.migrateWorkspace().catch(() => 0);
        if (!runtime.servesDomain())
            return;
        await runtime.importLegacyTasks();
    })().catch(() => { });
    registerTemplateTools(ctx, runtime.deps);
    registerTaskTools(ctx, runtime.deps);
    registerSecretTools(ctx, runtime.deps);
    registerSchedulerTools(ctx, runtime.deps);
    // A run interrupted by a restart never reaches its finalize step, so its row
    // stays `running`. Close those rows here, once, without blocking plugin load.
    // There is nothing to copy: each run already wrote into its own workspace.
    // Every run record lives in one place — the domain's `runs` table — so there
    // is nothing to enumerate by workspace and no file to miss.
    const reconcile = () => reconcileStaleRuns({
        runTable: runtime.runTable(),
        // Proof first, exactly like the live path: the durable session log still
        // holds the `turn/end` event the interrupted run never got to write down.
        outcomeFor: async (row) => {
            const sessionId = String(row.sessionId || '');
            if (!sessionId)
                return undefined;
            const statusOf = (kind, timeout) => outcomeOf({
                kind: kind === undefined ? undefined : String(kind),
                hasTurnBoundary: true,
                timeout,
            });
            // Primary: the host resolves the session, the same reader a live run uses.
            try {
                const getService = ctx.get;
                const controller = typeof getService === 'function'
                    ? getService.call(ctx, 'sessionController')
                    : undefined;
                const resolve = controller?.resolveAgent;
                if (typeof resolve === 'function') {
                    const resolved = await resolve.call(controller, sessionId);
                    const turnEnd = lastTurnEnd(resolved?.agent?.session);
                    const reason = turnEnd?.data?.reason;
                    if (reason) {
                        return { status: statusOf(reason.kind === undefined ? undefined : String(reason.kind), reason.timeout === true) };
                    }
                }
            }
            catch { /* fall through to the log */ }
            // Fallback: read the durable session log directly.
            const logged = readLastTurnEndFromLog(sessionsRootFor(), sessionId);
            if (!logged)
                return undefined;
            return { status: statusOf(logged.kind, logged.timeout === true) };
        },
    }).catch(() => { });
    // Rebuild the run index -> session pointer for rows whose link never
    // resolved (legacy rows) or points at a session that no longer exists.
    // It reads the cheap projection cache, and skips the scan entirely once every
    // row resolves, so later boots pay nothing.
    const repairSessions = async () => {
        try {
            const table = runtime.runTable();
            if (table === undefined || typeof table.entries !== 'function')
                return;
            const home = dirname(sessionsRootFor());
            const cacheDir = join(home, 'storages', 'session_projcache', 'sessions');
            let needs = 0;
            for (const [, value] of table.entries()) {
                const row = value;
                if (row === null || typeof row !== 'object')
                    continue;
                if (String(row.status || '') === 'skipped_overlap') {
                    if (String(row.startedAt || '') !== String(row.finishedAt || ''))
                        needs += 1;
                    continue;
                }
                const sid = String(row.sessionId || '');
                if (sid.length === 0 || !existsSync(join(cacheDir, sid + '.json')))
                    needs += 1;
            }
            if (needs === 0)
                return;
            const index = readSessionIndex(cacheDir, { readFileSync: p => readFileSync(p, 'utf8'), readdirSync });
            // Proof of absence: every session directory that exists on disk. A dead
            // pointer is cleared only when its id is in neither the cache nor this set.
            const live = new Set();
            try {
                for (const workspaceDir of readdirSync(sessionsRootFor())) {
                    let ids = [];
                    try {
                        ids = readdirSync(join(sessionsRootFor(), workspaceDir));
                    }
                    catch {
                        continue;
                    }
                    for (const id of ids)
                        live.add(id);
                }
            }
            catch { /* no session root: clearing stays disabled */ }
            const result = await repairRunSessions(table, index, live).catch(() => undefined);
            if (result === undefined)
                return;
            if (result.linked + result.missing + result.normalized === 0)
                return;
            // Verify against a fresh read: a write that lands before the domain has
            // finished opening can be replaced by the domain's own load. Reading back
            // is the only proof the repair actually stuck.
            let stillMissing = 0;
            for (const [, value] of table.entries()) {
                const row = value;
                if (row === null || typeof row !== 'object')
                    continue;
                if (String(row.status || '') === 'skipped_overlap')
                    continue;
                const sid = String(row.sessionId || '');
                if (sid.length === 0 && row.sessionMissing !== true)
                    stillMissing += 1;
            }
            const logger = ctx.logger;
            const sink = logger && logger.info;
            if (typeof sink === 'function') {
                sink.call(logger, 'dti run session repair', { ...result, stillMissing });
            }
        }
        catch { /* repair must never break startup */ }
    };
    // Give the host services a moment to come up; a failure here is silent by
    // design and the next restart retries it.
    // Both passes read through the domain proxy, so they must run after the
    // domain opens: before that, `entries()` reads an empty memory table and the
    // work would silently find nothing. Waiting on the promise (rather than a
    // fixed delay) is what makes a slow boot still repair.
    void (async () => {
        try {
            await runtime.readyDomain();
        }
        catch {
            return;
        }
        // A startup line makes "did the repair run?" answerable from the log,
        // instead of inferred from whether the rows changed.
        try {
            const logger = ctx.logger;
            if (logger && typeof logger.info === 'function')
                logger.info.call(logger, 'dti startup repair: begin');
        }
        catch { /* logging must never block the repair */ }
        reconcile();
        await repairSessions();
    })().catch(() => { });
}
