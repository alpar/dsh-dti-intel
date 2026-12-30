import type { IncomingMessage } from 'node:http';
import { type TaskStore } from '../../automation/tasks/task-store.js';
import type { SourceStore } from '../../automation/sources/source-store.js';
import type { EntryProbeRecord, ProbeResult } from '../../automation/sources/types.js';
import type { StopTreeResult } from '../../automation/runs/session-tree.js';
import { type AutoResumeEvidence, type TurnSpan } from '../../automation/runs/session-log.js';
import { type TaskService } from '../../automation/tasks/task-service.js';
import type { ResolvedTask, TaskTrigger } from '../../automation/tasks/task-model.js';
import { type ReportRow, type TemplateRow } from '../server/index.js';
/** A page task row: the shape the Tasks tab has always rendered. */
export interface PageTaskRow {
    id: string;
    title: string;
    status: 'active' | 'paused';
    enabled: boolean;
    running: boolean;
    lastDeliveryStatus: string;
    kind: string;
    trigger: string;
    scheduledAt: string;
    nextRunAt: string;
    time: string;
    weekdays: number[];
    dayOfMonth: number | 'last' | undefined;
    timeZone: string;
    lastDelivery: {
        deliveredAt: string;
        status: string;
        targetSessionId?: string;
    } | null;
    createdAt: string;
    updatedAt: string;
    description: string;
    instruction: string;
    origin: string;
    state: string;
    category: string;
    workspace: string;
    workspaceTitle: string;
    mode: string;
    effectiveLimits: unknown;
    sourceBuiltinId: string | undefined;
    notifications: unknown;
}
/** Minimal session-controller surface used by the cancel route. */
export interface SessionControllerLike {
    cancel?: (input: {
        sessionId: string;
    }) => unknown;
}
/**
 * The host credentials service surface the settings page uses.
 *
 * Write-only by design: `describe` answers status and a mask, never the value,
 * so a page read cannot leak a token into the browser or a log line.
 */
