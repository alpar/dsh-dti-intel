import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { auditReportImages } from '../lib/automation/reports/report-images.js'
import { writeArtifact } from '../lib/automation/tools/artifact-write.js'
import { registerRunTools } from '../lib/automation/tools/run-tools.js'
import { inspectArtifact } from '../lib/automation/runs/run-artifact.js'
import { auditSucceededRunImages } from '../lib/automation/runs/run-image-audit.js'

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#f00"/></svg>'
const dataUri = (svg = SVG) => 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64')
const picture = (alt, ref) => '![' + alt + '](' + ref + ')'

function workspace() {
  return mkdtempSync(join(tmpdir(), 'dti-report-image-'))
}

function harness() {
  const root = workspace()
  const tools = new Map()
  const ctx = { tools: { register: tool => { tools.set(tool.name, tool); return () => {} } } }
  registerRunTools(ctx)
  const lead = { agent: { session: { id: 'lead-1', header: { cwd: root } } }, signal: new AbortController().signal }
  return { root, tools, lead }
}

test('auditReportImages accepts a sound inline SVG and flags a truncated payload', () => {
  const good = auditReportImages('# 故事\n\n' + picture('小江豚', dataUri()) + '\n\n正文。\n')
  assert.equal(good.images, 1)
  assert.deepEqual(good.problems, [])

  const broken = dataUri().slice(0, dataUri().length - 8)
  const bad = auditReportImages('# 故事\n\n' + picture('小江豚', broken) + '\n')
  assert.equal(bad.images, 1)
  assert.equal(bad.problems[0].kind, 'image')
  assert.equal(bad.problems[0].index, 1)
  assert.equal(bad.problems[0].alt, '小江豚')
  assert.match(bad.problems[0].reason, /SVG 结尾不完整/)
})

test('auditReportImages flags a garbled SVG tag and a leftover placeholder', () => {
  const garbled = SVG.replace('</svg>', '<cadient_bogus_tag_please_read_py>\n</svg>')
  const bad = auditReportImages(picture('场景', dataUri(garbled)) + '\n')
  assert.equal(bad.problems.length, 1)
  assert.match(bad.problems[0].reason, /SVG 标签不配对/)

  const placeholder = auditReportImages('### 傍晚\n\n正文。\n> 插画位：小江豚学摆尾\n\n后续正文。\n')
  assert.equal(placeholder.images, 0)
  assert.equal(placeholder.problems[0].kind, 'placeholder')
})

test('auditReportImages accepts a real bitmap and rejects a wrong signature', () => {
  const png = 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a0000000d', 'hex').toString('base64')
  assert.deepEqual(auditReportImages(picture('图', png)).problems, [])
  const notPng = 'data:image/png;base64,' + Buffer.from('hello world').toString('base64')
  assert.match(auditReportImages(picture('图', notPng)).problems[0].reason, /PNG 文件头无效/)
})

