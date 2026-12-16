/**
 * One-time workspace move.
 *
 * Records still pointing at an old workspace directory are repointed to the
 * new one: `workspacePath` on runs and reports, and the registered workspace id
 * on tasks. The move is idempotent — after it nothing matches `from`, so a
 * restart does nothing.
 *
 * Task records hold a workspace *id*, not a path. The id is resolved through
 * the host's workspace registry, so a task never ends up pointing at a
 * registration that does not exist: when the target registration is missing,
 * tasks are left alone and the caller gets a warning.
 */
/** The table surface this move uses. */
export interface WorkspaceTableLike {
    put(key: string, value: unknown): Promise<void>;
    entries(): IterableIterator<[string, unknown]>;
}
/** The registry slice this move reads. */
export interface WorkspaceRegistryLike {
    list?: () => Array<{
        id?: string;
        path?: string;
        title?: string;
    }>;
}
/** Where the move reads and writes. */
export interface WorkspaceMigrationOptions {
    /** Old workspace path, absolute. */
    from: string;
    /** New workspace path, absolute. */
    to: string;
    /** Opens one domain table by name; undefined when the table is unavailable. */
    tableOrUndefined: (name: 'reports' | 'runs' | 'tasks') => unknown;
    /** Host workspace registry, used to map the task's workspace id. */
    registry?: WorkspaceRegistryLike;
    log: (level: string, message: string, detail?: unknown) => void;
}
/**
 * Repoint task, run and report records from `from` to `to`.
 *
 * Reports and runs store the workspace path directly. Tasks store the registry
 * id, so the id is looked up on both sides first. Nothing is written for a
 * record that already points at `to`, which is what makes a restart a no-op.
 * @param options - paths, table access, registry and logger.
 * @returns how many records were repointed.
 */
export declare function migrateWorkspaceRecords(options: WorkspaceMigrationOptions): Promise<number>;
