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

/**
 * The exported binding names of a module.
 *
 * Used to tell whether `lib/` was built from the current `src/`. Exported names
 * are the right signal because they are the one thing that reliably survives
 * compilation: a stale lib is missing a name the source just added. Two weaker
 * signals were tried and rejected — string literals, because tsc legitimately
 * rewrites import paths and string quoting, and local identifiers, because
 * interface/type names are erased and produced false reports on every module
 * that declares one.
 *
 * A changed function *body* keeps the same export name and is therefore NOT
 * caught here; CI catches it with `git diff --exit-code -- lib` after a build,
 * which compares the bytes this cannot.
 */
function exportedNames(text) {
  // Line-anchored so prose in a comment ("... export function ...") cannot match.
  return new Set([...text.matchAll(/^[ \t]*export\s+(?:default\s+)?(?:async\s+)?(?:function|const|let|var|class|enum)\s+([A-Za-z_$][\w$]*)/gm)]
    .map(m => m[1]))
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

test('strict-source hygiene: no ts escapes and no any types', async () => {
  const files = await sourceFiles()
  let anys = 0
  const offenders = []
  for (const file of files) {
    const text = await readFile(file, 'utf8')
    if (/@ts-nocheck|@ts-ignore/.test(text)) offenders.push(relative(SRC, file))
    const withoutComments = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    // Match the `any` TYPE only. A bare /\bany\b/ also counted the string
    // literal 'any' — `report-contract.ts` uses it as a sentinel meaning "every
    // level", so the old check was counting three non-types and the <=20 cap it
    // enforced was measuring nothing. An `any` appears as a type when it follows
    // a type position: `: any`, `<any`, `=> any`, `| any`, `any[]`, `any,`,
    // `any)`, `any>`, `as any`, or `any;`.
    const typeAny = /(?:[:<|,(\[]\s*|\bas\s+|\breturn\s+)\bany\b|\bany\b(?=\s*[\[\]>,);=|])/g
    const matches = withoutComments.match(typeAny)
    if (matches) anys += matches.length
  }
  assert.deepEqual(offenders, [], 'no @ts-nocheck/@ts-ignore allowed')
  // Zero, not 20. The cap was written when `any` was common; there are none
  // left, so any new one is a regression rather than a budget.
  assert.equal(anys, 0, `expected 0 any types, found ${anys}`)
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
 * So: size is a review signal only. No file may grow past HARD_LIMIT (a
 * genuine red line that means the module is certainly doing several jobs).
 * Splitting is required only when the module mixes responsibilities; the
 * review decides, not a line count.
 */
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

test('the compiled tree is up to date with src', async () => {
  // A source module edited without rebuilding leaves lib/ describing old
  // behaviour, and nothing else in the suite notices: every test imports the
  // built lib/ either way. Only an added/renamed export is detectable from the
  // source text alone (see exportedNames for why, and for what this cannot see).
  //
  // This replaced an mtimeMs comparison, which proved nothing: `git checkout`
  // stamps every file at once, so after a clone the ordering is arbitrary and
  // the old assertion passed by luck — including for the drift it was for.
  const files = await sourceFiles()
  const drifted = []
  for (const file of files) {
    const rel = relative(SRC, file).replace(/\.ts$/, '.js')
    const libFile = join(LIB, rel)
    if (!existsSync(libFile)) { drifted.push(rel + ' (no build output)'); continue }
    const src = exportedNames(await readFile(file, 'utf8'))
    const lib = exportedNames(await readFile(libFile, 'utf8'))
    const missing = [...src].filter(name => !lib.has(name)).sort()
    if (missing.length > 0) {
      drifted.push(rel + ': not built -> ' + missing.slice(0, 4).join(', '))
    }
  }
  assert.deepEqual(drifted, [], 'lib/ is stale relative to src/; run npm run build')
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
  assert.deepEqual(dirs, ['reports', 'roles', 'runs', 'scheduling', 'sources', 'storage', 'tasks', 'tools'])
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
  // The list of directories and the runtime-only exceptions live in
  // docs/layout.manifest.json, because the same facts are also consumed by
  // build-server.mjs and check-pack.mjs. scripts/check-layout.mjs compares the
  // manifest against package.json, docs/layout.md and the filesystem; this guard
  // covers the one thing a script cannot: that the tree on disk is the declared
  // one.
  const manifest = JSON.parse(await readFile(join(ROOT, 'docs', 'layout.manifest.json'), 'utf8'))
  const runtimeOnly = new Set(manifest.runtimeOnly)
  const allowed = manifest.directories.map(entry => entry.name)
  const entries = await readdir(ROOT, { withFileTypes: true })
  const dirs = entries
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.') && !runtimeOnly.has(entry.name))
    .map(entry => entry.name)
    .sort()
  assert.deepEqual(dirs, [...allowed].sort(), 'a new top-level directory needs docs/layout.manifest.json, build/package wiring and docs/layout.md')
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

test('RUBRIC.md states no hand-written score totals', async () => {
  // The per-section totals used to be written twice: once by hand in the prose
  // and once by scripts/score-rubric.mjs in the `## 总览` table. They disagreed —
  // the prose said 主页 96.4% and 视觉规格 44.4% while the table said 100% for
  // both — and nothing checked the prose, so `score-rubric --check` passed on a
  // document contradicting itself. Scores now live only in the generated table.
  const text = await readFile(join(ROOT, 'RUBRIC.md'), 'utf8')
  const offenders = text.split('\n')
    .map((line, index) => ({ line, number: index + 1 }))
    .filter(({ line }) => /\*\*[^*]*得分\*\*\s*[:：]/.test(line))
    .map(({ number }) => number)
  assert.deepEqual(offenders, [], 'scores live only in the generated ## 总览 table (RUBRIC.md lines: ' + offenders.join(', ') + ')')
})
