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
export function scheduleVersionOf(trigger: unknown): string {
  const text = JSON.stringify(trigger ?? null)
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(36)
}

/** Occurrence identity: one scheduled instant of one task. */
export function occurrenceKeyOf(prefix: string, taskId: string, version: string, scheduledFor: string): string {
  return `${prefix}:${taskId}:${version}:${scheduledFor}`
}
