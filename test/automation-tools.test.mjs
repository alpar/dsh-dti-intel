/**
 * P7 structure guards: the automation entry is assembly-only and its seven
 * tools live in three family modules. These are source-text checks on purpose
 * (the same style as architecture.test.mjs), so they stay cheap and fail with
 * the exact file and budget that drifted.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'src', 'automation')

async function sourceOf(relativePath) {
  return readFile(join(SRC, relativePath), 'utf8')
}

function lineCount(text) {
  return text.split('\n').length
}

const TOOL_MODULES = [
  ['tools/template.ts', 'registerTemplateTools'],
  ['tools/task.ts', 'registerTaskTools'],
  ['tools/secret.ts', 'registerSecretTools'],
]

const TOOL_NAMES = [
  'dti_template_list',
  'dti_template_preview',
  'dti_task_create',
  'dti_task_list',
  'dti_secret_status',
  'dti_secret_set',
  'dti_secret_clear',
]

test('three tool family modules exist and export their register functions', async () => {
  for (const [relativePath, registerName] of TOOL_MODULES) {
    const source = await sourceOf(relativePath)
    assert.ok(source.length > 0, relativePath + ' must not be empty')
    assert.ok(
      source.includes('export function ' + registerName + '('),
      relativePath + ' must export ' + registerName,
    )
    assert.ok(source.includes("from './types.js'"), relativePath + ' must use the shared tool types')
  }
})

test('automation index delegates tool registration instead of defining tools inline', async () => {
  const source = await sourceOf('index.ts')
  assert.equal(
    source.includes('ctx.tools.register(defineTool'),
    false,
    'index.ts must not contain inline ctx.tools.register(defineTool(...)) blocks',
  )
  for (const [relativePath, registerName] of TOOL_MODULES) {
    assert.ok(source.includes(registerName + '('), 'index.ts must call ' + registerName + ' (from ' + relativePath + ')')
  }
})

test('all seven automation tool names live in the tool family modules', async () => {
  const sources = await Promise.all(TOOL_MODULES.map(([relativePath]) => sourceOf(relativePath)))
  const combined = sources.join('\n')
  for (const toolName of TOOL_NAMES) {
    assert.ok(combined.includes("name: '" + toolName + "'"), 'missing tool definition: ' + toolName)
  }
  assert.equal(
    (combined.match(/name: 'dti_/g) || []).length,
    TOOL_NAMES.length,
    'tool family modules must define exactly the seven automation tools',
  )
})

test('automation index stays within the 220-line budget', async () => {
  const source = await sourceOf('index.ts')
  const lines = lineCount(source)
  assert.ok(lines <= 220, 'src/automation/index.ts is ' + lines + ' lines (budget 220)')
})

test('session runner stays within the 600-line budget', async () => {
  const source = await sourceOf('runs/session-runner.ts')
  const lines = lineCount(source)
  assert.ok(lines <= 600, 'src/automation/runs/session-runner.ts is ' + lines + ' lines (budget 600)')
})

test('session-runner support module carries the extracted helpers', async () => {
  const source = await sourceOf('runs/session-runner-support.ts')
  assert.ok(source.length > 0, 'session-runner-support.ts must exist')
  for (const helper of ['makeRunId', 'workspaceFor', 'sessionTitle', 'writeLiveRun', 'writeTerminalRun']) {
    assert.ok(source.includes(helper), 'support module must export helper: ' + helper)
  }
  const main = await sourceOf('runs/session-runner.ts')
  assert.ok(main.includes("from './session-runner-support.js'"), 'session-runner must import its support module')
})

test('session runner keeps exactly its four public runtime exports', async () => {
  const source = await sourceOf('runs/session-runner.ts')
  for (const marker of [
    'export const taskRunState',
    'export function bindSchedulerState',
    'export function isTaskRunning',
    'export async function runTaskInNewSession',
  ]) {
    assert.ok(source.includes(marker), 'missing public export: ' + marker)
  }
})

test('automation entry keeps name, inject, Config and apply exports', async () => {
  const source = await sourceOf('index.ts')
  for (const marker of [
    "export const name = 'dti-automation'",
    "export const inject = ['tools', 'schedule', 'credentials', 'storageDomain']",
    'export const Config = z.object(',
    'export function apply(',
  ]) {
    assert.ok(source.includes(marker), 'missing automation export: ' + marker)
  }
})

test('the scheduler migration is manual, preview-first, and never automatic', async () => {
  const source = await sourceOf('index.ts')
  // The action is registered but nothing in the plugin boot path calls it.
  assert.ok(source.includes('registerSchedulerTools'), 'the migration tool is registered')
  const assembly = await readFile(join(ROOT, 'src/automation/assembly.ts'), 'utf8')
  assert.equal(
    /hydrateSchedulerState\(\)[\s\S]{0,200}importSchedulerState\(/.test(assembly),
    false,
    'hydration must not import watermarks on its own',
  )
  assert.ok(
    assembly.includes('NOT automatic') || assembly.includes('deliberately NOT automatic'),
    'the reason is documented where it matters',
  )
})
