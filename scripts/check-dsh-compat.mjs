#!/usr/bin/env node
/**
 * Assert the DSH host contracts this plugin depends on.
 *
 * Every check here corresponds to a real regression we already hit:
 *   - a Config field without .volatile() silently drops the settings entry
 *   - the card must live in plugins.bundle.config keyed by the bundle name
 *   - the entry id must equal the settings namespace and the cordis row id
 *   - SettingsFormModel.actions().save does not propagate secret writes
 *
 * Run: node scripts/check-dsh-compat.mjs
 */
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const results = []

function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => results.push({ name, ok: true }))
    .catch(error => results.push({ name, ok: false, error: error.message }))
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

async function main() {
  const config = await import(join(ROOT, 'lib/config/index.js'))
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'))
  const patch = await readFile(join(ROOT, 'cordis.patch.yml'), 'utf8')
  const client = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')

  await check('Config is a schemastery schema (callable)', () => {
    // schemastery exposes a callable schema, not a plain object.
    assert(typeof config.Config === 'function', 'Config export missing or not callable')
  })

  await check('every editable Config field is .volatile()', async () => {
    const source = await readFile(join(ROOT, 'src/config/fields.ts'), 'utf8')
    // Strip comments first: a doc comment mentioning .volatile() must not inflate the count.
    const code = source.split('\n').filter(line => !line.trim().startsWith('*') && !line.trim().startsWith('//')).join('\n')
    const fields = code.match(/^\s{2}\w+: z\./gm) || []
    const volatile = code.match(/\.volatile\(\)/g) || []
    assert(fields.length > 0, 'no Config fields found')
    assert(fields.length === volatile.length, `${fields.length} fields but ${volatile.length} .volatile() calls`)
  })

  await check('Config rejects out-of-range values', () => {
    const bad = [
      { pushEnabled: 'yes' },
      { pushEnabled: 1 },
      { pushEnabled: 0 },
      { feishuHomeChatId: 123 },
    ]
    for (const sample of bad) {
      let rejected = false
      try { config.Config(sample) } catch { rejected = true }
      assert(rejected, 'schema accepted invalid value: ' + JSON.stringify(sample))
    }
  })

  await check('settings entry id equals the cordis row id', () => {
    const entryId = (client.match(/ENTRY_ID\s*=\s*'([^']+)'/) || [])[1]
    assert(entryId, 'ENTRY_ID not found in client')
    assert(patch.includes('id: ' + entryId), 'cordis.patch.yml missing id: ' + entryId)
  })

  await check('card is registered into plugins.bundle.config', () => {
    assert(client.includes("'plugins.bundle.config'"), 'slot name plugins.bundle.config not used')
    const bundle = (client.match(/BUNDLE_NAME\s*=\s*'([^']+)'/) || [])[1]
    assert(bundle, 'BUNDLE_NAME not found')
    assert(bundle === pkg.name, 'BUNDLE_NAME ' + bundle + ' != package name ' + pkg.name)
  })

  await check('client injects the UI primitives it uses', () => {
    const inject = (client.match(/exports\.inject\s*=\s*\[([^\]]+)\]/) || [])[1] || ''
    for (const need of ['slots', 'configForms', 'remote']) {
      assert(inject.includes(need), 'client inject missing: ' + need)
    }
  })

  await check('settings card detects the feishu-im plugin and holds no secret', () => {
    assert(client.includes('dsh-plugin-feishu-im'), 'client must reference the feishu-im package')
    assert(client.includes('listBundles'), 'client must detect the plugin via pluginManager')
    assert(!client.includes('credentials.set'), 'client must not write secrets; credentials live in state.json')
  })

  await check('package declares the client bundle entry', () => {
    const exportsMap = pkg.exports || {}
    assert(exportsMap['./client'], 'package.json exports missing ./client')
  })

  const failed = results.filter(r => !r.ok)
  for (const r of results) {
    console.log((r.ok ? 'ok   ' : 'FAIL ') + r.name + (r.ok ? '' : ' -> ' + r.error))
  }
  console.log(`\n${results.length - failed.length}/${results.length} compat checks passed`)
  process.exit(failed.length === 0 ? 0 : 1)
}

main().catch(error => {
  console.error('compat check crashed:', error)
  process.exit(1)
})
