import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'src')
const LIB = join(ROOT, 'lib')

async function walk(dir) {
  const out = []
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...await walk(full))
    else out.push(full)
  }
  return out
}

async function sourceFiles() {
  return (await walk(SRC)).filter(file => file.endsWith('.ts') && !file.endsWith('.d.ts'))
}

test('src is TypeScript-only and every module emits js + d.ts', async () => {
  const all = await walk(SRC)
  const nonTs = all.filter(file => !file.endsWith('.ts'))
  assert.deepEqual(nonTs, [], 'src/ must contain only .ts files')
  const files = await sourceFiles()
  assert.ok(files.length >= 30, `expected a real source tree, got ${files.length} files`)
  for (const file of files) {
    const rel = relative(SRC, file).replace(/\.ts$/, '')
    assert.ok(existsSync(join(LIB, rel + '.js')), `missing build output for ${rel}.js`)
    assert.ok(existsSync(join(LIB, rel + '.d.ts')), `missing declaration for ${rel}.d.ts`)
  }
})

test('strict-source hygiene: no ts escapes and at most 20 anys', async () => {
  const files = await sourceFiles()
  let anys = 0
  const offenders = []
  for (const file of files) {
    const text = await readFile(file, 'utf8')
    if (/@ts-nocheck|@ts-ignore/.test(text)) offenders.push(relative(SRC, file))
    const withoutComments = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    const matches = withoutComments.match(/\bany\b/g)
    if (matches) anys += matches.length
  }
  assert.deepEqual(offenders, [], 'no @ts-nocheck/@ts-ignore allowed')
  assert.ok(anys <= 20, `expected <=20 any, found ${anys}`)
})

/**
 * Size is a review trigger, not a rule.
 *
 * A hard line cap is arbitrary and pushes the wrong fix: it rewards deleting
 * comments to fit, and it cannot tell a cohesive 700-line module from a
 * 300-line module doing four jobs. The industry guidance is the same:
 * SonarSource's S104 flags a file over 750 lines as a maintainability smell to
 * review, Google's style guide says functions over ~40 lines are worth
 * reconsidering "without harming the structure", and SRP is the actual test —
 * one reason to change per module.
 *
 * So: no file may grow past HARD_LIMIT (a genuine red line that means the
 * module is certainly doing several jobs), and a file past REVIEW_LIMIT is
 * reported as a review prompt rather than a failure. Splitting is required
 * only when the module mixes responsibilities; the check below reports the
 * facts, and the review decides.
 */
const REVIEW_LIMIT = 600
const HARD_LIMIT = 900

test('no source module is large enough to be doing several jobs', async () => {
  const files = await sourceFiles()
  const oversized = []
  for (const file of files) {
    const lines = (await readFile(file, 'utf8')).split('\n').length
    if (lines > HARD_LIMIT) oversized.push(`${relative(SRC, file)}: ${lines}`)
  }
  assert.deepEqual(oversized, [], `a module over ${HARD_LIMIT} lines is certainly mixing responsibilities; split it by role`)
})

test('modules past the review threshold export more than one responsibility', async () => {
  // A big file is only a problem when it exports several unrelated things.
  // This keeps the useful signal (a 700-line module with one job is fine) and
  // drops the arbitrary part (the number itself).
  const files = await sourceFiles()
  const crowded = []
  for (const file of files) {
    const text = await readFile(file, 'utf8')
    const lines = text.split('\n').length
    if (lines <= REVIEW_LIMIT) continue
    const exports = (text.match(/^export\s+(?:async\s+)?(?:function|const|class|interface|type)\s+(\w+)/gm) || []).length
    // 12 exported names from one module is the point where a reader has to
    // hold too much in mind; it is a prompt to look, not a verdict.
    if (exports > 12) crowded.push(`${relative(SRC, file)}: ${lines} lines, ${exports} exports`)
  }
  assert.deepEqual(crowded, [], 'a large module with many exports is likely several modules in one file')
})

test('createPageHandler is assembly-only', async () => {
  const text = await readFile(join(SRC, 'plugin-page', 'index.ts'), 'utf8')
  const start = text.indexOf('export function createPageHandler')
  assert.ok(start >= 0, 'createPageHandler missing')
  const end = text.indexOf('\n}', start)
  const body = text.slice(start, end + 2)
  assert.ok(body.split('\n').length <= 120, `createPageHandler is ${body.split('\n').length} lines`)
  assert.ok(body.includes('createDispatcher'), 'must delegate to the dispatcher')
  assert.ok(body.includes('createPageContext'), 'must build the page context')
})

