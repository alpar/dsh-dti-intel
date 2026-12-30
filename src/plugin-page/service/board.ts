/**
 * Board service: the home page aggregates. `/summary` keeps its historical
 * shape exactly; `/board` is the one-request aggregate that also carries the
 * task, run and report lists so the board does not fan out to five endpoints.
 */
import type { ReportRow } from '../server/index.js'
import { buildNotices, buildRunHealth, readRunHistory, readSchedulerState, schedulerHealth, summarize } from '../server/index.js'
import type { RunRow } from '../server/runs.js'
import type { PageContext, PageHandlers, PageRequest, PageTaskRow } from './context.js'
import type { RunHealthScheduler } from '../server/insights.js'

interface BoardWindow {
  reports: ReportRow[]
  runs: RunRow[]
}

/**
 * Attach the session-log resume fact to run rows before the health aggregate
 * reads them, the same serve-time flag the runs list carries.
 */
function withResumeEvidence(ctx: PageContext, runs: RunRow[]): RunRow[] {
  return runs.map(run => {
    const sessionId = String(run.sessionId || '')
    if (sessionId.length === 0) return run
    const evidence = ctx.autoResumeOf(sessionId, String(run.runId || ''))
    return evidence !== undefined && evidence.resumed ? { ...run, resumed: true } : run
  })
}

/** The shared `days` window: reports by mtime, runs by start time. */
async function collectWindow(ctx: PageContext, days: number): Promise<BoardWindow> {
  // Both sides read the storage domain: the report index and the run records.
  // No filesystem scan, so a workspace that was cleaned or moved cannot make
  // the board disagree with what the runs actually recorded.
  await ctx.readyRuns()
  let reports = await ctx.reportIndex()
  let runs = readRunHistory(ctx.runRoot, ctx.runScanLimit)
  if (days > 0) {
    // Same window rule as /reports: report files by mtime, runs by start.
    const cutoff = Date.now() - days * 86400000
    const isoCut = new Date(cutoff).toISOString().slice(0, 10)
    reports = reports.filter(report => {
      const at = Date.parse(String(report.createdAt || ''))
      return Number.isFinite(at) ? at >= cutoff : String(report.date || '') >= isoCut
    })
    runs = runs.filter(run => {
      const at = Date.parse(run.startedAt)
      return Number.isFinite(at) ? at >= cutoff : false
    })
  }
  return { reports, runs: withResumeEvidence(ctx, runs) }
}

function reportCards(reports: readonly ReportRow[]): Array<{ date: string; title: string; items: number; bytes: number }> {
  return reports.slice(0, 12).map(report => ({
    date: report.date,
    title: report.title,
    items: report.items,
    bytes: report.bytes,
  }))
}

/**
 * Scheduler liveness for the health panel: a live status when the host wires
 * one, otherwise the persisted fire watermark the page can actually read.
 */
function schedulerOf(ctx: PageContext, tasks: readonly PageTaskRow[]): RunHealthScheduler {
  let live: unknown
  try { live = typeof ctx.getSchedulerStatus === 'function' ? ctx.getSchedulerStatus() : undefined } catch { live = undefined }
  return schedulerHealth(tasks, readSchedulerState(ctx.schedulerRoot as never), live)
}

export function createBoardService(ctx: PageContext): PageHandlers {
  return {
    async 'board.notices'(request: PageRequest): Promise<void> {
      await ctx.readyRuns()
      const runs = readRunHistory(ctx.runRoot, 500)
      const tasks = await ctx.listPageTasks()
      request.json(200, { notices: buildNotices(runs, tasks) })
    },

    async 'board.summary'(request: PageRequest): Promise<void> {
      const days = Number(request.url.searchParams.get('days')) || 0
      const { reports, runs } = await collectWindow(ctx, days)
      let tasks: PageTaskRow[] = []
      try { tasks = await ctx.listPageTasks() } catch { tasks = [] }
      request.json(200, {
        ...summarize(reports, runs, tasks),
        // One aggregate so the board does not fan out to four endpoints.
        health: buildRunHealth(runs, tasks, { days, scheduler: schedulerOf(ctx, tasks) }),
        cards: reportCards(reports),
        notices: buildNotices(runs, tasks),
      })
    },

    async 'board.aggregate'(request: PageRequest): Promise<void> {
      const days = Number(request.url.searchParams.get('days')) || 0
      const { reports, runs } = await collectWindow(ctx, days)
      let tasks: PageTaskRow[] = []
      try { tasks = await ctx.listPageTasks() } catch { tasks = [] }
      request.json(200, {
        ok: true,
        generatedAt: new Date().toISOString(),
        summary: summarize(reports, runs, tasks),
        health: buildRunHealth(runs, tasks, { days, scheduler: schedulerOf(ctx, tasks) }),
        notices: buildNotices(runs, tasks),
        cards: reportCards(reports),
        tasks,
        runs,
        reports,
      })
    },
  }
}
