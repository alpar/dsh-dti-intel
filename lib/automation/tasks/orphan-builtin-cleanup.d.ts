/** The table surface the cleanup uses. */
export interface TaskTableLike {
    delete(key: string): Promise<void>;
    entries(): IterableIterator<[string, unknown]>;
}
/** Where the cleanup reads and writes. */
export interface OrphanBuiltinCleanupOptions {
    /** Opens the tasks table; undefined when the host has no storage domain. */
    tableOrUndefined: () => TaskTableLike | undefined;
    /** The template ids that still ship, so a row can be judged against them. */
    templateIds: () => Iterable<string>;
    log: (level: string, message: string, detail?: unknown) => void;
}
/** The ids this pass removed, so the caller can log or assert on them. */
export interface OrphanBuiltinCleanupResult {
    removed: string[];
}
/**
 * Remove builtin task rows whose `sourceBuiltinId` has no definition.
 *
 * @param options - Table access, the live template id set, and a logger.
 * @returns the ids that were deleted, in table order.
 */
export declare function removeOrphanBuiltinTasks(options: OrphanBuiltinCleanupOptions): Promise<OrphanBuiltinCleanupResult>;
