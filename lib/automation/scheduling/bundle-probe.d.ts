export interface BundleEnabledProbeOptions {
    /** Package name whose presence in the profile's bundle list is checked. */
    packageName?: string;
    /** Environment the host runs with; several profile variables are read. */
    env?: Record<string, string | undefined>;
    /** Process argv, scanned for the profile directory the launcher passes. */
    argv?: readonly string[];
    /** Explicit profile directory; overrides everything else. */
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
/**
 * The profile directory the host runs from, or '' when it cannot be derived.
 *
 * Order matters and each source was observed on a real host:
 * - `DSH_PROFILE_DIR` / `DSH_PROFILE_HOME`: explicit, used when the launcher sets them.
 * - `DSH_PROFILE` + `DSH_HOME`: CLI profiles (the `dti-web` debug instance).
 * - argv: the Desktop app passes the profile directory as an argument and sets
 *   NEITHER `DSH_PROFILE` nor `DSH_PROFILE_DIR` — reading only the variables
 *   left the probe permanently at "cannot tell" in the app users actually run.
 */
export declare function profileDirOf(env?: Record<string, string | undefined>, argv?: readonly string[]): string;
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
 * Answers "is this bundle still enabled": `true` means keep running, `false`
 * means the plugin was disabled, and `undefined` means "cannot tell" — keep
 * running, because stopping a scheduler on a guess would silently disable
 * scheduling on an unusual host.
 */
export declare function createBundleEnabledProbe(options: BundleEnabledProbeOptions): () => boolean | undefined;
