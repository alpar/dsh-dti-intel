import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PATCH = join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml')

function blockFor(text, id) {
  const marker = '        id: ' + id
  const start = text.indexOf(marker)
  assert.ok(start >= 0, 'missing block ' + id)
  const next = text.indexOf('\n    - id: preset-', start)
  return next < 0 ? text.slice(start) : text.slice(start, next)
}

test('retrieval presets mount dsh-tool-web: web_search for all three, web_fetch only for collector-cn', async () => {
  const text = await readFile(PATCH, 'utf8')
  for (const id of ['dti-collector-cn','dti-collector-en','dti-verifier']) {
    const block = blockFor(text, id)
    assert.equal(block.includes("name: '@deepseek-ai/dsh-tool-web'"), true, id + ' must mount dsh-tool-web for host web_search')
    assert.ok(/search: true/.test(block), id + ' enables web_search')
  }
  assert.ok(/fetch: true/.test(blockFor(text, 'dti-collector-cn')), 'collector-cn also gets host web_fetch')
  for (const id of ['dti-collector-en','dti-verifier']) {
    assert.ok(/fetch: false/.test(blockFor(text, id)), id + ' leaves web_fetch off')
  }
  for (const id of ['dti-analyst','dti-daily-writer','dti-research-writer','dti-painter']) {
    assert.equal(blockFor(text, id).includes("name: '@deepseek-ai/dsh-tool-web'"), false, id + ' must not mount dsh-tool-web')
  }
})

test('writers use the host run tools instead of bash and have no web', async () => {
  const text = await readFile(PATCH, 'utf8')
  for (const id of ['dti-daily-writer','dti-research-writer']) {
    const block = blockFor(text, id)
    assert.equal(block.includes("name: '@deepseek-ai/dsh-tool-bash'"), false, id + ' must not have bash')
    assert.equal(block.includes("name: '@alpar/dsh-dti-intel/run-tools'"), true, id + ' must mount the host run tools')
    assert.equal(block.includes("name: '@deepseek-ai/dsh-tool-web'"), false, id + ' must not have web')
  }
})

test('every subagent preset drops bash and keeps only read access to fs', async () => {
  const text = await readFile(PATCH, 'utf8')
  for (const id of ['dti-collector-cn','dti-collector-en','dti-verifier','dti-analyst','dti-daily-writer','dti-research-writer','dti-painter']) {
    const block = blockFor(text, id)
    assert.equal(block.includes("name: '@deepseek-ai/dsh-tool-bash'"), false, id + ' must not mount bash')
    assert.equal(block.includes("name: '@alpar/dsh-dti-intel/run-tools'"), true, id + ' must mount dti-run-tools')
    assert.ok(/read: true/.test(block), id + ' keeps read')
    assert.ok(/write: false/.test(block), id + ' has write disabled')
    assert.ok(/edit: false/.test(block), id + ' has edit disabled')
    assert.ok(/applyPatch: false/.test(block), id + ' has apply_patch disabled')
  }
})

test('subagent roles use the DTI tool guard', async () => {
  const text = await readFile(PATCH, 'utf8')
  for (const id of ['dti-collector-cn','dti-collector-en','dti-verifier','dti-analyst','dti-daily-writer','dti-research-writer']) {
    const block = blockFor(text, id)
    assert.equal(block.includes("name: '@alpar/dsh-dti-intel/tool-guard'"), true, id + ' must guard inherited global tools')
  }
})
