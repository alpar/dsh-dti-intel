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
export declare const DOMAIN_NAME = "dti_automation";
/** Domain revision; bump when a stored record's meaning changes incompatibly. */
export declare const DOMAIN_VERSION = 1;
/**
 * A stored task row.
 *
 * Every field is optional-tolerant: the task model repairs and normalizes on
 * read, so validation must not reject a row the model would happily repair.
 * `passthrough` keeps unknown fields (an older build's field, or a newer
 * build's addition) instead of silently stripping them on the next write.
 */
export declare const TaskRecordSchema: z.ZodObject<{
    id: z.ZodString;
    schemaVersion: z.ZodOptional<z.ZodNumber>;
}, z.core.$loose>;
/** A run record. One row per run; the record is appended, never mutated in place. */
export declare const RunRecordSchema: z.ZodObject<{
    runId: z.ZodString;
    taskId: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
/**
 * Scheduler bookkeeping: when each task last fired, and the leases that keep a
 * single writer. Stored as one record because it is read and written as a whole.
 */
export declare const SchedulerStateSchema: z.ZodObject<{
    lastFiredAt: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    leases: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    lastHandled: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$loose>;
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
export declare const ReportRecordSchema: z.ZodObject<{
    key: z.ZodString;
    date: z.ZodOptional<z.ZodString>;
    title: z.ZodOptional<z.ZodString>;
    summary: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    createdAt: z.ZodOptional<z.ZodString>;
    bytes: z.ZodOptional<z.ZodNumber>;
    workspacePath: z.ZodString;
    file: z.ZodString;
}, z.core.$loose>;
/** Per-source settings: enabled is user intent; roles is always a subset of grantableRoles. */
export declare const SourceSettingsRecordSchema: z.ZodObject<{
    sourceId: z.ZodOptional<z.ZodString>;
    enabled: z.ZodOptional<z.ZodBoolean>;
    roles: z.ZodOptional<z.ZodArray<z.ZodString>>;
    budget: z.ZodOptional<z.ZodNumber>;
    entryUrls: z.ZodOptional<z.ZodArray<z.ZodString>>;
    updatedAt: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
/** Revision / migration bookkeeping. One row, key "main". */
export declare const SourceMetaRecordSchema: z.ZodObject<{
    revision: z.ZodOptional<z.ZodNumber>;
    legacyImportedRunIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
    updatedAt: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
export declare const ProbeResultSchema: z.ZodObject<{
    at: z.ZodOptional<z.ZodString>;
    ok: z.ZodOptional<z.ZodBoolean>;
    ms: z.ZodOptional<z.ZodNumber>;
    detail: z.ZodOptional<z.ZodString>;
    kind: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
/**
 * One entry page's fetch result.
 *
 * Kept beside the source probe, not inside settings: settings are the user's
 * configuration, while this is what the last real fetch found. A 200 with no
 * text is not a pass, so `status` distinguishes ok / empty / fail.
 */
export declare const EntryProbeSchema: z.ZodObject<{
    url: z.ZodOptional<z.ZodString>;
    name: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodString>;
    at: z.ZodOptional<z.ZodString>;
    httpStatus: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    ms: z.ZodOptional<z.ZodNumber>;
    chars: z.ZodOptional<z.ZodNumber>;
    title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    detail: z.ZodOptional<z.ZodString>;
    attempts: z.ZodOptional<z.ZodNumber>;
    mode: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
/** Last probe + a bounded log, one row per source. Probe never feeds successRate. */
export declare const SourceProbeRecordSchema: z.ZodObject<{
    sourceId: z.ZodOptional<z.ZodString>;
    last: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        at: z.ZodOptional<z.ZodString>;
        ok: z.ZodOptional<z.ZodBoolean>;
        ms: z.ZodOptional<z.ZodNumber>;
        detail: z.ZodOptional<z.ZodString>;
        kind: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    log: z.ZodOptional<z.ZodArray<z.ZodObject<{
        at: z.ZodOptional<z.ZodString>;
        ok: z.ZodOptional<z.ZodBoolean>;
        ms: z.ZodOptional<z.ZodNumber>;
        detail: z.ZodOptional<z.ZodString>;
        kind: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    entries: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodObject<{
        url: z.ZodOptional<z.ZodString>;
        name: z.ZodOptional<z.ZodString>;
        status: z.ZodOptional<z.ZodString>;
        at: z.ZodOptional<z.ZodString>;
        httpStatus: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
        ms: z.ZodOptional<z.ZodNumber>;
        chars: z.ZodOptional<z.ZodNumber>;
        title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        detail: z.ZodOptional<z.ZodString>;
        attempts: z.ZodOptional<z.ZodNumber>;
        mode: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
    entriesAt: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
/** One aggregated observation bucket per run/source/role/settings revision. */
export declare const SourceObservationRecordSchema: z.ZodObject<{
    runId: z.ZodOptional<z.ZodString>;
    sourceId: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodString>;
    settingsRevision: z.ZodOptional<z.ZodNumber>;
    at: z.ZodOptional<z.ZodString>;
    ok: z.ZodOptional<z.ZodNumber>;
    fail: z.ZodOptional<z.ZodNumber>;
    skip: z.ZodOptional<z.ZodNumber>;
    partial: z.ZodOptional<z.ZodNumber>;
    count: z.ZodOptional<z.ZodNumber>;
    calls: z.ZodOptional<z.ZodNumber>;
    msTotal: z.ZodOptional<z.ZodNumber>;
    errorKinds: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodNumber>>;
    lastError: z.ZodOptional<z.ZodObject<{
        kind: z.ZodString;
        message: z.ZodString;
        at: z.ZodString;
    }, z.core.$loose>>;
    origin: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
/** Durable health state; recovering / half-open occupancy survive a restart. */
export declare const SourceStateRecordSchema: z.ZodObject<{
    sourceId: z.ZodOptional<z.ZodString>;
    state: z.ZodOptional<z.ZodString>;
    since: z.ZodOptional<z.ZodString>;
    consecutiveOk: z.ZodOptional<z.ZodNumber>;
    failStreak: z.ZodOptional<z.ZodNumber>;
    cooldownUntil: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    cooldownMs: z.ZodOptional<z.ZodNumber>;
    recovering: z.ZodOptional<z.ZodBoolean>;
    halfOpenInFlight: z.ZodOptional<z.ZodBoolean>;
    halfOpenOwner: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    halfOpenLeaseUntil: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    lastTransition: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        at: z.ZodString;
        from: z.ZodString;
        to: z.ZodString;
        by: z.ZodString;
        note: z.ZodOptional<z.ZodString>;
    }, z.core.$loose>>>;
}, z.core.$loose>;
export declare const SourceStateLogRecordSchema: z.ZodObject<{
    sourceId: z.ZodOptional<z.ZodString>;
    at: z.ZodOptional<z.ZodString>;
    from: z.ZodOptional<z.ZodString>;
    to: z.ZodOptional<z.ZodString>;
    by: z.ZodOptional<z.ZodString>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$loose>;
/** Domain declaration: the tables this plugin owns. */
export declare const domainSpec: {
    readonly name: "dti_automation";
    readonly version: 1;
    readonly layout: "single";
    readonly tables: {
        /** The task table: the single source of truth for what runs and when. */
        readonly tasks: {
            readonly valueSchema: z.ZodObject<{
                id: z.ZodString;
                schemaVersion: z.ZodOptional<z.ZodNumber>;
            }, z.core.$loose>;
        };
        /** One row per run, keyed by runId. */
        readonly runs: {
            readonly valueSchema: z.ZodObject<{
                runId: z.ZodString;
                taskId: z.ZodOptional<z.ZodString>;
                status: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>;
        };
        /** One row, key `state`: scheduler watermarks and leases. */
        readonly scheduler: {
            readonly valueSchema: z.ZodObject<{
                lastFiredAt: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
                leases: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
                lastHandled: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, z.core.$loose>;
        };
        /** Report index, keyed by report key; the body stays in its workspace. */
        readonly reports: {
            readonly valueSchema: z.ZodObject<{
                key: z.ZodString;
                date: z.ZodOptional<z.ZodString>;
                title: z.ZodOptional<z.ZodString>;
                summary: z.ZodOptional<z.ZodString>;
                category: z.ZodOptional<z.ZodString>;
                createdAt: z.ZodOptional<z.ZodString>;
                bytes: z.ZodOptional<z.ZodNumber>;
                workspacePath: z.ZodString;
                file: z.ZodString;
            }, z.core.$loose>;
        };
        /** Source tool-system tables (additive; DOMAIN_VERSION stays 1). */
        readonly source_settings: {
            readonly valueSchema: z.ZodObject<{
                sourceId: z.ZodOptional<z.ZodString>;
                enabled: z.ZodOptional<z.ZodBoolean>;
                roles: z.ZodOptional<z.ZodArray<z.ZodString>>;
                budget: z.ZodOptional<z.ZodNumber>;
                entryUrls: z.ZodOptional<z.ZodArray<z.ZodString>>;
                updatedAt: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>;
        };
        readonly source_meta: {
            readonly valueSchema: z.ZodObject<{
                revision: z.ZodOptional<z.ZodNumber>;
                legacyImportedRunIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
                updatedAt: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>;
        };
        readonly source_probes: {
            readonly valueSchema: z.ZodObject<{
                sourceId: z.ZodOptional<z.ZodString>;
                last: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                    at: z.ZodOptional<z.ZodString>;
                    ok: z.ZodOptional<z.ZodBoolean>;
                    ms: z.ZodOptional<z.ZodNumber>;
                    detail: z.ZodOptional<z.ZodString>;
                    kind: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>>;
                log: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    at: z.ZodOptional<z.ZodString>;
                    ok: z.ZodOptional<z.ZodBoolean>;
                    ms: z.ZodOptional<z.ZodNumber>;
                    detail: z.ZodOptional<z.ZodString>;
                    kind: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>>;
                entries: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodObject<{
                    url: z.ZodOptional<z.ZodString>;
                    name: z.ZodOptional<z.ZodString>;
                    status: z.ZodOptional<z.ZodString>;
                    at: z.ZodOptional<z.ZodString>;
                    httpStatus: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    ms: z.ZodOptional<z.ZodNumber>;
                    chars: z.ZodOptional<z.ZodNumber>;
                    title: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    kind: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                    detail: z.ZodOptional<z.ZodString>;
                    attempts: z.ZodOptional<z.ZodNumber>;
                    mode: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>>;
                entriesAt: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>;
        };
        readonly source_observations: {
            readonly valueSchema: z.ZodObject<{
                runId: z.ZodOptional<z.ZodString>;
                sourceId: z.ZodOptional<z.ZodString>;
                role: z.ZodOptional<z.ZodString>;
                settingsRevision: z.ZodOptional<z.ZodNumber>;
                at: z.ZodOptional<z.ZodString>;
                ok: z.ZodOptional<z.ZodNumber>;
                fail: z.ZodOptional<z.ZodNumber>;
                skip: z.ZodOptional<z.ZodNumber>;
                partial: z.ZodOptional<z.ZodNumber>;
                count: z.ZodOptional<z.ZodNumber>;
                calls: z.ZodOptional<z.ZodNumber>;
                msTotal: z.ZodOptional<z.ZodNumber>;
                errorKinds: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodNumber>>;
                lastError: z.ZodOptional<z.ZodObject<{
                    kind: z.ZodString;
                    message: z.ZodString;
                    at: z.ZodString;
                }, z.core.$loose>>;
                origin: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>;
        };
        readonly source_state: {
            readonly valueSchema: z.ZodObject<{
                sourceId: z.ZodOptional<z.ZodString>;
                state: z.ZodOptional<z.ZodString>;
                since: z.ZodOptional<z.ZodString>;
                consecutiveOk: z.ZodOptional<z.ZodNumber>;
                failStreak: z.ZodOptional<z.ZodNumber>;
                cooldownUntil: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                cooldownMs: z.ZodOptional<z.ZodNumber>;
                recovering: z.ZodOptional<z.ZodBoolean>;
                halfOpenInFlight: z.ZodOptional<z.ZodBoolean>;
                halfOpenOwner: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                halfOpenLeaseUntil: z.ZodOptional<z.ZodNullable<z.ZodString>>;
                lastTransition: z.ZodOptional<z.ZodNullable<z.ZodObject<{
                    at: z.ZodString;
                    from: z.ZodString;
                    to: z.ZodString;
                    by: z.ZodString;
                    note: z.ZodOptional<z.ZodString>;
                }, z.core.$loose>>>;
            }, z.core.$loose>;
        };
        readonly source_state_log: {
            readonly valueSchema: z.ZodObject<{
                sourceId: z.ZodOptional<z.ZodString>;
                at: z.ZodOptional<z.ZodString>;
                from: z.ZodOptional<z.ZodString>;
                to: z.ZodOptional<z.ZodString>;
                by: z.ZodOptional<z.ZodString>;
                note: z.ZodOptional<z.ZodString>;
            }, z.core.$loose>;
        };
    };
};
