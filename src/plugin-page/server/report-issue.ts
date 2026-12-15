/**
 * Issue numbers for the newspaper edition line.
 *
 * The `第 N 期` in a report's edition line is a publication count, not a date,
 * so it cannot come from the markdown: a writer that copies the number it saw
 * last time (or the literal in its template) would print `第 001 期` forever.
 * The count is derived here from the reports the series already published, and
 * the renderer stamps it over whatever the writer wrote.
 *
 * Pure functions over index rows: no I/O, no DSH imports.
 */

import { issueNoFor, reportPeriodToken, reportSeries } from '../../automation/reports/report-contract.js'

/** The minimum an index row must carry for the count. */
export interface IssueRow {
  file?: unknown
  date?: unknown
}

/**
 * The issue number one report should print, counted from its series.
 *
 * Counting runs over the index rows the board already reads, so a report opened
 * later shows the same number as the run that wrote it.
 *
 * @param rows - report index rows, any order.
 * @param file - the report being rendered, filename or path.
 * @returns the number as a string, or '' when the name declares no series or no
 *   period — the renderer reads that as "leave the authored line alone".
 */
export function reportIssueNo(rows: readonly IssueRow[], file: unknown): string {
  const series = reportSeries(file)
  const period = reportPeriodToken(file)
  if (series === undefined || period === undefined) return ''
  const sources = rows.map(row => ({ file: String(row?.file || ''), date: String(row?.date || '') }))
  return String(issueNoFor(sources, series, period))
}
