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
/**
 * Calendar day of a run in the reader's own zone.
 *
 * Run records store `startedAt` as `toISOString()` (UTC). Slicing the first ten
 * characters therefore buckets a 06:00 Beijing run under the previous day, so
 * every early-morning run fell out of "today" and the calendar looked empty
 * while the records were there. Parse first, then read the local day.
 */
export function localDateKey(value) {
    const at = Date.parse(String(value ?? ''));
    if (!Number.isFinite(at))
        return '';
    const day = new Date(at);
    const pad2 = (n) => (n < 10 ? '0' : '') + n;
    return day.getFullYear() + '-' + pad2(day.getMonth() + 1) + '-' + pad2(day.getDate());
}
