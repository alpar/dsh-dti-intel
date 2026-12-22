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
// ── Source tool system (Phase 1). All records are optional-tolerant on read,
// like the task/run rows: a newer build's extra fields must survive a write.
/** Per-source settings: enabled is user intent; roles is always a subset of grantableRoles. */
export const SourceSettingsRecordSchema = z.looseObject({
    sourceId: z.string().min(1).max(120).optional(),
    enabled: z.boolean().optional(),
    roles: z.array(z.string().max(120)).optional(),
    budget: z.number().int().min(1).max(20).optional(),
    /**
     * Entry points the collector should fetch for a source that has no search
     * API of its own (the tender channels). Owned by the user, not the plugin:
     * they are listed and edited in the source detail, and web_fetch reads them.
     */
    entryUrls: z.array(z.string().max(500)).max(20).optional(),
    updatedAt: z.string().max(60).optional(),
});
/** Revision / migration bookkeeping. One row, key "main". */
export const SourceMetaRecordSchema = z.looseObject({
    revision: z.number().int().min(0).optional(),
    legacyImportedRunIds: z.array(z.string().max(200)).optional(),
    updatedAt: z.string().max(60).optional(),
});
export const ProbeResultSchema = z.looseObject({
    at: z.string().max(60).optional(),
    ok: z.boolean().optional(),
    ms: z.number().min(0).optional(),
    detail: z.string().max(400).optional(),
    kind: z.string().max(60).optional(),
});
/**
 * One entry page's fetch result.
 *
 * Kept beside the source probe, not inside settings: settings are the user's
 * configuration, while this is what the last real fetch found. A 200 with no
 * text is not a pass, so `status` distinguishes ok / empty / fail.
 */
export const EntryProbeSchema = z.looseObject({
    url: z.string().max(500).optional(),
    name: z.string().max(200).optional(),
    status: z.string().max(20).optional(),
    at: z.string().max(60).optional(),
    httpStatus: z.number().int().nullable().optional(),
    ms: z.number().min(0).optional(),
    chars: z.number().int().min(0).optional(),
    title: z.string().max(200).nullable().optional(),
    kind: z.string().max(60).nullable().optional(),
    detail: z.string().max(400).optional(),
    attempts: z.number().int().min(0).optional(),
    mode: z.string().max(20).optional(),
});
/** Last probe + a bounded log, one row per source. Probe never feeds successRate. */
export const SourceProbeRecordSchema = z.looseObject({
    sourceId: z.string().max(120).optional(),
    last: ProbeResultSchema.nullable().optional(),
    log: z.array(ProbeResultSchema).optional(),
    /** Per-URL results for a manual channel's entry pages, keyed by URL. */
    entries: z.record(z.string(), EntryProbeSchema).optional(),
    entriesAt: z.string().max(60).optional(),
});
/** One aggregated observation bucket per run/source/role/settings revision. */
export const SourceObservationRecordSchema = z.looseObject({
    runId: z.string().min(1).max(200).optional(),
    sourceId: z.string().min(1).max(120).optional(),
    role: z.string().max(120).optional(),
    settingsRevision: z.number().int().min(0).optional(),
    at: z.string().max(60).optional(),
    ok: z.number().int().min(0).optional(),
    fail: z.number().int().min(0).optional(),
    skip: z.number().int().min(0).optional(),
    partial: z.number().int().min(0).optional(),
    count: z.number().int().min(0).optional(),
    calls: z.number().int().min(0).optional(),
    msTotal: z.number().min(0).optional(),
    errorKinds: z.record(z.string(), z.number().int().min(0)).optional(),
    lastError: z.looseObject({ kind: z.string(), message: z.string().max(400), at: z.string().max(60) }).optional(),
    origin: z.string().max(30).optional(),
});
/** Durable health state; recovering / half-open occupancy survive a restart. */
export const SourceStateRecordSchema = z.looseObject({
    sourceId: z.string().min(1).max(120).optional(),
    state: z.string().max(20).optional(),
    since: z.string().max(60).optional(),
    consecutiveOk: z.number().int().min(0).optional(),
    failStreak: z.number().int().min(0).optional(),
    cooldownUntil: z.string().max(60).nullable().optional(),
    cooldownMs: z.number().min(0).optional(),
    recovering: z.boolean().optional(),
    halfOpenInFlight: z.boolean().optional(),
    halfOpenOwner: z.string().max(120).nullable().optional(),
    halfOpenLeaseUntil: z.string().max(60).nullable().optional(),
    lastTransition: z.looseObject({ at: z.string(), from: z.string(), to: z.string(), by: z.string(), note: z.string().max(300).optional() }).nullable().optional(),
});
export const SourceStateLogRecordSchema = z.looseObject({
    sourceId: z.string().min(1).max(120).optional(),
    at: z.string().max(60).optional(),
    from: z.string().max(20).optional(),
    to: z.string().max(20).optional(),
    by: z.string().max(30).optional(),
    note: z.string().max(300).optional(),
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
        /** Source tool-system tables (additive; DOMAIN_VERSION stays 1). */
        source_settings: { valueSchema: SourceSettingsRecordSchema },
        source_meta: { valueSchema: SourceMetaRecordSchema },
        source_probes: { valueSchema: SourceProbeRecordSchema },
        source_observations: { valueSchema: SourceObservationRecordSchema },
        source_state: { valueSchema: SourceStateRecordSchema },
        source_state_log: { valueSchema: SourceStateLogRecordSchema },
    },
};
