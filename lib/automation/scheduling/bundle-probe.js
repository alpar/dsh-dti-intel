/**
 * Whether this plugin's bundle is still enabled in the running profile.
 *
 * The plugin manager's "enable DTi" switch removes the bundle from the
 * profile's `dsh.profile.bundles` list (and reloads the host tree) but does not
 * dispose a preset's standing composition: an Agent that already joined the
 * preset keeps that fiber alive. A scheduler started inside such a fiber
 * therefore survives the switch, keeps ticking, and keeps renewing its owner
 * lease. `ctx.effect` cannot cover this because its disposer only runs when the
 * fiber itself unloads.
 *
 * So the scheduler asks this probe on every tick. Once the bundle is gone it
 * stops itself, which clears the interval and releases the lease.
 */
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
/**
 * This package's name, read from its own manifest.
 *
 * Read rather than hard-coded: a rename in package.json would otherwise leave
 * the probe comparing the wrong name and stopping the scheduler immediately.
 * An unreadable manifest yields '', which the probe treats as "cannot tell".
 */
export function ownPackageName() {
    try {
        const here = dirname(fileURLToPath(import.meta.url));
        // lib/automation/scheduling -> package root
        const manifest = join(here, '..', '..', '..', 'package.json');
        const parsed = JSON.parse(readFileSync(manifest, 'utf8'));
        return typeof parsed.name === 'string' ? parsed.name : '';
    }
    catch {
        return '';
    }
}
/** The profile directory the host runs from, or '' when it cannot be derived. */
export function profileDirOf(env = process.env) {
    const explicit = String(env.DSH_PROFILE_HOME || '').trim();
    if (explicit.length > 0)
        return normalize(resolve(explicit));
    const profile = String(env.DSH_PROFILE || '').trim();
    if (profile.length === 0)
        return '';
    const home = String(env.DSH_HOME || '').trim();
    const base = home.length > 0 ? home : join(homedir(), '.dsh');
    return normalize(resolve(join(base, 'profiles', profile)));
}
/**
 * Read the profile's enabled bundle names.
 *
 * Returns undefined when the manifest cannot be read: an unknown profile must
 * never be read as "disabled", or a host whose layout differs from this guess
 * would stop its scheduler for no reason.
 */
export function enabledBundlesOf(options) {
    const dir = options.profileDir !== undefined && options.profileDir.length > 0
        ? options.profileDir
        : profileDirOf(options.env);
    if (dir.length === 0)
        return undefined;
    const manifestPath = join(dir, 'package.json');
    const exists = options.exists ?? existsSync;
    if (!exists(manifestPath))
        return undefined;
    try {
        const read = options.readFile ?? ((path) => readFileSync(path, 'utf8'));
        const parsed = JSON.parse(read(manifestPath));
        const dsh = parsed.dsh;
        const profile = dsh?.profile;
        const bundles = profile?.bundles;
        if (!Array.isArray(bundles))
            return undefined;
        return bundles.map(name => String(name));
    }
    catch {
        return undefined;
    }
}
/**
 * Build the guard the scheduler asks before each tick.
 *
 * `undefined` means "cannot tell": the caller keeps running, because stopping a
 * scheduler on a guess would silently disable scheduling on an unusual host.
 */
export function createBundleEnabledProbe(options) {
    const name = options.packageName !== undefined && options.packageName.length > 0
        ? options.packageName
        : ownPackageName();
    return () => {
        if (name.length === 0)
            return undefined;
        const bundles = enabledBundlesOf(options);
        if (bundles === undefined)
            return undefined;
        return bundles.includes(name);
    };
}
