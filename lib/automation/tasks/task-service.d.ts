import type { ResolvedTask } from './task-model.js';
import type { TaskStore } from './task-store.js';
export declare const TASK_PREFIX = "[DTI] ";
/** Options accepted by the task service; the store is the only hard dependency. */
export interface TaskServiceOptions {
    store: TaskStore;
    definitions?: Map<string, unknown> | unknown;
    now?: () => number;
    settings?: unknown;
    profileName?: unknown;
    runTask?: (task: ResolvedTask) => unknown | Promise<unknown>;
    /**
     * Resolve the workspace path a task runs in.
     *
     * The prompt preview must show what a run would actually receive, and a run's
     * paths are rewritten onto its workspace. Without this the preview kept the
     * retired fixed root while the live run pointed at a workspace — the two
     * disagreed, and the preview was the one a user read.
     */
    workspacePathFor?: (task: ResolvedTask) => Promise<string> | string;
}
/** The service surface returned to tools and page handlers. */
export interface TaskService {
    list(): Promise<ResolvedTask[]>;
    /** Dormant builtin rows resolved for the template catalog. Seeds them first. */
    listTemplates(): Promise<ResolvedTask[]>;
    get(id: unknown): Promise<ResolvedTask | undefined>;
    create(wire: unknown): Promise<ResolvedTask>;
    enableTemplate(builtinId: unknown): Promise<ResolvedTask>;
    copy(id: unknown): Promise<ResolvedTask>;
    patch(id: unknown, wire: unknown): Promise<ResolvedTask>;
    setState(id: unknown, state: unknown): Promise<ResolvedTask>;
    syncTemplate(id: unknown): Promise<ResolvedTask>;
    hibernate(id: unknown): Promise<ResolvedTask>;
    remove(id: unknown): Promise<boolean>;
    run(id: unknown): Promise<unknown>;
    promptFor(resolved: ResolvedTask, runId?: string): Promise<string>;
    carrierPrefix: string;
}
/** Strip the DTI prefix for display, without mutating the stored title. */
export declare function displayTitle(carrier: unknown): string;
export declare function createTaskService(options: TaskServiceOptions): TaskService;
