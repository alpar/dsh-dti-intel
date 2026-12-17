export declare const PIPELINE_DIRNAME = "digital-twin-intel-pipeline";
export declare const ROOT_ENV = "DTI_PIPELINE_ROOT";
export declare const LEGACY_ROOT_ENV = "HERMES_HOME";
/** Marker used in shipped docs and templates; never a real filesystem path. */
export declare const ROOT_PLACEHOLDER = "<PIPELINE_ROOT>";
export type EnvLike = Record<string, string | undefined>;
export type ExistsFn = (path: string) => boolean;
/** Structural subset of `Dirent`, so tests can pass plain objects. */
export interface DirEntryLike {
    name: string;
    isDirectory(): boolean;
    isSymbolicLink(): boolean;
}
export interface CommonOptions {
    env?: EnvLike;
    home?: string;
    exists?: ExistsFn;
    listing?: readonly DirEntryLike[];
}
export interface ResolveOptions extends CommonOptions {
    envKey?: string;
}
export interface NormalizeOptions {
    env?: EnvLike;
    home?: string;
}
interface TestHooks {
    pathTail(value: unknown): string;
    firstExisting(candidates: readonly string[], exists: ExistsFn): string;
}
/**
 * The root a deployment explicitly configured, or '' when it configured none.
 *
 * '' is the normal answer. A run's files belong to the Workspace its session
 * runs in, and the sandbox's writable boundary IS that workspace. A second root
 * outside it can only be written after an escalation, which an unattended run
 * is forbidden to request — so defaulting to one guaranteed a denial on every
 * run that touched it. This reads only what an operator spelled out.
 */
export declare function explicitPipelineRoot(env?: EnvLike, home?: string): string;
/**
 * The fixed root older builds wrote to (`~/.dsh/automation/<dirname>`).
 *
 * A migration source only, never a destination: an install upgraded from those
 * builds keeps its task table, runs and reports there, so the first read has to
 * find them once and move them into the workspace. New runs never write here.
 */
export declare function legacyPipelineRoot(_env?: EnvLike, home?: string): string;
/**
 * The root a caller may still be pointed at, for one-time migration reads.
 *
 * Empty means "nothing to migrate": a fresh install has no legacy directory.
 * Callers must treat the value as read-only and never as a write target.
 */
export declare function migrationRoot(env?: EnvLike, home?: string): string;
export declare function expandHome(value: unknown, home?: string): string;
/** Distinct profile roots: the active one plus every installed profile. */
export declare function profileDirs(env?: EnvLike, home?: string, listing?: readonly DirEntryLike[]): string[];
/** Find a profile-local binary without assuming the profile is named "desktop". */
export declare function resolveProfileBin(name: string, options?: ResolveOptions): string;
/** Find an installed package directory across profiles. */
export declare function resolveProfilePackage(packageName: string, options?: ResolveOptions): string;
/**
 * Rewrite a stale pipeline root found inside text to `target`.
 *
 * This exists only to clean up text written by older builds: a stored task may
 * still carry the machine-specific root it was created with. `target` is
 * required, because the honest destination is always the caller's own
 * workspace — there is no deployment-wide default left to fall back to. With no
 * target the text is returned untouched rather than rewritten to a path nobody
 * chose.
 * @param text - text that may embed an old root.
 * @param target - the workspace path to rewrite onto; '' leaves the text alone.
 * @param options - environment/home overrides for the legacy spellings.
 * @returns the text with every old root spelling replaced.
 */
export declare function normalizePipelinePaths(text: unknown, target?: string, options?: NormalizeOptions): string;
export declare function displayPath(path: unknown, home?: string): string;
/**
 * Absolute path of the Feishu delivery script this package ships.
 *
 * The script is a tool, not a run artifact, so every caller must name this one
 * file rather than search for a copy: a run that found an older copy in its
 * `_work/` directory sent a card with yesterday's title and no date, while the
 * settings page (which resolved the shipped script) sent the correct one. It
 * lives inside the delivery skill, so the capability and its procedure ship as
 * one unit; the path is derived from this module's own location, so a symlinked
 * install, a checkout and a packaged profile all resolve to the same file.
 * @returns the absolute script path; it is not checked for existence here.
 */
export declare function sendScriptPath(): string;
/**
 * Markdown templates shipped inside this package (`lib/automation/templates`
 * after build). Same location derivation wherever a consumer runs.
 */
export declare function bundledTemplateDir(): string;
/**
 * Absolute path of the pictorial footer whale SVG this package ships.
 *
 * The detailed vector is ~220 KB of path data, far too large to keep as a
 * source constant, so it ships as an asset next to the preset and the pictorial
 * renderer inlines it at render time (with a small built-in fallback when the
 * file is missing). Same derivation rule as `sendScriptPath`: from this
 * module's own location, so checkout, symlinked install and packaged profile
 * all resolve to the same file.
 * @returns the absolute asset path; it is not checked for existence here.
 */
export declare function pictorialWhalePath(): string;
export declare const __test__: TestHooks;
export {};
