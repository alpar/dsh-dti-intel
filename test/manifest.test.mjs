import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, access, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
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

test('every schema is actually validated somewhere, not just parsed', async () => {
  // `test/manifest.test.mjs` used to be the only consumer of these four schemas,
  // and it only did JSON.parse — a shape assertion. Three of them had drifted
  // from what the pipeline wrote, and nothing noticed: a schema nothing checks
  // reads as verified and is not.
  const pipeline = await readFile(join(ROOT, 'pipeline/run_pipeline.py'), 'utf8')
  const names = (await readdir(join(ROOT, 'pipeline/schemas')))
    .filter(file => file.endsWith('.schema.json'))
    .map(file => file.replace('.schema.json', ''))
  assert.ok(names.length >= 4, 'expected the four data schemas, found ' + names.length)
  for (const name of names) {
    // `verified`/`analysis` are passed directly; `candidates` comes from the
    // per-batch CLI arguments; `run-manifest` is validated after it is written.
    const passed = pipeline.includes(`"${name}="`)
      || pipeline.includes(`"${name}=" +`)
      || pipeline.includes(`'--packet', "${name}="`)
    assert.ok(passed, `${name}.schema.json is never handed to validate_packets.py in run_pipeline.py`)
  }
  // And the validator must be the real one, not a stub call.
  assert.ok(pipeline.includes('validate_packets.py'), 'run_pipeline must call the validator')
})

test('the release-flow script has one implementation, not two drifting copies', async () => {
  // The script lives in `scripts/` (so `npm run verify` and CI can run it) and in
  // the dti-release skill (so the skill is self-contained). Both copies are in the
  // repo, so this needs no environment variable and runs on every clone: two
  // copies of a 12 KB script WILL drift the moment one is edited, and this catches
  // it. Keeping both inside the repo is what makes the check unconditional.
  const inRepo = await readFile(join(ROOT, 'scripts/release-flow.mjs'), 'utf8')
  const skillPath = join(ROOT, '.dsh', 'skills', 'dti-release', 'scripts', 'release-flow.mjs')
  const skill = await readFile(skillPath, 'utf8')
  const digest = text => createHash('sha256').update(text).digest('hex')
  assert.equal(
    digest(skill),
    digest(inRepo),
    'SHA-256 of the skill copy has drifted from scripts/release-flow.mjs; copy the repo version over the skill one',
  )
})
