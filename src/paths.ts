/**
 * Portable path resolution for DTi Intel.
 *
 * One source of truth for three questions that used to be answered by literal
 * absolute paths: where is the pipeline, where are DSH profile-local tools,
 * and how do old absolute paths in stored tasks map onto the current machine.
 *
 * No DSH imports here, so this is testable in isolation.
 */
import { existsSync, readdirSync } from 'node:fs'
import type { Dirent } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const PIPELINE_DIRNAME = 'digital-twin-intel-pipeline'
export const ROOT_ENV = 'DTI_PIPELINE_ROOT'
export const LEGACY_ROOT_ENV = 'HERMES_HOME'

/** Marker used in shipped docs and templates; never a real filesystem path. */
export const ROOT_PLACEHOLDER = '<PIPELINE_ROOT>'

export type EnvLike = Record<string, string | undefined>
export type ExistsFn = (path: string) => boolean
/** Structural subset of `Dirent`, so tests can pass plain objects. */
export interface DirEntryLike {
  name: string
  isDirectory(): boolean
  isSymbolicLink(): boolean
}

export interface CommonOptions {
  env?: EnvLike
  home?: string
  exists?: ExistsFn
  listing?: readonly DirEntryLike[]
}

export interface ResolveOptions extends CommonOptions {
  envKey?: string
}

export interface NormalizeOptions {
  env?: EnvLike
  home?: string
}

interface TestHooks {
  pathTail(value: unknown): string
  firstExisting(candidates: readonly string[], exists: ExistsFn): string
}

