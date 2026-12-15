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
    };
};
