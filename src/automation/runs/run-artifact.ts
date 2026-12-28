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
import { closeSync, existsSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { auditReportImages, describeImageProblems, type ReportImageProblem } from '../reports/report-images.js'

export type ArtifactVerdict =
  | { kind: 'skipped'; reason: 'not-a-report-category' | 'no-report-root' }
  | { kind: 'ok'; file: string }
  | { kind: 'missing' }
  | { kind: 'empty'; file: string }
  | { kind: 'invalid_images'; file: string; problems: ReportImageProblem[]; images: number }
  | { kind: 'name_mismatch'; file: string; expected: string }

/**
 * Categories whose run is expected to leave a report behind. `monitor` covers
 * the tender/patent watch template, whose daily cadence must not hide a
 * missing report behind the cadence-derived `daily` check. `pictorial` is the
 * bedtime-story picture card: its images are the deliverable, so a run that
 * left a report with broken inline images is not a success either.
 */
export const ARTIFACT_CATEGORIES: readonly string[] = ['daily', 'weekly', 'monthly', 'monitor', 'pictorial']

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
  expectedOutput?: unknown,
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
  // A report can be non-empty and still unusable: an inline image whose base64
  // was truncated by the writer's output limit leaves a broken picture while
  // every cheap check above passes. Audit the inline images so that case is
  // recorded as a failure, not a green run.
  let markdown = ''
  try { markdown = readFileSync(fresh.file, 'utf8') } catch { return { kind: 'ok', file: fresh.file } }
  const audit = auditReportImages(markdown)
  if (audit.problems.length > 0) {
    return { kind: 'invalid_images', file: fresh.file, problems: audit.problems.slice(0, 5), images: audit.images }
  }
  // The deliverable exists and is fine, but the name drifted from the task's
  // declared output path. The board infers a report's layout from its file
  // name, so a drifted name silently picks the wrong template — record it and
  // let the caller warn without failing the run.
  const expected = expectedReportPattern(expectedOutput)
  if (expected !== undefined) {
    const base = fresh.file.split('/').pop() || fresh.file
    if (!expected.test(base)) return { kind: 'name_mismatch', file: fresh.file, expected: String(expectedOutput) }
  }
  return { kind: 'ok', file: fresh.file }
}

/**
 * A task may declare its deliverable path (`reports/{{date}}-patent-monitor.md`).
 * The placeholders are per-run values; the fixed slug around them is the naming
 * convention the board's category inference keys on. Build a matcher from the
 * declared basename: each `{{…}}` hole accepts any dot-free segment, every
 * other character is literal. A declared path without placeholders is taken
 * literally, and an unusable declaration returns undefined so the guard stays
 * silent instead of guessing.
 */
export function expectedReportPattern(output: unknown): RegExp | undefined {
  const name = String(output ?? '').trim().split('/').pop() || ''
  if (!name) return undefined
  const escape = (part: string): string => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = name.split(/\{\{[^}]+\}\}/)
  const source = parts.map(escape).join('[^.]+')
  try {
    return new RegExp('^' + source + '$')
  } catch {
    return undefined
  }
}

/** Message for a report whose inline images failed the audit. */
export function invalidImagesMessage(verdict: { file: string; problems: readonly ReportImageProblem[] }): string {
  return '报告内嵌图片损坏：' + verdict.file + ' — ' + describeImageProblems(verdict.problems)
}