function defaultHome(home: string | undefined): string {
  return home === undefined ? homedir() : home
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
export function explicitPipelineRoot(env: EnvLike = process.env, home?: string): string {
  const resolvedHome = defaultHome(home)
  const explicit = String(env[ROOT_ENV] || '').trim()
  if (explicit.length > 0) return normalize(resolve(expandHome(explicit, resolvedHome)))
  const legacy = String(env[LEGACY_ROOT_ENV] || '').trim()
  if (legacy.length > 0) return normalize(resolve(expandHome(legacy, resolvedHome)))
  return ''
}

/**
 * The fixed root older builds wrote to (`~/.dsh/automation/<dirname>`).
 *
 * A migration source only, never a destination: an install upgraded from those
 * builds keeps its task table, runs and reports there, so the first read has to
 * find them once and move them into the workspace. New runs never write here.
 */
export function legacyPipelineRoot(_env: EnvLike = process.env, home?: string): string {
  return normalize(join(defaultHome(home), '.dsh', 'automation', PIPELINE_DIRNAME))
}

/**
 * The root a caller may still be pointed at, for one-time migration reads.
 *
 * Empty means "nothing to migrate": a fresh install has no legacy directory.
 * Callers must treat the value as read-only and never as a write target.
 */
export function migrationRoot(env: EnvLike = process.env, home?: string): string {
  const explicit = explicitPipelineRoot(env, home)
  if (explicit.length > 0) return explicit
  const legacy = legacyPipelineRoot(env, home)
  return existsSync(legacy) ? legacy : ''
}

export function expandHome(value: unknown, home?: string): string {
  const resolvedHome = defaultHome(home)
  const text = String(value || '')
  if (text === '~') return resolvedHome
  if (text.startsWith('~/') || text.startsWith('~\\')) return join(resolvedHome, text.slice(2))
  return text
}

/** Distinct profile roots: the active one plus every installed profile. */
export function profileDirs(env: EnvLike = process.env, home?: string, listing?: readonly DirEntryLike[]): string[] {
  const resolvedHome = defaultHome(home)
  const active = String(env.DSH_PROFILE_HOME || '').trim()
  const profilesRoot = join(resolvedHome, '.dsh', 'profiles')
  const found: string[] = []
  if (active.length > 0) found.push(normalize(resolve(expandHome(active, resolvedHome))))
  const entries = listing !== undefined
    ? listing
    : (() => {
        try {
          return readdirSync(profilesRoot, { withFileTypes: true }) as Dirent[]
        } catch {
          return [] as Dirent[]
        }
      })()
  for (const entry of entries) {
    if (!entry.isDirectory() && !entry.isSymbolicLink()) continue
    found.push(join(profilesRoot, entry.name))
  }
  // A profile-local path may itself be the home; keep it first when present.
  if (found.length === 0) found.push(profilesRoot)
  return [...new Set(found)]
}

function firstExisting(candidates: readonly string[], exists: ExistsFn): string {
  for (const candidate of candidates) {
    if (candidate && exists(candidate)) return normalize(candidate)
  }
  return ''
}

/** Find a profile-local binary without assuming the profile is named "desktop". */
export function resolveProfileBin(name: string, options: ResolveOptions = {}): string {
  const env = options.env || process.env
  const home = defaultHome(options.home)
  const exists = options.exists || existsSync
  const envKey = options.envKey || ''
  const explicit = envKey ? String(env[envKey] || '').trim() : ''
  if (explicit.length > 0 && exists(explicit)) return normalize(resolve(expandHome(explicit, home)))
  const candidates: string[] = []
  for (const dir of profileDirs(env, home, options.listing)) {
    candidates.push(join(dir, 'node_modules', '.bin', name))
  }
  return firstExisting(candidates, exists)
}

/** Find an installed package directory across profiles. */
export function resolveProfilePackage(packageName: string, options: ResolveOptions = {}): string {
  const env = options.env || process.env
  const home = defaultHome(options.home)
  const exists = options.exists || existsSync
  const explicit = String(env[options.envKey || ''] || '').trim()
  if (explicit.length > 0 && exists(explicit)) return normalize(resolve(expandHome(explicit, home)))
  const candidates: string[] = []
  for (const dir of profileDirs(env, home, options.listing)) {
    candidates.push(join(dir, 'node_modules', packageName))
  }
  return firstExisting(candidates, exists)
}

function pathTail(value: unknown): string {
  const cleaned = normalize(String(value || '')).replace(/\\/g, '/')
  const parts = cleaned.split('/').filter(Boolean)
  const at = parts.lastIndexOf(PIPELINE_DIRNAME)
  return at >= 0 ? parts.slice(at).join('/') : ''
}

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
export function normalizePipelinePaths(text: unknown, target?: string, options: NormalizeOptions = {}): string {
  const input = String(text ?? '')
  const destination = String(target ?? '').trim()
  if (input.length === 0 || destination.length === 0) return input
  const env = options.env || process.env
  const home = defaultHome(options.home)
  const needles = new Set<string>([
    ROOT_PLACEHOLDER,
    join(home, '.dsh', 'automation', PIPELINE_DIRNAME),
    join(home, '.hermes'),
  ])
  const explicit = explicitPipelineRoot(env, home)
  if (explicit.length > 0) needles.add(explicit)
  const legacy = String(env[LEGACY_ROOT_ENV] || '').trim()
  if (legacy.length > 0) needles.add(normalize(resolve(expandHome(legacy, home))))
  // Any absolute path whose tail names the pipeline is a candidate. This is
  // what makes an old exported task portable to a new machine.
  const absolutePattern = /(?:[A-Za-z]:)?[\\/][^\s'"`<>|,;)\]}]*?digital-twin-intel-pipeline/g
  const tildePattern = /~[\\/][^\s'"`<>|,;)\]}]*?digital-twin-intel-pipeline/g
  let output = input
  for (const needle of needles) {
    if (needle.length > 0) output = output.split(needle).join(destination)
  }
  output = output.replace(tildePattern, destination).replace(absolutePattern, destination)
  return output
}

export function displayPath(path: unknown, home?: string): string {
  const resolvedHome = defaultHome(home)
  const value = String(path || '')
  if (!isAbsolute(value)) return value
  const prefix = resolvedHome.endsWith(sep) ? resolvedHome : resolvedHome + sep
  return value.startsWith(prefix) ? '~' + value.slice(resolvedHome.length) : value
}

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
export function sendScriptPath(): string {
  // lib/paths.js -> <package>/preset/dsh-dti-intel/skills/dti-feishu-delivery/scripts/<script>
  return normalize(join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'preset', 'dsh-dti-intel', 'skills', 'dti-feishu-delivery', 'scripts', 'dsh_feishu_send.mjs',
  ))
}

/**
 * Markdown templates shipped inside this package (`lib/automation/templates`
 * after build). Same location derivation wherever a consumer runs.
 */
export function bundledTemplateDir(): string {
  // lib/paths.js -> lib/automation/templates
  return normalize(join(dirname(fileURLToPath(import.meta.url)), 'automation', 'templates'))
}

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
export function pictorialWhalePath(): string {
  // lib/paths.js -> <package>/preset/dsh-dti-intel/assets/<file>
  return normalize(join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'preset', 'dsh-dti-intel', 'assets', 'pictorial-footer-whale.svg',
  ))
}

export const __test__: TestHooks = { pathTail, firstExisting }
