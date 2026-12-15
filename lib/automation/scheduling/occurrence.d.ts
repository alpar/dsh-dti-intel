/**
 * Occurrence identity for the scheduler.
 *
 * One scheduled instant of one task, named so it can be claimed before the run
 * starts. CapGen uses `profile:task:scheduleVersion:scheduledFor`; the schedule
 * version is what makes a re-scheduled task stop colliding with its own past.
 */
/**
 * Stable fingerprint of a schedule. Changing the trigger changes the version, so
 * an occurrence key from the old schedule can never suppress a new one.
 */
export declare function scheduleVersionOf(trigger: unknown): string;
/** Occurrence identity: one scheduled instant of one task. */
export declare function occurrenceKeyOf(prefix: string, taskId: string, version: string, scheduledFor: string): string;
