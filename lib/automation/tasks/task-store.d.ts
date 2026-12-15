import type { ResolvedTask, TaskSettings } from './task-model.js';
/** Stored row: known fields are repaired on read, unknown fields pass through. */
export interface TaskRow {
    [key: string]: unknown;
    id?: string;
    createdAt?: string;
    updatedAt?: string;
    origin?: string;
    state?: string;
    category?: unknown;
    limits?: unknown;
    custom?: unknown;
    overrides?: unknown;
    sourceBuiltinId?: unknown;
    trigger?: unknown;
    ownSchedule?: boolean;
    carrierId?: unknown;
}
/**
 * The table this store reads and writes. Structural so the store never imports
 * the host's storage package: `ctx.storageDomain.open()` answers this shape.
 */
export interface TaskTable {
    get(key: string): unknown;
    put(key: string, value: unknown): Promise<void>;
    delete(key: string): Promise<void>;
    entries(): IterableIterator<[string, unknown]>;
}
export interface TaskStoreOptions {
    /**
     * Resolves the host's `tasks` table. A function, not the table itself: the
     * domain opens asynchronously, and a store constructed at `apply()` time would
     * otherwise capture "not open yet" as "no table".
     */
    table: () => TaskTable;
    /**
     * Awaited before the first read, so the table function sees the opened
     * domain. Absent means the table is already available.
     */
    ready?: () => Promise<void>;
    /**
     * A `tasks.json` from an older build, read only by {@link importLegacy}.
     *
     * Deliberately not read on load: an empty table is equally what a fresh
     * install and a test fixture have, and importing there would hand a test the
     * live install's tasks. The migration is an explicit step.
     */
    legacyFile?: unknown;
    now?: () => number;
}
/** The store contract task-service is written against. */
export interface TaskStore {
    list(): Promise<TaskRow[]>;
    get(id: unknown): Promise<TaskRow | undefined>;
    put(input: unknown): Promise<TaskRow>;
    patch(id: unknown, patcher: (row: TaskRow) => TaskRow): Promise<TaskRow | undefined>;
    remove(id: unknown): Promise<boolean>;
    /** Import an older build's `tasks.json`; see {@link TaskStore.importLegacy}. */
    importLegacy(): Promise<number>;
    resolvedFor(row: unknown, definition: unknown, settings?: TaskSettings): ResolvedTask;
    readonly file: string;
}
export declare function createTaskStore(options: TaskStoreOptions): TaskStore;
