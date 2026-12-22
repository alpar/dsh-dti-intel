/**
 * DTI task model. Pure functions, no DSH imports.
 *
 * Structure follows CapGen's three-layer schema idea (wire / stored / resolved),
 * adapted to DTI's reality: the host `schedule` service owns the trigger and
 * execution carrier, while DTI keeps the richer task metadata in a sidecar.
 *
 * A stored task therefore splits in two:
 *   - carrier  : host schedule entry (id/title/prompt/timing/target/status)
 *   - metadata : DTI sidecar record (origin/state/category/limits/overrides...)
 * `resolveTask` merges them into the single shape the page and prompt builder use.
 */
/** DTI task classes. These select the generic output guidance in prompt-builder. */
export declare const CATEGORIES: readonly string[];
export declare const DEFAULT_CATEGORY = "research";
export declare const ORIGINS: readonly string[];
export declare const STATES: readonly string[];
/** Every DTI-owned title carries this prefix; it is the plugin's only title marker. */
export declare const TASK_PREFIX = "[DTI] ";
/** One numeric limits block; every field is required after normalization. */
export interface TaskLimits {
    runTimeoutMinutes: number;
    idleTimeoutMinutes: number;
    maxSteps: number;
    maxToolCalls: number;
}
export type LimitKey = keyof TaskLimits;
/** Wire limits bounds (CapGen parity). */
export declare const LIMIT_BOUNDS: Readonly<Record<LimitKey, readonly [number, number]>>;
/** Code defaults; a task whose limits equal these does not persist them. */
export declare const LIMIT_DEFAULTS: Readonly<TaskLimits>;
export declare const NOTIFICATION_DEFAULTS: Readonly<NotificationSettings>;
export declare const TITLE_MAX = 120;
export declare const DESCRIPTION_MAX = 500;
export declare const INSTRUCTION_MAX = 12000;
/** Notification switches stored per task. */
export interface NotificationSettings {
    inApp: boolean;
    onFailure: boolean;
    onSuccess: boolean;
    feishu: boolean;
    [key: string]: unknown;
}
export type TriggerCadence = 'daily' | 'weekly' | 'monthly' | 'once';
/** Trigger shape accepted by the host schedule and the template loader. */
export interface TaskTrigger {
    cadence: TriggerCadence;
    time: string;
    timeZone: string;
    weekdays?: number[];
    dayOfMonth?: number | 'last';
    /** `once` only: the calendar day it fires on, `YYYY-MM-DD`. */
    date?: string;
}
/** Settings card values may shift the inherited limit defaults. */
export type TaskSettings = Record<string, unknown>;
export type TaskOrigin = 'builtin' | 'custom';
export type TaskState = 'dormant' | 'active' | 'paused';
/** The resolved shape used by the page and prompt builder. */
export interface ResolvedTask {
    id: string;
    origin: TaskOrigin;
    /**
     * The builtin definition this task came from; absent for a custom task.
     *
     * Optional rather than `string | undefined` on purpose: the property must not
     * be present at all when there is no source, or serialising the row for a tool
     * result fails the lossless-JSON check. See `resolveTask`.
     */
    sourceBuiltinId?: string;
    state: TaskState;
    category: string;
    title: string;
    description: string;
    workspace: string;
    workspaceTitle: string;
    mode: string;
    trigger: TaskTrigger;
    instruction: string;
    /** The deliverable path the template declares, placeholders unresolved. */
    output?: string;
    /** Pinned limits, absent when the task inherits the card defaults. */
    limits?: TaskLimits;
    effectiveLimits: TaskLimits;
    notifications: NotificationSettings;
    createdAt: string;
    updatedAt: string;
    context?: string;
    templateVersion?: number;
}
/** Base config returned for a brand-new custom task. */
export interface DefaultCustomConfig {
    origin: 'custom';
    state: 'active';
    category: string;
    title: string;
    description: string;
    instruction: string;
    workspace: string;
    workspaceTitle: string;
    mode: string;
    trigger: TaskTrigger;
    limits: undefined;
    notifications: NotificationSettings;
}
/** Stored sidecar patch: builtin edits land in `overrides`, custom in `custom`. */
export interface StoredPatch {
    overrides?: Record<string, unknown>;
    custom?: Record<string, unknown>;
}
/** Source shape accepted by `copyAsMine`; `resolveTask` returns a superset. */
export interface CopySource {
    id?: unknown;
    sourceBuiltinId?: unknown;
    category?: unknown;
    title?: unknown;
    description?: unknown;
    instruction?: unknown;
    /** Plugin-owned scaffolding carried as the background section. */
    context?: unknown;
    /** The template's declared deliverable path, placeholders unresolved. */
    output?: unknown;
    workspace?: unknown;
    workspaceTitle?: unknown;
    mode?: unknown;
    trigger?: unknown;
    limits?: unknown;
    notifications?: unknown;
}
export interface CopyTask {
    id: string;
    origin: 'custom';
    sourceBuiltinId: string;
    state: 'paused';
    custom: {
        category: unknown;
        title: string;
        description: unknown;
        instruction: unknown;
        context?: unknown;
        output?: unknown;
        workspace: unknown;
        workspaceTitle: unknown;
        mode: unknown;
        trigger: unknown;
        limits: unknown;
        notifications: unknown;
    };
    trigger?: TaskTrigger;
    ownSchedule?: boolean;
    category?: string;
}
export declare function clamp(value: unknown, min: number, max: number, fallback: number): number;
/** Normalize a wire limits block. Null/empty means "inherit" (undefined). */
export declare function normalizeLimits(input?: unknown, settings?: TaskSettings): TaskLimits;
/** True when a limits block equals the inherited defaults -> do not persist. */
export declare function limitsAreDefault(limits?: unknown, settings?: TaskSettings): boolean;
/**
 * Trigger shape accepted by the host schedule. Cadence is the DTI-level class;
 * `timing` is the concrete host rule. We keep both so the model can render the
 * guidance and the carrier can be created without re-deriving the rule.
 */
export declare function normalizeTrigger(input?: unknown): TaskTrigger;
/** Minimal validation for the wire layer. Returns a field->message map. */
export declare function validateWire(input?: unknown): Record<string, string>;
/** Base config for a brand-new custom task. */
export declare function defaultCustomConfig(_settings?: TaskSettings): DefaultCustomConfig;
/**
 * Resolve a stored task into the shape used by the page and prompt builder.
 * Precedence: base (custom config or builtin definition) -> overrides -> runtime.
 */
export declare function resolveTask(stored?: unknown, definition?: unknown, settings?: TaskSettings): ResolvedTask;
/**
 * Build a sidecar patch from a wire edit. For builtin tasks only changed fields
 * go into overrides; custom tasks merge into `custom`. Limits equal to defaults
 * are dropped so the task keeps following the settings card.
 */
export declare function buildStoredPatch(wire?: unknown, origin?: unknown, settings?: TaskSettings, current?: unknown): StoredPatch;
/** Structural equality for plain JSON values; overrides are always JSON. */
export declare function isDeepEqual(left: unknown, right: unknown): boolean;
/** Copy a builtin into an editable custom task (CapGen copy-as-mine parity). */
export declare function copyAsMine(resolved: CopySource, id?: unknown): CopyTask;
