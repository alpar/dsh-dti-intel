export interface ScheduleEntry {
    id?: unknown;
    title?: unknown;
    status?: unknown;
    scheduledAt?: unknown;
    kind?: unknown;
    executionActive?: unknown;
    lastDelivery?: {
        status?: unknown;
        scheduledAt?: unknown;
        deliveredAt?: unknown;
        targetSessionId?: unknown;
    } | null;
    time?: unknown;
    timeOfDay?: unknown;
    timeZone?: unknown;
    weekdays?: unknown;
    everySeconds?: unknown;
    afterSeconds?: unknown;
    scheduledAtLocal?: unknown;
    expression?: unknown;
    createdAt?: unknown;
    updatedAt?: unknown;
    prompt?: unknown;
}
export interface TaskRow {
    id: string;
    title: string;
    status: string;
    scheduledAt: string;
}
export interface TaskDelivery {
    scheduledAt: string;
    deliveredAt: string;
    targetSessionId: string;
}
export interface TaskRowDetailed extends TaskRow {
    enabled: boolean;
    running: boolean;
    lastDeliveryStatus: string;
    kind: string;
    trigger: string;
    time: string;
    weekdays: unknown[];
    timeZone: string;
    lastDelivery: TaskDelivery | null;
    createdAt: string;
    updatedAt: string;
    prompt: string;
}
/** Map a host schedule entry to the row shape the page renders. */
export declare function toTaskRow(entry: ScheduleEntry | null | undefined): TaskRow;
export declare function filterDtiTasks(items: unknown): TaskRow[];
/**
 * Say a weekday set the way CapGen's picker summarizes it.
 *
 * Five working days read as 工作日, not 周一、周二、周三、周四、周五 — the long
 * form is accurate but nobody says it. The same set comparison the picker uses
 * keeps the two surfaces agreeing.
 * @param days - weekday numbers, 1 = Monday … 7 = Sunday.
 * @returns the folded label, or the explicit list for an irregular set.
 */
export declare function weekdayText(days: readonly unknown[]): string;
/**
 * Say a monthly day the way CapGen does: `每月最后一天`, or `每月 N 日`.
 * @param day - 1..31, or the string 'last'.
 * @returns the summary, or '' when the day is unusable.
 */
export declare function monthDayText(day: unknown): string;
/** Host times arrive as HH:mm:ss.SSS; the UI only ever needs HH:mm. */
export declare function shortTime(value: unknown): string;
/** One human line for the trigger, so the list can show "每周二 07:00" not a raw rule. */
export declare function describeTrigger(entry: ScheduleEntry | null | undefined): string;
/** Full row for the task list: the host entry carries far more than the five fields the first version rendered. */
export declare function toTaskRowDetailed(entry: ScheduleEntry | null | undefined): TaskRowDetailed;
/** Same filter, richer rows. */
export declare function filterDtiTasksDetailed(items: unknown): TaskRowDetailed[];
