import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

test('P5 drill copies nested scripts and bin, not just hashes them', async () => {
  const drill = await readFile(join(ROOT, 'pipeline/p5_switch_drill.py'), 'utf8')
  // A hash-only backup restores nothing; the drill must copy the bytes too.
  assert.match(drill, /shutil\.copy2\(path, os\.path\.join\(dest_dir, name\)\)/)
  assert.match(drill, /Copy, do not only hash/)
})

test('P5 drill never sends a Feishu message on its own', async () => {
  const drill = await readFile(join(ROOT, 'pipeline/p5_switch_drill.py'), 'utf8')
  assert.match(drill, /"sent": False/)
  assert.match(drill, /explicit user authorisation/)
  assert.doesNotMatch(drill, /dsh_feishu_send/)
})

test('P5 manifest shows a green switch drill with an intact rollback', async () => {
  const raw = await readFile(join(ROOT, 'shadow/p5-drill/p5-manifest.json'), 'utf8')
  const data = JSON.parse(raw)
  assert.equal(data.switch_ready, true)
  assert.deepEqual(data.blocking, [])
  assert.equal(data.feishu_sent, false)
  assert.equal(data.checks.backup.ok, true)
  assert.ok(data.checks.backup.files.length >= 12)
  assert.equal(data.checks.rollback.ok, true)
  assert.deepEqual(data.checks.rollback.mismatched, [])
  assert.equal(data.checks.lint.ok, true)
  assert.equal(data.checks.feishu.sent, false)
})
