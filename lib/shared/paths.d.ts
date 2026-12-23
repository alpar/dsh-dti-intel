/**
 * Canonical form of a workspace path: the real path when it exists, otherwise
 * a lexically normalised absolute path. An empty or blank value stays empty.
 */
export declare function canonicalWorkspacePath(value: unknown): string;
