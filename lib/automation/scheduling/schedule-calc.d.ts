export type ScheduleCadence = 'daily' | 'weekly' | 'monthly' | 'once';
/** Wall-clock components in a trigger's own zone. */
export interface WallClock {
    y: number;
    m: number;
    d: number;
    hh: number;
    mm: number;
    ss: number;
}
export interface EpochOfWall {
    epoch: number;
    exists: boolean;
    ambiguous: boolean;
}
/**
 * Earliest fire instant strictly after `from` (Date | epoch ms | ISO string).
 * Returns null when the trigger never fires again (past `once`).
 */
export declare function nextFireAt(trigger: unknown, from?: unknown): Date | null;
/**
 * Latest fire instant at or before `before` (Date | epoch ms | ISO string).
 * Returns null when none exists.
 */
export declare function previousFireAt(trigger: unknown, before?: unknown): Date | null;
/**
 * True iff a fire exists in (lastFiredAt, now]. See module header for the
 * catch-up semantics of never-fired triggers.
 */
export declare function isDue(trigger: unknown, lastFiredAt?: unknown, now?: unknown): boolean;
