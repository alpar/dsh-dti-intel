import type { DshContext, RunTaskOptions, SessionRunRecord, TaskRecord, TaskRunState } from './session-runner-support.js';
export type { AgentLike, DshContext, RunErrorEntry, RunTaskOptions, RuntimeLike, SchedulerStateLike, SessionControllerLike, SessionLike, SessionRunRecord, TaskRecord, TaskRunState, WorkspaceInfo, } from './session-runner-support.js';
/**
 * Process-wide run state shared by every execution surface (the page's manual
 * run and the task scheduler) because both import this module once per host.
 * `active` is the single-flight guard: one task can never be started twice in
 * the same process, even if a scheduled catch-up fires while a manual run is
 * still alive. `lastFinishedAt` lets the scheduler treat a manual run as the
 * day's fire so it does not catch up behind it.
 */
export declare const taskRunState: TaskRunState;
/** Share the scheduler's in-memory state so a manual run advances it too. */
export declare function bindSchedulerState(state: unknown): void;
/** Whether a task currently owns a live run in this process. */
export declare function isTaskRunning(taskId: unknown): boolean;
/**
 * Create and drive one run. Returns the same record shape as the wave runner.
 * `trigger` is `scheduled` for scheduler runs and `manual` for page actions.
 */
export declare function runTaskInNewSession(ctx: DshContext, task: TaskRecord, options?: RunTaskOptions): Promise<SessionRunRecord>;
