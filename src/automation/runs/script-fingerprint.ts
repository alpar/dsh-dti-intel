/**
 * Fingerprints for the Python canonical scripts shipped in `pipeline/`.
 *
 * The toolchain skills call these scripts from the installed package. A run's
 * record should say exactly which bytes it ran, so a report produced before a
 * script fix is never mistaken for one produced after it. The digest is over
 * the file content, so an edit that forgets to bump a version still changes
 * the fingerprint.
 *
 * Kept apart from `paths.ts` because this is a run-record concern, not a path
 * resolution concern; it resolves `pipeline/` from the package root using the
 * same `import.meta.url` derivation as the other shipped assets.
 */
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Canonical scripts documented by `dti-toolchain` §3. */
export const CANONICAL_SCRIPTS = [
  'verify_candidates.py',
  'build_analysis.py',
  'build_monitor_index.py',
  'lint_report.py',
  'scan_ai_flavor.py',
] as const

export interface ScriptFingerprint {
  /** Script file name, e.g. `verify_candidates.py`. */
  script: string
  /** Hex sha256 of the file content. */
  sha256: string
  /** File size in bytes, for a cheap equality pre-check. */
  bytes: number
}

export interface ScriptFingerprintSet {
  /** Per-script digests, sorted by script name. */
  scripts: ScriptFingerprint[]
  /** Digest over the sorted `script:sha256` pairs, or '' when none were readable. */
  digest: string
}

/** Absolute `pipeline/` directory inside the installed package. */
export function packagedPipelineDir(): string {
  // lib/automation/runs/script-fingerprint.js -> <package>/pipeline
  return normalize(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'pipeline'))
}

function sha256Of(path: string): { sha256: string; bytes: number } | undefined {
  try {
    const data = readFileSync(path)
    return { sha256: createHash('sha256').update(data).digest('hex'), bytes: data.length }
  } catch {
    return undefined
  }
}

/**
 * Compute fingerprints for the canonical scripts present in `dir`.
 * Missing scripts are skipped (the set then says less), never thrown: a run
 * must not fail because a diagnostic could not be read.
 */
export function scriptFingerprints(dir: string = packagedPipelineDir()): ScriptFingerprintSet {
  const scripts: ScriptFingerprint[] = []
  for (const script of CANONICAL_SCRIPTS) {
    const path = join(dir, script)
    if (!existsSync(path)) continue
    const facts = sha256Of(path)
    if (facts === undefined) continue
    scripts.push({ script, ...facts })
  }
  scripts.sort((a, b) => a.script.localeCompare(b.script))
  const digest = scripts.length === 0
    ? ''
    : createHash('sha256').update(scripts.map(s => `${s.script}:${s.sha256}`).join('\n')).digest('hex')
  return { scripts, digest }
}

/** Parse the first version token out of `Python 3.12.7` (or a bare version string). */
export function parsePythonVersion(output: string): string | undefined {
  const match = /(\d+\.\d+(?:\.\d+)?)/.exec(output)
  return match === null ? undefined : match[1]
}

/**
 * Lowest Python the pipeline scripts support. They use `from __future__ import
 * annotations` plus builtin generics and no 3.8+ only syntax; a host below this
 * is recorded as `pythonTooOld` instead of failing the run, because the role
 * still gets a clear error from the script itself.
 */
export const MIN_PYTHON_VERSION = '3.8'

/** Compare two dotted versions; missing components count as zero. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(n => Number.parseInt(n, 10) || 0)
  const pb = b.split('.').map(n => Number.parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (diff !== 0) return diff < 0 ? -1 : 1
  }
  return 0
}

/** True when the probed version meets the pipeline's minimum. */
export function pythonMeetsMinimum(version: string, minimum: string = MIN_PYTHON_VERSION): boolean {
  return compareVersions(version, minimum) >= 0
}

/**
 * Runtime block for a run record: the script fingerprint set plus the Python
 * version the host would use. `DTI_PYTHON_VERSION` pins the value for tests or
 * managed environments; otherwise the interpreter is probed once, best-effort
 * (a missing python never fails the run, it just leaves the field absent).
 */
export function scriptRuntimeFacts(dir?: string): { scripts: ScriptFingerprintSet; python?: string; pythonTooOld?: boolean } {
  const facts: { scripts: ScriptFingerprintSet; python?: string; pythonTooOld?: boolean } = { scripts: scriptFingerprints(dir) }
  const pinned = process.env.DTI_PYTHON_VERSION
  if (typeof pinned === 'string' && pinned.trim().length > 0) {
    facts.python = pinned.trim()
    if (!pythonMeetsMinimum(facts.python)) facts.pythonTooOld = true
    return facts
  }
  try {
    const probe = spawnSync('python3', ['--version'], { encoding: 'utf8', timeout: 2000 })
    if (probe.status === 0) {
      const version = parsePythonVersion(String(probe.stdout || probe.stderr || ''))
      if (version !== undefined) {
        facts.python = version
        if (!pythonMeetsMinimum(version)) facts.pythonTooOld = true
      }
    }
  } catch { /* best-effort: version is diagnostic, never required */ }
  return facts
}