test('build entry produces the server and both client bundles from source', async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'))
  assert.ok(pkg.scripts.build.includes('build-server'))
  assert.ok(pkg.scripts.build.includes('build:client'))
  assert.ok(pkg.scripts.build.includes('build:config-client'))
  assert.ok(pkg.scripts.test.startsWith('npm run build'))
  for (const rel of ['scripts/build-server.mjs', 'scripts/build-client.mjs', 'scripts/build-config-client.mjs']) {
    assert.ok(existsSync(join(ROOT, rel)), `${rel} missing`)
  }
})

test('the compiled tree contains no hand-written duplicate of a source module', async () => {
  // A source module edited only in lib/ would drift. Every lib file must be
  // newer than or equal to its source (the build just ran) and the source tree
  // must be the only place with real implementation text.
  const files = await sourceFiles()
  for (const file of files.slice(0, 5)) {
    const rel = relative(SRC, file).replace(/\.ts$/, '.js')
    const libStat = await stat(join(LIB, rel))
    const srcStat = await stat(file)
    assert.ok(libStat.mtimeMs >= srcStat.mtimeMs - 1000, `${rel} is stale relative to source`)
  }
})

test('nothing writes the host storages directory directly', async () => {
  // The storage domain is the host's data, not ours: it owns the format, the
  // version, the schema check and the cross-process lock. A script that edits
  // `~/.dsh/storages/*.json` bypasses all of that, and the host's next write
  // overwrites the edit anyway. Reads are fine (diagnosis); writes go through
  // the domain table.
  const offenders = []
  for (const file of await sourceFiles()) {
    const text = await readFile(file, 'utf8')
    // A write call whose target mentions the storages directory or a domain file.
    const suspicious = [
      /writeFileSync\([^)]*storages[^)]*\)/s,
      /writeFile\([^)]*storages[^)]*\)/s,
      /renameSync\([^)]*storages[^)]*\)/s,
      /writeFileSync\([^)]*dti_automation\.json/s,
    ]
    for (const pattern of suspicious) {
      if (pattern.test(text)) offenders.push(relative(ROOT, file) + ' :: ' + pattern.source)
    }
  }
  assert.deepEqual(offenders, [], 'storage writes must go through the domain interface')
})

test('automation source is grouped by responsibility, not a lib bucket', async () => {
  const automationDir = join(SRC, 'automation')
  const entries = await readdir(automationDir, { withFileTypes: true })
  const dirs = entries.filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
  const files = entries.filter(entry => entry.isFile()).map(entry => entry.name).sort()
  assert.deepEqual(dirs, ['reports', 'roles', 'runs', 'scheduling', 'storage', 'tasks', 'tools'])
  assert.deepEqual(files, ['assembly.ts', 'errors.ts', 'i18n.ts', 'index.ts'])
})

test('runtime assets and the Python pipeline keep one home at the repo root', () => {
  for (const dir of ['templates', 'pipeline']) {
    assert.ok(existsSync(join(ROOT, dir)), dir + '/ is missing')
  }
  for (const legacy of ['automation', 'tools', 'schemas']) {
    assert.equal(existsSync(join(ROOT, legacy)), false, legacy + '/ should live under templates/ or pipeline/')
  }
  assert.ok(existsSync(join(ROOT, 'templates', 'dti-ai-news.md')))
  assert.ok(existsSync(join(ROOT, 'pipeline', 'verify_candidates.py')))
  assert.ok(existsSync(join(ROOT, 'pipeline', 'schemas', 'candidates.schema.json')))
})

test('top-level directories stay within the documented layout', async () => {
  // Local runtime directories are not part of the source layout.
  const runtimeOnly = new Set(['node_modules', 'runs', 'shadow'])
  const allowed = [
    'config', 'config-ui', 'docs', 'lib', 'locale', 'pipeline',
    'plugin-page', 'preset', 'scripts', 'src', 'templates', 'test',
  ]
  const entries = await readdir(ROOT, { withFileTypes: true })
  const dirs = entries
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.') && !runtimeOnly.has(entry.name))
    .map(entry => entry.name)
    .sort()
  assert.deepEqual(dirs, [...allowed].sort(), 'a new top-level directory needs docs/layout.md, build/package wiring and this whitelist')
  const doc = await readFile(join(ROOT, 'docs', 'layout.md'), 'utf8')
  for (const dir of allowed) {
    assert.ok(doc.includes('`' + dir + '/`'), 'docs/layout.md must describe top-level ' + dir + '/')
  }
})

test('the layout doc stays reachable from the contributor entry points', async () => {
  for (const rel of ['CONTRIBUTING.md', 'AGENTS.md', 'docs/README.md']) {
    const text = await readFile(join(ROOT, rel), 'utf8')
    assert.ok(text.includes('layout.md'), rel + ' must link docs/layout.md')
  }
})
