import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

function loadFactory(file) {
  let captured
  const sandbox = {
    window: { __ModuleLoader__: { load: descriptor => { captured = descriptor } } },
    React: undefined,
    localStorage: { getItem: () => null, setItem: () => {} },
  }
  sandbox.globalThis = sandbox
  vm.runInNewContext(readFileSync(join(ROOT, file), 'utf8'), sandbox, { filename: file })
  return captured
}

const primitives = new Proxy({}, { get: () => () => null })
function runFactory(descriptor) {
  const react = { createElement: () => null, useState: value => [typeof value === 'function' ? value() : value, () => {}], useEffect: () => {} }
  return descriptor.factory(name => (name === 'react' ? react : primitives))
}

test('config card has general, environment and components tabs', async () => {
  const source = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  assert.ok(source.includes("value: 'general'"), 'general tab missing')
  assert.ok(source.includes("value: 'env'"), 'environment tab missing')
  assert.ok(source.includes("value: 'components'"), 'components tab missing')
  assert.equal(source.includes("value: 'push'"), false, 'the old push tab must be renamed, not kept')
  assert.equal(source.includes("value: 'report'"), false, 'report tab must be removed')
  assert.ok(source.includes('tabEnv'), 'environment tab copy missing')
  assert.ok(source.includes('componentsTitle'), 'components tab copy missing')
  assert.equal(source.includes("panel('quiet'"), false, 'quiet hours must not have its own tab')
  assert.ok(source.includes('.dti-config-panel[hidden]'), 'hidden tab panels must actually hide')
  assert.ok(source.includes('const persist ='), 'every field must auto-save through one path')
  assert.equal(source.includes('h(SettingsForm,'), false, 'no host SettingsForm save button')
  assert.equal(source.includes('dti-config-save'), false, 'no manual save button')
})

test('the environment tab detects the push and cost dependencies only', async () => {
  const source = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  assert.ok(source.includes('DEPENDENCIES'), 'the dependency list must be defined once')
  assert.ok(source.includes('FEISHU_IM_PACKAGE'), 'must name the feishu-im plugin')
  assert.ok(source.includes("'dsh-cost-meter'"), 'must check dsh-cost-meter')
  assert.equal(source.includes("'dsh-free-search'"), false, 'dsh-free-search must no longer be a dependency')
  assert.ok(source.includes('listBundles({})'), 'the remote needs its one argument or it throws')
  assert.ok(source.includes('plugin-manager/changed'), 'must refresh on plugin install changes')
  assert.ok(source.includes('pluginRecheck'), 'must offer a recheck action')
  const panel = source.slice(source.indexOf("panel('env'"), source.indexOf("panel('general'"))
  for (const removed of ["feishuApi('/feishu/connect'", "feishuApi('/feishu/test'", 'SettingsSecretField', 'dti-feishu-secret']) {
    assert.equal(panel.includes(removed), false, 'obsolete Feishu config remains in UI: ' + removed)
  }
})

test('each dependency carries its own install guide, never a shared one', async () => {
  const source = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  // Every entry is { pkg, repo }: one guide per plugin, pointing at that plugin.
  const block = source.slice(source.indexOf('const DEPENDENCIES = ['), source.indexOf('const DEPENDENCY_PACKAGES'))
  const entries = block.match(/\{ pkg: [^}]+\}/g) || []
  assert.equal(entries.length, 2, 'each of the two dependencies needs its own entry')
  for (const entry of entries) assert.ok(/repo: /.test(entry), 'every dependency needs its own repo: ' + entry)
  // The feishu repo lives in a named constant just above the list.
  assert.ok(source.includes('drliuhuan/dsh-plugin-feishu-im'), 'feishu-im guide missing')
  assert.ok(block.includes('Han-1413141/dsh-cost-meter'), 'cost-meter guide missing')
  assert.equal(block.includes('DDDMUC/dsh-free-search'), false, 'free-search guide must be gone')
  // The guide belongs to the missing row, not to a shared footer button.
  const panel = source.slice(source.indexOf("panel('env'"), source.indexOf("panel('general'"))
  assert.ok(panel.includes("className: 'dti-dep-docs'"), 'the guide must render inside the dependency row')
  assert.ok(panel.includes('href: entry.repo'), 'the row must use its own repo')
  assert.equal(panel.includes('href: FEISHU_IM_REPO'), false, 'no shared feishu-only link may remain')
  assert.ok(panel.includes('settled && !ready'), 'the guide shows only for a missing plugin')
})