test('writeArtifact refuses a report whose inline image is truncated and writes nothing', () => {
  const root = workspace()
  try {
    const truncated = dataUri().slice(0, dataUri().length - 8)
    assert.throws(
      () => writeArtifact({
        workspaceRoot: root, runId: 'run-1', kind: 'report', name: '2026-12-23-pictorial-story',
        content: '# 故事\n\n' + picture('小江豚', truncated) + '\n', allowReport: true,
      }),
      /report_image_invalid/,
    )
    assert.throws(() => readFileSync(join(root, 'reports', '2026-12-23-pictorial-story.md')), /ENOENT/)

    const ok = writeArtifact({
      workspaceRoot: root, runId: 'run-1', kind: 'report', name: '2026-12-23-pictorial-story',
      content: '# 故事\n\n' + picture('小江豚', dataUri()) + '\n', allowReport: true,
    })
    assert.ok(ok.bytes > 0)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('dti_report_publish publishes a workspace file verbatim via sourcePath (no base64 re-typing)', async () => {
  const { root, tools, lead } = harness()
  try {
    const merged = '# 故事\n\n' + picture('小江豚', dataUri()) + '\n\n正文。\n'
    mkdirSync(join(root, 'runs', 'run-1', '_work'), { recursive: true })
    writeFileSync(join(root, 'runs', 'run-1', '_work', 'final_exact.md'), merged, 'utf8')
    const ref = await tools.get('dti_report_publish').execute({
      runId: 'run-1', name: '2026-12-23-pictorial-story', sourcePath: 'runs/run-1/_work/final_exact.md',
    }, lead)
    assert.equal(readFileSync(join(root, ref.path), 'utf8'), merged)
    await assert.rejects(() => tools.get('dti_report_publish').execute({
      runId: 'run-1', name: 'x', sourcePath: '../outside.md',
    }, lead), /report_source_invalid/)
    await assert.rejects(() => tools.get('dti_report_publish').execute({
      runId: 'run-1', name: 'x', content: picture('坏图', dataUri().slice(0, -8)),
    }, lead), /report_image_invalid/)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('inspectArtifact holds a pictorial report to the inline-image audit', () => {
  const root = workspace()
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    const started = Date.now()
    writeFileSync(join(root, 'reports', '2026-12-23-pictorial-story.md'),
      '# 故事\n\n' + picture('小江豚', dataUri()) + '\n', 'utf8')
    assert.equal(inspectArtifact(root, started, 'pictorial').kind, 'ok')

    writeFileSync(join(root, 'reports', '2026-12-23-pictorial-story.md'),
      '# 故事\n\n' + picture('小江豚', dataUri().slice(0, -8)) + '\n', 'utf8')
    const verdict = inspectArtifact(root, started, 'pictorial')
    assert.equal(verdict.kind, 'invalid_images')
    assert.equal(verdict.problems[0].index, 1)
  } finally { rmSync(root, { recursive: true, force: true }) }
})

test('auditSucceededRunImages flags a broken pictorial run once and is idempotent', async () => {
  const root = workspace()
  try {
    mkdirSync(join(root, 'reports'), { recursive: true })
    const startedAt = new Date(Date.now() - 60_000).toISOString()
    const finishedAt = new Date().toISOString()
    writeFileSync(join(root, 'reports', '2026-12-23-pictorial-story.md'),
      '# 故事\n\n' + picture('小江豚', dataUri().slice(0, -8)) + '\n', 'utf8')
    const rows = new Map([
      ['run-bad', {
        runId: 'run-bad', taskId: 'story', status: 'succeeded', startedAt, finishedAt,
        errorCount: 0, workspacePath: root,
        roles: [{ id: 'main', wave: 1, status: 'succeeded' }],
        waves: [{ wave: 1, status: 'succeeded', roles: ['main'] }],
      }],
      ['run-ok', { runId: 'run-ok', taskId: 'story', status: 'succeeded', startedAt, finishedAt, errorCount: 0, workspacePath: '/nowhere' }],
    ])
    const tasks = new Map([['story', { id: 'story', category: 'pictorial' }]])
    const table = { entries: () => rows.entries(), get: key => rows.get(key), put: async (key, value) => { rows.set(key, value) } }
    const taskTable = { entries: () => tasks.entries(), get: key => tasks.get(key), put: async () => {} }
    const first = await auditSucceededRunImages({ runTable: table, taskTable })
    assert.equal(first.flagged, 1)
    const row = rows.get('run-bad')
    assert.equal(row.status, 'failed')
    assert.equal(row.errorCount, 1)
    assert.equal(row.errors[0].code, 'REPORT_IMAGE_INVALID')
    assert.equal(row.roles[0].status, 'failed')
    const second = await auditSucceededRunImages({ runTable: table, taskTable })
    assert.equal(second.flagged, 0, 'the flagged row is settled and no longer a succeeded run')
  } finally { rmSync(root, { recursive: true, force: true }) }
})