export interface CredentialServiceLike {
    describe(ref: string): Promise<unknown>;
    set(ref: string, value: string): Promise<unknown>;
    unset(ref: string): Promise<unknown>;
}
/** Result of the page authorizer: 401/403/undefined. */
export type AuthorizeFn = (req: IncomingMessage) => number | undefined;
/** Options accepted by `createPageHandler`; unknown keys are ignored (legacy callers). */
export interface PageHandlerOptions {
    /** Workspace whose reports/runs/logs the page reads. */
    workspaceRoot?: unknown;
    /** The host's `tasks` table (storage domain); shared with the automation plane. */
    taskTable?: unknown;
    /** Awaited before the first table read, so an async domain open is visible. */
    taskReady?: unknown;
    /** The host's `reports` index table; absent means the page scans instead. */
    reportTable?: unknown;
    /** The host's `runs` table; absent means a directory of JSONL (tests). */
    runRoot?: unknown;
    /** The host's `scheduler` table; absent falls back to `runRoot`. */
    schedulerRoot?: unknown;
    /** A `tasks.json` from an older build, imported once when the table is empty. */
    legacyTaskFile?: unknown;
    bundledTemplateRoot?: unknown;
    runTask?: (task: ResolvedTask) => unknown;
    listWorkspaces?: () => unknown;
    getWorkspaceTitle?: (id: string) => unknown;
    listModes?: () => Promise<unknown> | unknown;
    authorize?: AuthorizeFn;
    /** Open one host file in its default application; tests inject a stub. */
    openPath?: (filePath: string) => Promise<void> | void;
    getSessionController?: () => SessionControllerLike | undefined;
    /** Host session directory (light cached headers) for whole-tree cost joins. */
    getSessionQuery?: () => unknown;
    /** Session-log root; tests inject a fixture, production follows DSH_HOME. */
    sessionsRoot?: unknown;
    /** dsh-cost-meter's service, when that plugin is mounted. */
    getCostMeter?: () => unknown;
    /** The host credentials service, when this profile exposes one. */
    getCredentials?: () => CredentialServiceLike | undefined;
    /**
     * Stop a session together with its subagent descendants and await the drain.
     * Cancelling a task run needs this: the root session's own turn is not the
     * whole run, and a live child would otherwise wake it again.
     *
     * The result distinguishes the two ways this can miss, because they mean
     * different things to a user: no Agent at all (`found: false`) versus an
     * Agent that simply holds no live turn (`found: true, canceled: false`).
     */
    stopSession?: (sessionId: string) => Promise<StopTreeResult> | StopTreeResult;
    getSchedulerStatus?: () => unknown;
    getHostCapabilities?: () => Record<string, unknown>;
    /** Source console store, shared with the automation plane's source gateway. */
    sourceStore?: unknown;
    /** Runs one adapter probe for the console's probe route. */
    probeSource?: (sourceId: string) => Promise<ProbeResult | undefined>;
    /**
     * Fetches every entry page of a manual channel.
     *
     * Kept separate from `probeSource` because the per-URL results must reach the
     * store, and because the page host owns the fetch dependencies (adapter,
     * credentials, timeout). The page layer only persists what this returns.
     */
    probeEntries?: (sourceId: string, onEntryDone?: (entry: EntryProbeRecord, done: number, total: number) => void) => Promise<{
        probe: ProbeResult;
        entries: Record<string, EntryProbeRecord>;
        entriesAt: string;
    } | undefined>;
    [key: string]: unknown;
}
/** One dispatched request; `body()` is lazy so read-only routes never buffer. */
export interface PageRequest {
    readonly method: 'GET' | 'POST';
    readonly url: URL;
    readonly params: Readonly<Record<string, string>>;
    body(): Promise<Record<string, unknown>>;
    json(status: number, body: unknown): void;
    html(status: number, body: string): void;
}
export type PageHandler = (request: PageRequest) => Promise<void> | void;
export type PageHandlers = Record<string, PageHandler>;
/** The shared dependency slice every service factory receives. */
export interface PageContext {
    /**
     * The workspace the page reads run artifacts from. Reports, runs and logs are
     * workspace-owned, so this is one workspace, not a plugin-wide root.
     */
    readonly workspaceRoot: string;
    readonly reportRoot: string;
    /**
     * Every workspace that may own reports, derived from the task table.
     *
     * A run writes into its own workspace, so the board has to look across all of
     * them; a single directory no longer describes where reports live.
     */
    reportRoots(): Promise<string[]>;
    /** Refresh the report index in the storage domain from the workspaces. */
    syncReportIndex(): Promise<void>;
    /** The report index rows, newest first. */
    reportIndex(): Promise<ReportRow[]>;
    /** Await the storage domain before reading run records. */
    readyRuns(): Promise<void>;
    /** Repair run rows whose session pointer is missing (once per process). */
    syncRunSessionLinks(): Promise<void>;
    /** The domain's `scheduler` table. */
    readonly schedulerRoot: {
        get(key: string): unknown;
    } | undefined;
    /** Every workspace that may own a report or a log, derived from the task table. */
    runRoots(): Promise<string[]>;
    readonly logRoot: string;
    /** The domain's `runs` table: the only source of run records. */
    readonly runRoot: {
        get(key: string): unknown;
        entries(): IterableIterator<[string, unknown]>;
    } | undefined;
    readonly templateRoot: string;
    readonly bundledTemplateRoot: string;
    readonly runScanLimit: number;
    readonly profileName: string;
    hostCapabilities(): Record<string, unknown>;
    readonly taskStore: TaskStore;
    getTaskService(): Promise<TaskService>;
    listPageTasks(): Promise<PageTaskRow[]>;
    /** Dormant builtin rows for the template catalog, task-shaped. */
    listPageTemplates(): Promise<PageTaskRow[]>;
    listAllTemplates(): TemplateRow[];
    triggerFromTiming(timing: unknown, fallbackZone?: string): TaskTrigger | undefined;
    listWorkspaces(): unknown[];
    getWorkspaceTitle(id: string): string;
    listModes(): Promise<unknown[]>;
    getSessionController(): SessionControllerLike | undefined;
    /** Host session directory for whole-tree cost joins, when the host exposes it. */
    getSessionQuery(): unknown;
    /** Host auto-resume evidence for one session, read from its durable log. */
    autoResumeOf(sessionId: string, runId?: string): AutoResumeEvidence | undefined;
    /** Per-turn spans for one session, read from its durable log when a run record lacks them. */
    turnSegmentsOf(sessionId: string): TurnSpan[];
    /** dsh-cost-meter's service, or undefined when that plugin is not installed. */
    getCostMeter(): unknown;
    /**
     * The host credentials service (encrypted record store), or undefined when
     * this profile has none. The settings page writes secrets through it so a
     * token never travels as an environment variable or an argv entry.
     */
    getCredentials(): CredentialServiceLike | undefined;
    /**
     * Stop a live session *and the subagent sessions it spawned*, then wait for
     * that tree to drain.
     *
     * A task run is a tree, not one session: the lead session delegates work to
     * subagents, which are independent host sessions. `sessionController.cancel`
     * only stops the session it is given, so cancelling the root left children
     * running — and their completion notices later woke the cancelled run into a
     * second, full turn. This mirrors CapGen's runner: cancel the root, then
     * `subagents.drainDescendants([root])`, which closes tree admission so a
     * late child notice is injected instead of waking the session. The result
     * separates "no live Agent for the id" (fall back to the controller) from
     * "Agent found but idle" (nothing left to cancel, so do not claim success).
     */
    stopSession(sessionId: string): Promise<StopTreeResult>;
    /** Hand one rendered report file to the OS default browser. */
    openPath(filePath: string): Promise<void> | void;
    getSchedulerStatus?(): unknown;
    getDefaultSchedule?(): {
        daily: string;
        weekly: string;
    };
    readonly defaultSchedule: {
        daily: string;
        weekly: string;
    };
    /** Source console store (shared with the source gateway). */
    readonly sourceStore?: SourceStore;
    /** Runs one source probe via its adapter; undefined when no probe exists. */
    probeSource?(sourceId: string): Promise<ProbeResult | undefined>;
    /** Fetches every entry page of a manual channel and returns per-URL results. */
    probeEntries?(sourceId: string, onEntryDone?: (entry: EntryProbeRecord, done: number, total: number) => void): Promise<{
        probe: ProbeResult;
        entries: Record<string, EntryProbeRecord>;
        entriesAt: string;
    } | undefined>;
}
/** Assemble the page context once; services never re-derive these paths. */
export declare function createPageContext(options: PageHandlerOptions): PageContext;
