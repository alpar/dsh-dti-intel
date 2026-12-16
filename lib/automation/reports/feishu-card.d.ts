/** The scheduling facts a card needs; a `TaskTrigger` satisfies this shape. */
export interface CardSchedule {
    cadence?: unknown;
    time?: unknown;
    weekdays?: unknown;
    dayOfMonth?: unknown;
    timeZone?: unknown;
}
/** The fixed lead of every card subtitle. */
export declare const CARD_SUBTITLE_PREFIX = "DSH \u81EA\u52A8\u751F\u6210";
/** The footer line every DTI card carries; names the plugin as it ships today. */
export declare const CARD_NOTE = "\u672C\u6761\u7531 DTi \u65B0\u95FB\u60C5\u62A5\u7AD9\u81EA\u52A8\u5316\u4EFB\u52A1\u53D1\u9001";
/**
 * One card line. Header text is plain_text and multi-part cards append "（i/N）",
 * so a long heading is cut here rather than wrapping into two rows.
 */
export declare const CARD_TITLE_MAX = 100;
/** Where the card title came from, for logging and tests. */
export type CardTitleSource = 'override' | 'heading' | 'task';
/**
 * The schedule in card words: `每日 08:00`, `每周一 09:00`, `每月 1 日 10:00`,
 * `每月末 10:00`.
 *
 * The card keeps this compact form (no time zone, no raw cron) because the
 * subtitle is one line beside the generation stamp; the tasks page uses
 * `describeTrigger` for the fuller form with the zone and unknown kinds.
 * @param schedule - the task trigger, or nothing for an unscheduled delivery.
 * @returns the label, or '' when the trigger names no cadence.
 */
export declare function triggerLabel(schedule: CardSchedule | null | undefined): string;
/**
 * A local wall-clock stamp: `YYYY-MM-DD HH:mm`.
 *
 * en-CA with `hourCycle: 'h23'` is the only locale-independent way to get
 * zero-padded 24-hour parts; `zh-CN` renders midnight as 24:00.
 * @param date - the instant to stamp.
 * @param timeZone - IANA zone of the task; an unusable zone falls back to the host's.
 */
export declare function stampText(date: Date | number | string, timeZone?: unknown): string;
/**
 * The card title: the report's own opening heading, verbatim.
 *
 * Card and page must show the same words. The task-derived form
 * (`📰 <task name> <period>`) argued with the report whenever the task table was
 * unreadable — the header said `DTi情报站` while the report said
 * `数字孪生日报 2026-12-10`. It survives only as the fallback for a body with no
 * h1/h2, which no template produces.
 * @param content - the report body.
 * @param fallback - the task-derived title, used when the body has no heading.
 */
export declare function titleFromReport(content: unknown, fallback: string): {
    title: string;
    source: CardTitleSource;
};
/**
 * The task-derived title, for a report whose body opens without a heading.
 * @param reportName - the report filename (or path); its period token is kept.
 * @param taskName - the task's own name; `DTi情报站` when unknown.
 */
export declare function taskTitle(reportName: unknown, taskName: unknown): string;
/**
 * The subtitle: `DSH 自动生成 · <schedule> · <when the report was written>`.
 *
 * The stamp is the report file's mtime, not the send time: a card re-sent the
 * next morning still says when the report was actually produced. The schedule
 * label is dropped when the caller knows no trigger, so a manual send from an
 * unknown task reads `DSH 自动生成 · 2026-12-11 09:41` instead of guessing.
 * @param input.reportMtime - the report file's modification time.
 * @param input.schedule - the task trigger, when known.
 * @param input.scheduleLabel - an already-formatted label; wins over `schedule`
 *   so the CLI can pass what the prompt builder composed.
 * @param input.timeZone - stamp zone; wins over the trigger's own zone.
 * @param input.override - an explicit subtitle; used verbatim, no parts added.
 */
export declare function subtitleText(input: {
    reportMtime: Date | number | string;
    schedule?: CardSchedule | null;
    scheduleLabel?: string;
    timeZone?: string;
    override?: string;
}): string;
/** What the card says; the script and the page both read only this. */
export interface CardMeta {
    title: string;
    subtitle: string;
    note: string;
    titleSource: CardTitleSource;
}
/**
 * Compose the whole card header from one report and one task.
 * @param input.content - the report body.
 * @param input.reportName - filename, for the fallback title's period.
 * @param input.reportMtime - the report file's modification time.
 * @param input.schedule - the task trigger, when known.
 * @param input.scheduleLabel - an already-formatted schedule label.
 * @param input.timeZone - the stamp zone, when the caller knows it directly.
 * @param input.titleOverride - an explicit title; used verbatim.
 * @param input.subtitleOverride - an explicit subtitle; used verbatim.
 * @param input.note - footer text; defaults to the standard note.
 */
export declare function cardMeta(input: {
    content?: unknown;
    reportName?: unknown;
    reportMtime: Date | number | string;
    schedule?: CardSchedule | null;
    scheduleLabel?: string;
    timeZone?: string;
    taskName?: unknown;
    titleOverride?: unknown;
    subtitleOverride?: unknown;
    note?: unknown;
}): CardMeta;
/** Everything a delivery needs; the card is composed from it by the script. */
export interface DeliveryInput {
    /** Absolute path to the shipped script. */
    scriptPath: string;
    /** Report file to deliver. */
    reportPath: string;
    /** The task trigger, for the subtitle's schedule label. */
    schedule?: CardSchedule | null;
    /** Delivery target chat id; the script falls back to its own state. */
    chat?: string;
    /** Compose but do not send. */
    dryRun?: boolean;
}
/**
 * The argument list for one delivery, in a stable order.
 *
 * Both callers build their command through this: the page's test push and the
 * run prompt. A test that compares them therefore proves the two paths send the
 * same card instead of describing it twice. The trigger travels as facts
 * (`--schedule` label, `--time-zone`) because the script is a standalone
 * process: it cannot read the task table, which lives in the host's storage
 * domain.
 * @param input - the delivery facts.
 * @returns argv entries, already split, so no shell quoting is involved.
 */
export declare function deliveryArgs(input: DeliveryInput): string[];
/**
 * The delivery command as one line a caller can copy verbatim.
 * @param input - the delivery facts.
 * @returns `node "<script>" --report …`.
 */
export declare function deliveryCommandLine(input: DeliveryInput): string;
