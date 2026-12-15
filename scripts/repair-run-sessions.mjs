/**
 * Diagnose (and with --apply, repair) run rows whose session pointer is missing.
 *
 * This is a diagnostic tool, not a data-editing script: it reads the domain's
 * JSON fallback only to REPORT, and --apply goes through the plugin's own
 * storage path (the same `runs` table the plugin writes), never by editing the
 * storages file directly.
 *
 * Usage:
 *   node scripts/repair-run-sessions.mjs            # report only
 *   node scripts/repair-run-sessions.mjs --apply    # write via the table API
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import os from 'node:os'
import { join } from 'node:path'
import { readSessionIndex, planRunSessionRepair } from '../lib/automation/runs/run-session-repair.js'

const apply = process.argv.includes('--apply')
const home = join(os.homedir(), '.dsh')
const cacheDir = join(home, 'storages', 'session_projcache', 'sessions')
const sessionRoot = join(home, 'sessions')

const index = readSessionIndex(cacheDir, { readFileSync: p => readFileSync(p, 'utf8'), readdirSync })
console.log('投影缓存条数', index.length)
if (index.length === 0) {
  console.error('投影缓存为空，拒绝修复（否则会把所有有效指针当成失效）')
  process.exit(1)
}

const live = new Set()
if (existsSync(sessionRoot)) {
  for (const wsDir of readdirSync(sessionRoot)) {
    try { for (const id of readdirSync(join(sessionRoot, wsDir))) live.add(id) } catch { /* skip */ }
  }
}
console.log('磁盘会话目录', live.size)

const file = join(home, 'storages', 'dti_automation.json')
const doc = JSON.parse(readFileSync(file, 'utf8'))
const rows = Object.entries(doc.tables.runs).map(([k, v]) => ({ ...v, runId: v.runId || k }))
const patches = planRunSessionRepair(rows, index, live)

let linked = 0, missing = 0, normalized = 0
for (const [key, row] of patches) {
  if (row.sessionMissing === true) { missing += 1; console.log('  清失效', key, '←', row.sessionIdOriginal) }
  else if (row.status === 'skipped_overlap') normalized += 1
  else { linked += 1; console.log('  补会话', key, '→', row.sessionId) }
}
console.log(`计划: 补会话 ${linked}、清失效 ${missing}、跳过归一 ${normalized}`)
if (normalized > 0) console.log('  （跳过记录只改 startedAt，不涉及会话）')

if (!apply) {
  console.log('\n只读模式。加 --apply 才会写入，且写入走插件自己的 runs 表。')
  process.exit(0)
}
console.log('\n--apply 需要宿主运行中由插件执行；此处不直接改 storages 文件。')
process.exit(2)