test('the recheck result renders inside the environment card, not the card footer', async () => {
  const source = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  assert.ok(source.includes('envMessage'), 'the recheck result needs its own state')
  const envPanel = source.slice(source.indexOf("panel('env'"), source.indexOf("panel('general'"))
  assert.ok(envPanel.includes('envMessage.text'), 'the result must render inside the environment card')
  const recheck = source.slice(source.indexOf('const onRecheck'), source.indexOf('const limitField'))
  assert.ok(recheck.includes('setEnvMessage'), 'recheck must write the env result')
  assert.equal(recheck.includes('setMessage('), false, 'recheck must not write the card-level message')
})

test('the push gate and chat id moved to the end of the general tab', async () => {
  const source = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  const envPanel = source.slice(source.indexOf("panel('env'"), source.indexOf("panel('general'"))
  assert.equal(envPanel.includes('onTogglePush'), false, 'the push gate must leave the environment tab')
  assert.equal(envPanel.includes("ct('chatIdLabel')"), false, 'the chat id must leave the environment tab')
  const generalPanel = source.slice(source.indexOf("panel('general'"), source.indexOf("panel('components'"))
  const notify = generalPanel.indexOf('onNotifyToggle')
  const gate = generalPanel.indexOf('onTogglePush')
  const chat = generalPanel.indexOf("ct('chatIdLabel')")
  assert.ok(notify >= 0, 'notifications stay in the general tab')
  assert.ok(gate > notify, 'the push gate must be appended after the existing general controls')
  assert.ok(chat > gate, 'the chat id must follow the push gate at the very end')
})

test('removed preference controls are gone from the UI', async () => {
  const source = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  for (const removed of ['quietHoursStart', 'quietHoursEnd', 'reportLimit', 'dedupWindowDays',
    'autoPublish', 'notifyOnFailure', 'dailySchedule', 'weeklySchedule', 'pushTimeoutMs', 'pushRetryCount']) {
    assert.equal(source.includes(removed), false, 'removed preference still in UI: ' + removed)
  }
})

test('connection copy is bilingual', async () => {
  const mod = runFactory(loadFactory('config-ui/client.js'))
  const copy = mod.__test__.CONNECT_COPY
  assert.deepEqual(Object.keys(copy).sort(), ['en', 'zh'])
  for (const lang of ['zh', 'en']) {
    for (const key of ['tabGeneral', 'tabEnv', 'pushSectionTitle', 'chatIdLabel', 'chatIdHint',
      'envTitle', 'envHint', 'pluginInstallDocs', 'pluginRecheck', 'pluginChecking',
      'depDetected', 'depMissing', 'recheckAllOk', 'recheckMissingList', 'recheckFailed']) {
      assert.equal(typeof copy[lang][key], 'string', `${lang}.${key} missing`)
      assert.ok(copy[lang][key].length > 0)
    }
  }
})

test('push switch auto-saves and the components tab bridges the host rows', async () => {
  const source = await readFile(join(ROOT, 'config-ui/src/client.js'), 'utf8')
  assert.ok(source.includes("'data-dti-config-tab': tab"), 'card must expose the active tab for the host-rows rule')
  assert.ok(source.includes("panel('components'"), 'components panel missing')
  assert.ok(source.includes('bundleRowCount'), 'component count reader missing')
  // Every field now shares one debounced path, the push switch included.
  assert.ok(source.includes("scheduleSave('push', { pushEnabled: value }, 1200"), 'push switch must debounce through scheduleSave')
  assert.ok(source.includes('clearTimeout(saveTimers.current[key])'), 'fields debounce through one path')
  // Leaving the panel or hiding the tab must persist, not drop, pending edits.
  assert.ok(source.includes('const flushAll = () =>'), 'a flush path must exist')
  assert.ok(source.includes('React.useEffect(() => () => { flushAll(); }, [])'), 'unmount must flush')
  assert.ok(source.includes("addEventListener('visibilitychange'"), 'hiding the tab must flush')
})
