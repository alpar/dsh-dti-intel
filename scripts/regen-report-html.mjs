#!/usr/bin/env node
/**
 * Regenerate every report's sibling .html through the single page renderer.
 *
 * The page re-renders on open, but a report nobody opens keeps a stale .html
 * from an older renderer (or from the writer era). This script walks the
 * reports folder and rewrites every dated report's .html in one pass, so the
 * files on disk match what the page would serve.
 *
 * Usage:
 *   node scripts/regen-report-html.mjs [--root <workspaceRoot>]
 *
 * The root defaults to the current directory — a run's workspace — and NOT to
 * the retired `~/.dsh/automation/digital-twin-intel-pipeline`: that tree is a
 * migration source, so running the tool from anywhere used to rewrite twenty
 * files nobody reads while the live reports stayed stale. With no `reports/`
 * beside the root it refuses instead of doing nothing quietly.
 *
 * The renderer comes from lib/, the same module the page serves — a rebuild
 * (npm run build) must happen before running this, or the output is stale.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { renderReportHtml, reportDigest, reportPeriod, reportCategory } from '../lib/plugin-page/server/reports.js'

const argRoot = (() => {
  const i = process.argv.indexOf('--root')
  return i >= 0 ? process.argv[i + 1] : undefined
})()
const root = resolve(argRoot || process.env.DTI_PIPELINE_ROOT || process.cwd())
const reportsDir = join(root, 'reports')
if (!existsSync(reportsDir)) {
  console.error('reports/ 不存在：' + reportsDir)
  console.error('在任务工作区根目录执行，或用 --root 指定那个工作区。')
  process.exit(2)
}

// Same filename families the page lists: daily, weekly, monthly. Backup files
// (.bak-*) never match and are left alone.
const REPORT_PATTERN = /^(\d{4}-\d{2}-\d{2}|\d{4}-W\d{2}|\d{4}-\d{2})-.+\.md$/

let written = 0
let skipped = 0
const failures = []
for (const name of readdirSync(reportsDir)) {
  if (!REPORT_PATTERN.test(name)) { skipped += 1; continue }
  const mdPath = join(reportsDir, name)
  let md
  try {
    md = readFileSync(mdPath, 'utf8')
  } catch {
    skipped += 1; continue
  }
  const digest = reportDigest(md)
  const date = name.match(REPORT_PATTERN)[1]
  // The renderer picks the layout from `category`, and only the pictorial family
  // has a non-newspaper one. Omitting it silently downgraded every picture card
  // to a newspaper front page, so the category has to travel with the file name.
  const category = reportCategory(name)
  const html = renderReportHtml({ title: digest.title, markdown: md, date: reportPeriod(date) || date, category })
  const htmlPath = mdPath.replace(/\.md$/, '.html')
  try {
    writeFileSync(htmlPath, html, 'utf8')
    written += 1
  } catch (err) {
    failures.push(name + ': ' + (err && err.message))
  }
}

console.log('reports dir:', reportsDir)
console.log('html written:', written, '| non-report files skipped:', skipped)
if (failures.length > 0) {
  console.log('failures:')
  for (const line of failures) console.log('  ' + line)
  process.exitCode = 1
}
