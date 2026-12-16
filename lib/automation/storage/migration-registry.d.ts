/** One migration. `id` and `version` are permanent once released. */
export interface Migration {
    /** Stable id, `1-ddi-to-dti`-shaped. Goes into the watermark and the logs. */
    readonly id: string;
    /** The domain version this migration belongs to. */
    readonly version: number;
    /** One line for the log, in the imperative: what it does, not what it is. */
    readonly summary: string;
    /** Idempotent. Throwing is reported, never fatal. */
    run(dir: string): {
        changed: boolean;
        detail?: string;
    };
}
/** What has been applied on this machine. */
export interface MigrationWatermark {
    /** Ids that completed (whether or not they changed anything). Order preserved. */
    applied: string[];
    /** ISO timestamp per id, for diagnosis. */
    ranAt: Record<string, string>;
}
/** The registry. Order is a contract: it is the order migrations are attempted. */
export declare const MIGRATIONS: readonly Migration[];
/** Absolute path of the watermark file for a directory. */
export declare function watermarkPath(dir?: string): string;
/**
 * Read the watermark. An unreadable or malformed file reads as "nothing applied".
 *
 * Deliberately not an error: a corrupt watermark costs one wasted migration pass
 * (every migration is idempotent by contract), while throwing here would stop the
 * plugin from starting over a bookkeeping file.
 */
export declare function readWatermark(dir?: string): MigrationWatermark;
export interface MigrationOutcome {
    /** Ids attempted in this pass. */
    ran: string[];
    /** Ids that threw; they stay out of the watermark and are retried next boot. */
    failed: string[];
    /** Ids skipped because the watermark already listed them. */
    skipped: string[];
}
/**
 * Run every migration not yet in the watermark.
 *
 * Never throws: a failure is recorded in `failed`, left out of the watermark, and
 * retried on the next boot. That is why `ok && changed === false` still advances
 * the watermark — "finished, nothing to do" and "did something" are different
 * facts, and conflating them would re-run every check on every start.
 */
export declare function runMigrations(dir?: string, log?: (message: string) => void, registry?: readonly Migration[]): MigrationOutcome;
/** Test helper: the ids in registry order, so a reorder is a visible change. */
export declare function migrationIds(registry?: readonly Migration[]): string[];
