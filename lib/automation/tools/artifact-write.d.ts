/** Kinds a subagent may write. `report` is reserved for the lead. */
export type ArtifactKind = 'candidates_cn' | 'candidates_en' | 'candidates_github' | 'source_health' | 'verified_items' | 'verification_report' | 'analysis' | 'decisions' | 'work' | 'svg' | 'image';
/** Kinds only the lead may write (final report delivery). */
export type LeadArtifactKind = 'report';
export declare const SUBAGENT_ARTIFACT_KINDS: readonly ArtifactKind[];
export declare const ALL_ARTIFACT_KINDS: readonly (ArtifactKind | LeadArtifactKind)[];
/** Max file sizes (bytes). JSON artifacts are large but bounded. */
export declare const ARTIFACT_MAX_BYTES: Readonly<Record<string, number>>;
export interface ArtifactRef {
    readonly path: string;
    readonly sha256: string;
    readonly bytes: number;
    readonly kind: string;
    readonly runId: string;
}
export interface ArtifactWriteInput {
    readonly workspaceRoot: string;
    readonly runId: string;
    readonly kind: string;
    readonly content: unknown;
    readonly name?: string;
    readonly allowReport?: boolean;
}
/**
 * Resolve the on-disk path for one artifact. Pure path logic, exported for
 * tests: throws `invalidInput` with a stable reason code on anything unsafe.
 *
 * Layout:
 *   runs/<runId>/<canonical file>        for fixed kinds
 *   runs/<runId>/_work/<name>            for kind=work
 *   runs/<runId>/_work/<name>.svg        for kind=svg (name without extension)
 *   runs/<runId>/_work/<name>.<ext>      for kind=image (data URL; png/jpeg/webp/gif)
 *   reports/<name>.md                    for kind=report (lead only)
 */
export declare function artifactPath(input: ArtifactWriteInput): string;
/** Fixed filenames per kind, matching what the toolchain skills already use. */
export declare const CANONICAL_FILES: Readonly<Record<ArtifactKind, string>>;
/** Write one artifact, returning its reference. Atomic: temp file then rename. */
export declare function writeArtifact(input: ArtifactWriteInput): ArtifactRef;
/** Read the size of a file if it exists. */
export declare function fileBytes(path: string): number | undefined;
/** True when the path exists and is a regular file. */
export declare function fileExists(path: string): boolean;
