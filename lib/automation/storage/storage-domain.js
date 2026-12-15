/**
 * The plugin's own data, kept in the host's storage domain.
 *
 * This is CapGen's layout (`capital_automation`): everything the plugin owns —
 * the task table, run records, scheduler state, leases — is a **host-owned
 * record**, not a file under some directory of its own. The host decides where
 * a domain lives (`~/.dsh/storages/<name>.json`), which is why this data never
 * crosses a sandbox boundary: it is written by the plugin through the host, not
 * by an agent through a file tool.
 *
 * What deliberately does NOT live here: run artifacts (reports, run logs). Those
 * belong to the workspace the run itself executed in, because that is the only
 * directory an unattended agent may write to. The split is the whole point —
 * records here, files in the workspace.
 *
 * Records are validated by zod at the durable boundary. The schemas are
 * intentionally permissive about fields this build does not know: an older or
 * newer build's record must not be dropped on read.
 */
import { z } from 'zod';
/** Domain name. Storage keys are `<name>` under the host's storages directory. */
export const DOMAIN_NAME = 'dti_automation';
/** Domain revision; bump when a stored record's meaning changes incompatibly. */
export const DOMAIN_VERSION = 1;
/**
 * A stored task row.
 *
 * Every field is optional-tolerant: the task model repairs and normalizes on
 * read, so validation must not reject a row the model would happily repair.
 * `passthrough` keeps unknown fields (an older build's field, or a newer
 * build's addition) instead of silently stripping them on the next write.
 */
export const TaskRecordSchema = z.looseObject({
    id: z.string().min(1).max(120),
    schemaVersion: z.number().int().min(0).optional(),
});
/** A run record. One row per run; the record is appended, never mutated in place. */
export const RunRecordSchema = z.looseObject({
    runId: z.string().min(1).max(200),
    taskId: z.string().max(120).optional(),
    status: z.string().max(60).optional(),
});
/**
 * Scheduler bookkeeping: when each task last fired, and the leases that keep a
 * single writer. Stored as one record because it is read and written as a whole.
 */
export const SchedulerStateSchema = z.looseObject({
    lastFiredAt: z.record(z.string(), z.string()).optional(),
    leases: z.record(z.string(), z.unknown()).optional(),
    lastHandled: z.record(z.string(), z.unknown()).optional(),
});
/**
 * One report's index entry.
 *
 * The body (`<workspace>/reports/<file>`) stays in the run's workspace — that is
 * where the agent wrote it and where a user opens it. What lives here is the
 * index the board reads: everything needed to list a report without touching a
 * filesystem, plus the workspace path that locates its body.
 *
 * This is CapGen's model: the board reads runs and briefs from the store and
 * never scans a reports directory.
 */
export const ReportRecordSchema = z.looseObject({
    key: z.string().min(1).max(200),
    date: z.string().max(40).optional(),
    title: z.string().max(400).optional(),
    summary: z.string().max(4000).optional(),
    category: z.string().max(40).optional(),
    createdAt: z.string().max(60).optional(),
    bytes: z.number().int().min(0).optional(),
    /** Absolute path of the workspace that holds this report's body. */
    workspacePath: z.string().max(2000),
    /** File name inside `<workspacePath>/reports/`. */
    file: z.string().min(1).max(400),
});
/** Domain declaration: the tables this plugin owns. */
export const domainSpec = {
    name: DOMAIN_NAME,
    version: DOMAIN_VERSION,
    layout: 'single',
    tables: {
        /** The task table: the single source of truth for what runs and when. */
        tasks: { valueSchema: TaskRecordSchema },
        /** One row per run, keyed by runId. */
        runs: { valueSchema: RunRecordSchema },
        /** One row, key `state`: scheduler watermarks and leases. */
        scheduler: { valueSchema: SchedulerStateSchema },
        /** Report index, keyed by report key; the body stays in its workspace. */
        reports: { valueSchema: ReportRecordSchema },
    },
};
