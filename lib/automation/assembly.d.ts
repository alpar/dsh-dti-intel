import type { SourceStore } from './sources/source-store.js';
import type { RunTable as RunTableLike } from './runs/run-record.js';
import type { AutomationConfig, PluginContext, ToolDeps } from './tools/types.js';
export interface AutomationRuntime {
    deps: ToolDeps;
    /**
     * Import an older build's `tasks.json` into the storage domain.
     *
     * Exposed rather than done inside the constructor: the caller decides when
     * the one-time upgrade runs, and a host that serves no domain simply has
     * nothing to import into.
     */
    importLegacyTasks: () => Promise<number>;
    /** Migrate retired scheduler watermarks on request; never runs on its own. */
    importSchedulerState: (options?: {
        dryRun?: boolean;
    }) => Promise<{
        imported: string[];
        skipped: string[];
        source: string;
    }>;
    /**
     * One-time workspace move: repoint records from the configured old path to
     * the new one. Idempotent; returns how many records changed.
     */
    migrateWorkspace: () => Promise<number>;
    /**
     * Remove builtin task rows whose template no longer ships. A retired or
     * split template can leave a row pointing at nothing; such a row cannot be
     * deleted through the service (builtins are never deletable), so this startup
     * pass drops it. Idempotent; returns the ids removed.
     */
    cleanupOrphanBuiltins: () => Promise<string[]>;
    /** Whether this host serves the storage domain the import would write into. */
    servesDomain: () => boolean;
    /** Await the domain open so `servesDomain` reflects the real service. */
    readyDomain: () => Promise<void>;
    /**
     * The domain's `runs` table.
     *
     * Run records have one home now, so callers (startup reconcile, the page)
     * read and write this table instead of scanning workspaces for JSONL files.
     */
    runTable: () => RunTableLike;
    /** Source tool-system store over the same storage domain (Phase 1/2). */
    sourceStore: () => SourceStore;
}
export declare function createAutomationRuntime(ctx: PluginContext, config: AutomationConfig): AutomationRuntime;
