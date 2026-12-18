export interface ArtifactReadRef {
    readonly path: string;
    readonly sha256: string;
    readonly bytes: number;
}
/** Resolve a workspace-relative path and prove it stays inside the root. */
export declare function containedPath(workspaceRoot: string, rel: string): string;
/** Hash and size for a file inside the workspace. */
export declare function readArtifact(workspaceRoot: string, rel: string): ArtifactReadRef;
/** Read a workspace text file (bounded). */
export declare function readArtifactText(workspaceRoot: string, rel: string, maxBytes?: number): string;
