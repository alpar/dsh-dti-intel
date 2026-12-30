/**
 * Read-time role aggregation for the Runs page.
 *
 * One role can be spawned into more than one session inside the same run: the
 * lead may retry a collector after it ends on max-tokens, or replace a failed
 * subagent. Those are separate session ids but the same agent/role, and the
 * runs page shows one row per agent. Merge them here so the role's turns, wall
 * time, cost and timeline are not split across duplicate rows; the stored run
 * record is never rewritten.
 */
import type { RoleMetricRow } from './runs.js';
/**
 * Merge role metrics rows that share the same role inside one run.
 * A single-session role is returned unchanged.
 */
export declare function mergeRoleRows<T extends {
    roleMetrics: RoleMetricRow[];
}>(runs: T[]): T[];
