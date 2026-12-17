export interface BundleEnabledProbeOptions {
    /** Package name whose presence in the profile's bundle list is checked. */
    packageName?: string;
    /** Environment the host runs with; `DSH_HOME` and `DSH_PROFILE` are read. */
    env?: Record<string, string | undefined>;
    /** Explicit profile directory; overrides the env-derived one. */
    profileDir?: string;
    /** Existence check, injected so tests need no real filesystem. */
    exists?: (path: string) => boolean;
    /** File reader, injected for the same reason. */
    readFile?: (path: string) => string;
}
/**
 * This package's name, read from its own manifest.
 *
 * Read rather than hard-coded: a rename in package.json would otherwise leave
 * the probe comparing the wrong name and stopping the scheduler immediately.
 * An unreadable manifest yields '', which the probe treats as "cannot tell".
 */
export declare function ownPackageName(): string;
/** The profile directory the host runs from, or '' when it cannot be derived. */
export declare function profileDirOf(env?: Record<string, string | undefined>): string;
/**
 * Read the profile's enabled bundle names.
 *
 * Returns undefined when the manifest cannot be read: an unknown profile must
 * never be read as "disabled", or a host whose layout differs from this guess
 * would stop its scheduler for no reason.
 */
export declare function enabledBundlesOf(options: BundleEnabledProbeOptions): string[] | undefined;
/**
 * Build the guard the scheduler asks before each tick.
 *
 * `undefined` means "cannot tell": the caller keeps running, because stopping a
 * scheduler on a guess would silently disable scheduling on an unusual host.
 */
export declare function createBundleEnabledProbe(options: BundleEnabledProbeOptions): () => boolean | undefined;
