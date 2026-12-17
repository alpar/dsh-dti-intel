import { reconcileStaleRuns } from './run-reconcile.js';
import type { StaleRunReconcileResult } from './run-reconcile.js';
import { repairRunSessions } from './run-session-repair.js';
import type { RunSessionRepairResult } from './run-session-repair.js';
export interface StartupRepairContext {
    get?: (name: string) => unknown;
    logger?: {
        info?: (...args: unknown[]) => unknown;
    };
}
export interface StartupRepairOptions {
    readonly ctx: StartupRepairContext;
    readonly runTable: unknown;
    /** Injected for tests; production reads the host session root. */
    readonly sessionsRoot?: () => string;
    readonly readFile?: (path: string) => string;
    readonly readdir?: (path: string) => string[];
    readonly exists?: (path: string) => boolean;
    readonly reconcile?: typeof reconcileStaleRuns;
    readonly repair?: typeof repairRunSessions;
}
export interface StartupRepairResult {
    readonly reconcile: StaleRunReconcileResult | undefined;
    readonly repair: RunSessionRepairResult | undefined;
    readonly stillMissing: number | undefined;
}
/** Run both startup passes after the storage domain is open. */
export declare function runStartupRepair(options: StartupRepairOptions): Promise<StartupRepairResult>;
