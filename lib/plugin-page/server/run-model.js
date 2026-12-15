/**
 * Internal run-row model shared by the runs and insights modules. This module
 * is deliberately not re-exported by the barrel, so `canonRuns` stays private
 * to the data kernel while both consumers share one normalization rule.
 */
import { normalizeRunStatus } from '../../automation/runs/run-status.js';
/** Canonicalize status on incoming run rows so aliases never split a bucket. */
export function canonRuns(runs) {
    const rows = (Array.isArray(runs) ? runs : []);
    return rows.map(run => ({
        ...run,
        status: normalizeRunStatus(run?.status),
    }));
}
