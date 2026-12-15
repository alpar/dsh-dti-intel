import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const constants = readFileSync(join(ROOT, 'plugin-page/client-src/constants.js'), 'utf8')

function blocks() {
  const copy = constants.match(/const COPY = \{([\s\S]*?)\n  \};/)[1]
  return {
    zh: copy.match(/\n    zh: \{([\s\S]*?)\n    \},/)[1],
    en: copy.match(/\n    en: \{([\s\S]*?)\n    \},/)[1],
  }
}

function keysOf(block) {
  return [...block.matchAll(/\b([a-zA-Z0-9_]+)\s*:\s*(?=['\["`])/g)].map(m => m[1])
}

test('the client COPY tables expose the same keys in both locales', () => {
  const { zh, en } = blocks()
  const zk = keysOf(zh).sort()
  const ek = keysOf(en).sort()
  assert.deepEqual(zk, ek, 'client locale key sets diverged')
  assert.ok(zk.length > 250, 'expected the full copy table, got ' + zk.length)
})

test('placeholder names agree between the client locales', () => {
  const { zh, en } = blocks()
  const pick = (block, key) => block.match(new RegExp('\\b' + key + "\\s*:\\s*('(?:\\\\.|[^'])*')"))?.[1] || ''
  for (const key of keysOf(zh)) {
    const z = pick(zh, key), e = pick(en, key)
    if (z === '' || e === '') continue
    const names = v => [...v.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',')
    assert.equal(names(z), names(e), 'placeholder mismatch for ' + key)
  }
})

test('every server error code has a client sentence', () => {
  const contract = readFileSync(join(ROOT, 'src/plugin-page/contract.ts'), 'utf8')
  const codes = [...contract.matchAll(/^\s+[a-zA-Z]+: '([a-z_]+)',/gm)].map(m => m[1])
  const zh = constants.match(/const ERROR_TEXT = \{([\s\S]*?)\n  \};/)[1].match(/zh: \{([\s\S]*?)\n    \},/)[1]
  const have = new Set([...zh.matchAll(/^\s{6}([a-z_]+):/gm)].map(m => m[1]))
  const missing = codes.filter(code => !have.has(code))
  assert.deepEqual(missing, [], 'error codes without a client sentence')
})

test('a dead copy key does not stay behind: every COPY key is referenced somewhere', () => {
  // A key nothing reads is either a leftover from a removed feature or a typo.
  // Some keys are read through a variable or a nested table, so they count as
  // referenced when the bare identifier appears in any client fragment.
  const dir = join(ROOT, 'plugin-page/client-src')
  const files = ['api.js', 'app.js', 'atoms.js', 'board.js', 'board-stats.js', 'format.js',
    'heatmap.js', 'runs.js', 'skeletons.js', 'snapshots.js', 'task-config.js', 'task-create.js',
    'tasks-view.js', 'tasks.js', 'trigger.js']
  let js = ''
  for (const f of files) js += readFileSync(join(dir, f), 'utf8')
  const { zh } = blocks()
  // `categories` and `state` are lookup tables: their inner keys are read by
  // value (kinds[category]), so only the table name needs a reference.
  const nested = new Set()
  for (const m of zh.matchAll(/^\s{6}(\w+): \{([^}]*)\}/gm)) {
    for (const k of m[2].matchAll(/(\w+)\s*:/g)) nested.add(k[1])
  }
  const dead = keysOf(zh).filter(key => !nested.has(key) && !new RegExp('\\b' + key + '\\b').test(js))
  assert.deepEqual(dead, [], 'unused COPY keys')
})
