import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

test('package declares a DSH bundle with existing patch files', async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'))
  assert.equal(pkg.name, '@alpar/dsh-dti-intel')
  assert.equal(typeof pkg.dsh?.bundle?.patch, 'object')
  for (const patch of pkg.dsh.bundle.patch) {
    await access(join(ROOT, patch))
  }
})

test('package entry and automation entry exist', async () => {
  await access(join(ROOT, 'lib/index.js'))
  await access(join(ROOT, 'lib/automation/index.js'))
  await access(join(ROOT, 'lib/automation/tasks/template-engine.js'))
})

test('parses four data schemas', async () => {
  for (const name of ['candidates','verified','analysis','run-manifest']) {
    const schema = JSON.parse(await readFile(join(ROOT, 'pipeline/schemas/' + name + '.schema.json'), 'utf8'))
    assert.equal(schema.type, 'object')
    assert.ok(schema.properties)
  }
})

test('bundle declares host config row and config entry exists', async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'))
  assert.ok(pkg.dsh.bundle.patch.includes('./cordis.patch.yml'))
  const patch = await readFile(join(ROOT, 'cordis.patch.yml'), 'utf8')
  assert.ok(patch.includes('dti-config'))
  await access(join(ROOT, 'lib/config/index.js'))
  await access(join(ROOT, 'config/plugin-config.schema.json'))
})
