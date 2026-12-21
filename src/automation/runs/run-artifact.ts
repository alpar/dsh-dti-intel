/**
 * Artifact verification for a report-producing run.
 *
 * A run is not "done" just because its turn ended: the deliverable is a report
 * file in the workspace. CapGen gates its board on the brief being ready; DTI
 * cannot reuse that gate, but it can refuse to call an empty file a success.
 *
 * The check is deliberately cheap — mtime, size and a first-line probe — so it
 * runs on every settled run without reading whole reports.
 */
import { closeSync, existsSync, openSync, readdirSync, readSync, statSync } from 'node:fs'
import { join } from 'node:path'

export type ArtifactVerdict =
  | { kind: 'skipped'; reason: 'not-a-report-category' | 'no-report-root' }
  | { kind: 'ok'; file: string }
  | { kind: 'missing' }
  | { kind: 'empty'; file: string }

/**
 * Categories whose run is expected to leave a report behind. `monitor` covers
 * the tender/patent watch template, whose daily cadence must not hide a
 * missing report behind the cadence-derived `daily` check.
 */
export const ARTIFACT_CATEGORIES: readonly string[] = ['daily', 'weekly', 'monthly', 'monitor']

/**
 * A file with no non-whitespace content is a stub, not a report. Size alone is
 * the wrong test: a crashed turn can leave a header, and a legitimate short
 * report can be small. The probe reads only the head of the file.
 */
export const ARTIFACT_PROBE_BYTES = 4096

/**
 * Inspect the workspace for a report written during this run.
 *
 * `startedAtMs` is compared with a one-second slack: filesystems round mtimes,
 * and a report written immediately at run start must not look stale.
 */
/**
 * Whether the file holds anything but whitespace. Reads a bounded head so a
 * huge report is never loaded whole.
 */
function hasContent(file: string): boolean {
  let fd: number | undefined
  try {
    fd = openSync(file, 'r')
    const buffer = Buffer.alloc(ARTIFACT_PROBE_BYTES)
    const read = readSync(fd, buffer, 0, ARTIFACT_PROBE_BYTES, 0)
    const text = buffer.subarray(0, read).toString('utf8')
    // Only truly blank files are empty. A thin report (a title with little
    // body) is a quality problem, not a missing deliverable, so it must not
    // turn a finished run into a failure.
    return text.trim().length > 0
  } catch {
    return true   // unreadable is not the same as empty; let the run stand
  } finally {
    if (fd !== undefined) { try { closeSync(fd) } catch { /* ignore */ } }
  }
}

export function inspectArtifact(
  workspaceRoot: string,
  startedAtMs: number,
  category: string,
): ArtifactVerdict {
  if (!ARTIFACT_CATEGORIES.includes(String(category || ''))) {
    return { kind: 'skipped', reason: 'not-a-report-category' }
  }
  const reportRoot = workspaceRoot ? join(workspaceRoot, 'reports') : ''
  if (!reportRoot || !existsSync(reportRoot)) {
    return { kind: 'skipped', reason: 'no-report-root' }
  }
  let fresh: { file: string; size: number; mtimeMs: number } | undefined
  try {
    for (const name of readdirSync(reportRoot)) {
      if (!name.endsWith('.md')) continue
      const full = join(reportRoot, name)
      let stat
      try { stat = statSync(full) } catch { continue }
      if (stat.mtimeMs < startedAtMs - 1000) continue
      if (fresh === undefined || stat.mtimeMs > fresh.mtimeMs) fresh = { file: full, size: stat.size, mtimeMs: stat.mtimeMs }
    }
  } catch {
    return { kind: 'skipped', reason: 'no-report-root' }
  }
  if (fresh === undefined) return { kind: 'missing' }
  if (!hasContent(fresh.file)) return { kind: 'empty', file: fresh.file }
  return { kind: 'ok', file: fresh.file }
}
