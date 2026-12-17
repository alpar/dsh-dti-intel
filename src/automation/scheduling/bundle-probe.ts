/**
 * Whether this plugin's bundle is still enabled in the running profile.
 *
 * The plugin manager's enable switch removes the bundle from the profile's
 * `dsh.profile.bundles` list (and reloads the host tree) but does not dispose a
 * preset's standing composition: an Agent that already joined the preset keeps
 * that fiber alive. A scheduler started inside such a fiber therefore survives
 * the switch, keeps ticking, and keeps renewing its owner lease. `ctx.effect`
 * cannot cover this because its disposer only runs when the fiber itself
 * unloads.
 *
 * So the scheduler asks this probe on every tick. Once the bundle is gone it
 * stops itself, which clears the interval and releases the lease.
 *
 * Contract: the probe answers "is this bundle enabled" — `true` means KEEP
 * RUNNING. Callers that stop on disable must negate it.
 */
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export interface BundleEnabledProbeOptions {
  /** Package name whose presence in the profile's bundle list is checked. */
  packageName?: string
  /** Environment the host runs with; several profile variables are read. */
  env?: Record<string, string | undefined>
  /** Process argv, scanned for the profile directory the launcher passes. */
  argv?: readonly string[]
  /** Explicit profile directory; overrides everything else. */
  profileDir?: string
  /** Existence check, injected so tests need no real filesystem. */
  exists?: (path: string) => boolean
  /** File reader, injected for the same reason. */
  readFile?: (path: string) => string
}

/**
 * This package's name, read from its own manifest.
 *
 * Read rather than hard-coded: a rename in package.json would otherwise leave
 * the probe comparing the wrong name and stopping the scheduler immediately.
 * An unreadable manifest yields '', which the probe treats as "cannot tell".
 */
export function ownPackageName(): string {
  try {
    const here = dirname(fileURLToPath(import.meta.url))
    // lib/automation/scheduling -> package root
    const manifest = join(here, '..', '..', '..', 'package.json')
    const parsed = JSON.parse(readFileSync(manifest, 'utf8')) as { name?: unknown }
    return typeof parsed.name === 'string' ? parsed.name : ''
  } catch {
    return ''
  }
}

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
export function profileDirOf(
  env: Record<string, string | undefined> = process.env,
  argv: readonly string[] = process.argv,
): string {
  const explicit = String(env.DSH_PROFILE_DIR || '').trim() || String(env.DSH_PROFILE_HOME || '').trim()
  if (explicit.length > 0) return normalize(resolve(explicit))

  const home = String(env.DSH_HOME || '').trim()
  const base = home.length > 0 ? home : join(homedir(), '.dsh')
  const profile = String(env.DSH_PROFILE || '').trim()
  if (profile.length > 0) return normalize(resolve(join(base, 'profiles', profile)))

  // A launcher that passes `--profile <name>` instead of exporting it.
  for (let index = 0; index < argv.length; index += 1) {
    const arg = String(argv[index] || '')
    if (arg === '--profile' || arg === '-p') {
      const name = String(argv[index + 1] || '').trim()
      if (name.length > 0) return normalize(resolve(join(base, 'profiles', name)))
    }
    const inline = /^--profile=(.+)$/.exec(arg)
    if (inline !== null && inline[1].trim().length > 0) return normalize(resolve(join(base, 'profiles', inline[1].trim())))
  }

  // The Desktop app hands the profile directory itself to the CLI entry.
  const marker = 'profiles'
  for (const arg of argv) {
    const text = String(arg || '')
    if (!text.includes(marker)) continue
    const normalized = normalize(text)
    const parts = normalized.split('/').filter(Boolean)
    const at = parts.indexOf(marker)
    if (at < 0 || at === parts.length - 1) continue
    const candidate = (normalized.startsWith('/') ? '/' : '') + parts.slice(0, at + 2).join('/')
    if (existsSync(candidate)) return candidate
  }
  return ''
}

/**
 * Read the profile's enabled bundle names.
 *
 * Returns undefined when the manifest cannot be read: an unknown profile must
 * never be read as "disabled", or a host whose layout differs from this guess
 * would stop its scheduler for no reason.
 */
export function enabledBundlesOf(options: BundleEnabledProbeOptions): string[] | undefined {
  const dir = options.profileDir !== undefined && options.profileDir.length > 0
    ? options.profileDir
    : profileDirOf(options.env, options.argv)
  if (dir.length === 0) return undefined
  const manifestPath = join(dir, 'package.json')
  const exists = options.exists ?? existsSync
  if (!exists(manifestPath)) return undefined
  try {
    const read = options.readFile ?? ((path: string) => readFileSync(path, 'utf8'))
    const parsed = JSON.parse(read(manifestPath)) as Record<string, unknown>
    const dsh = parsed.dsh as Record<string, unknown> | undefined
    const profile = dsh?.profile as Record<string, unknown> | undefined
    const bundles = profile?.bundles
    if (!Array.isArray(bundles)) return undefined
    return bundles.map(name => String(name))
  } catch {
    return undefined
  }
}

/**
 * Build the guard the scheduler asks before each tick.
 *
 * Answers "is this bundle still enabled": `true` means keep running, `false`
 * means the plugin was disabled, and `undefined` means "cannot tell" — keep
 * running, because stopping a scheduler on a guess would silently disable
 * scheduling on an unusual host.
 */
export function createBundleEnabledProbe(options: BundleEnabledProbeOptions): () => boolean | undefined {
  const name = options.packageName !== undefined && options.packageName.length > 0
    ? options.packageName
    : ownPackageName()
  return () => {
    if (name.length === 0) return undefined
    const bundles = enabledBundlesOf(options)
    if (bundles === undefined) return undefined
    return bundles.includes(name)
  }
}
