import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const { translate, translator, resolveLocale, LOCALES } = await import(join(ROOT, 'lib/automation/i18n.js'))

const zh = JSON.parse(await readFile(join(ROOT, 'locale/zh.json'), 'utf8'))
const en = JSON.parse(await readFile(join(ROOT, 'locale/en.json'), 'utf8'))

function flatten(node, prefix = '') {
  const out = []
  for (const [key, value] of Object.entries(node || {})) {
    const path = prefix ? prefix + '.' + key : key
    if (value && typeof value === 'object' && !Array.isArray(value)) out.push(...flatten(value, path))
    else out.push(path)
  }
  return out
}

test('zh and en expose exactly the same key set', () => {
  const zhKeys = flatten(zh).sort()
  const enKeys = flatten(en).sort()
  assert.deepEqual(zhKeys, enKeys, 'locale key sets diverged')
  assert.ok(zhKeys.length > 40, 'expected a substantial key set, got ' + zhKeys.length)
})

test('no locale value is empty or a bare placeholder', () => {
  for (const [locale, table] of Object.entries({ zh, en })) {
    for (const key of flatten(table)) {
      const value = key.split('.').reduce((node, part) => node[part], table)
      assert.equal(typeof value, 'string', locale + '.' + key + ' is not a string')
      assert.ok(value.trim().length > 0, locale + '.' + key + ' is empty')
    }
  }
})

test('placeholder names agree between locales', () => {
  const names = text => (String(text).match(/\{(\w+)\}/g) || []).sort().join(',')
  for (const key of flatten(zh)) {
    const zhValue = key.split('.').reduce((n, p) => n[p], zh)
    const enValue = key.split('.').reduce((n, p) => n[p], en)
    assert.equal(names(zhValue), names(enValue), 'placeholder mismatch for ' + key)
  }
})

test('missing keys fall back to the key, never throw', () => {
  assert.equal(translate('zh', 'does.not.exist'), 'does.not.exist')
  assert.equal(translate('zh', 'card.title'), zh.card.title)
  assert.equal(translate('en', 'card.title'), en.card.title)
  // Unknown locale falls back to the default locale.
  assert.equal(translate('fr', 'card.title'), zh.card.title)
})

test('placeholder substitution is literal and leaves unknown names intact', () => {
  assert.equal(translate('en', 'card.saveFailed', { message: 'boom' }), 'Save failed: boom')
  assert.equal(translate('en', 'card.saveFailed', { message: 'USD 100' }), 'Save failed: USD 100')
  assert.equal(translate('zh', 'card.saveFailed', {}), '保存失败：{message}')
})

test('translator binds one locale', () => {
  const t = translator('en')
  assert.equal(t('card.title'), en.card.title)
  assert.equal(resolveLocale('en'), 'en')
  assert.equal(resolveLocale('klingon'), 'zh')
  assert.deepEqual(Object.keys(LOCALES).sort(), ['en', 'zh'])
})

test('the client bundle carries the same tables and lookup semantics', async () => {
  const client = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  assert.ok(client.includes('LOCALE_TABLES'), 'client must embed locale tables')
  // The embedded copy must contain the same top-level sections as the files.
  for (const section of ['card', 'fields', 'tools', 'errors', 'params', 'logs']) {
    assert.ok(client.includes('"' + section + '"'), 'client locale table missing section: ' + section)
  }
  assert.ok(client.includes('digLocale'), 'client must implement the same lookup helper')
})

test('tool descriptions and errors resolve through i18n', async () => {
  const automation = await readFile(join(ROOT, 'src/automation/index.ts'), 'utf8')
  assert.doesNotMatch(automation, /description: '[A-Z]/, 'literal English description still present')
  assert.ok(automation.includes("t('tools."), 'tool descriptions must use t()')
  assert.ok(automation.includes("t('errors."), 'error messages must use t()')
})

test('meta.detail points each locale at an existing, distinct detail page', async () => {
  assert.equal(zh.meta.detail, 'plugin-page/README.zh.md')
  assert.equal(en.meta.detail, 'plugin-page/README.en.md')
  assert.notEqual(zh.meta.detail, en.meta.detail, 'locales must not share one detail page')
  for (const rel of [zh.meta.detail, en.meta.detail]) {
    const text = await readFile(join(ROOT, rel), 'utf8')
    assert.ok(text.length > 200, rel + ' is too short to be a detail page')
  }
  // The old broken link must be gone from the root README.
  const rootReadme = await readFile(join(ROOT, 'README.md'), 'utf8')
  assert.equal(rootReadme.includes('docs/plugin-detail-page-config-spec.md'), false)
})
