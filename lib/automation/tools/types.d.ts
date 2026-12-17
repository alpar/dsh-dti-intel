/**
 * Shared contracts for the automation tool families.
 *
 * Tool modules receive a narrow `ToolDeps` bundle so they never reach into the
 * plugin config or host context directly; the plugin entry owns assembly.
 */
import type { Template } from '../tasks/template-engine.js';
import type { TaskService } from '../tasks/task-service.js';
export { isObjectLike } from '../../shared/guards.js';
/** Minimal tool registry contract used by this module. */
export interface ToolRegistryLike {
    register: (tool: unknown) => unknown;
}
/** Minimal credentials service contract used by the secret tools. */
export interface CredentialsLike {
    describe: (ref: string) => Promise<unknown>;
    set: (ref: string, value: string) => Promise<unknown>;
    unset: (ref: string) => Promise<unknown>;
}
export interface PluginLoggerLike {
    [level: string]: unknown;
}
/** Minimal host context: only the services this plugin actually touches. */
export interface PluginContext {
    [key: string]: unknown;
    tools: ToolRegistryLike;
    credentials: CredentialsLike;
    logger?: PluginLoggerLike;
    get?: (name: string) => unknown;
    on?: (event: string, handler: (payload: unknown) => void) => unknown;
    /** Register a cleanup callback; called when the plugin scope is disposed. */
    effect?: (fn: () => unknown, label?: string) => unknown;
    dtiScheduler?: unknown;
}
/** Resolved plugin config handed to `apply`; schema defaults fill the rest. */
export interface AutomationConfig {
    templateDir: string;
    /**
     * Workspace used when a run has no workspace of its own (a headless host, or
     * a task created before workspaces were required). A run's files always land
     * in its workspace; this is only the fallback for "no workspace at all".
     */
    defaultCwd: string;
    /** Older build's `tasks.json` to import once; empty means none. */
    legacyTaskFile?: string;
    timezone?: string;
    locale?: string;
    useOwnScheduler?: boolean;
    schedulerIntervalMs?: number;
    schedulerLeaseMs?: number;
    subagentProvider?: string;
    /**
     * One-time workspace move: records pointing at this path are repointed to
     * `workspaceMigrationTo`. Empty means no migration. Paths are absolute.
     */
    workspaceMigrationFrom?: string;
    /** Destination of the one-time workspace move. */
    workspaceMigrationTo?: string;
}
/** Config slice the tools read (preview timezone only). */
export interface ToolConfig {
    timezone?: string;
}
export type Translator = (key: unknown, vars?: Record<string, unknown>) => string;
/** Everything a tool family needs from the assembled plugin runtime. */
export interface ToolDeps {
    t: Translator;
    log: (level: string, message: string, detail?: unknown) => void;
    templates: () => Promise<Template[]>;
    service: () => Promise<TaskService>;
    /** Directories that may hold run records, for startup reconciliation. */
    runRoots?: () => string[];
    config: ToolConfig;
    credentials: CredentialsLike;
    /**
     * Migrate retired scheduler watermarks on request.
     *
     * Exposed as an explicit action: a missing watermark makes the scheduler
     * catch a task up, so the operator must be the one to decide that a migration
     * is what they want.
     */
    importSchedulerState?: (options?: {
        dryRun?: boolean;
    }) => Promise<{
        imported: string[];
        skipped: string[];
        source: string;
    }>;
}
/** JSON tool output renderer shared by every automation tool. */
export declare const renderJson: (_args: unknown, value: unknown) => Array<{
    type: string;
    text: string;
}>;
