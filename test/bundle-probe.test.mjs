import test from 'node:test'
import assert from 'node:assert/strict'
import { createBundleEnabledProbe, enabledBundlesOf, ownPackageName, profileDirOf } from '../lib/automation/scheduling/bundle-probe.js'

const manifest = bundles => JSON.stringify({ name: 'profile', dsh: { profile: { bundles } } })

test('reads the enabled bundle list from the profile manifest', () => {
  const bundles = enabledBundlesOf({
    packageName: 'x',
    profileDir: '/p',
    exists: () => true,
    readFile: () => manifest(['@deepseek-ai/dsh-base', '@alpar/dsh-dti-intel']),
  })
  assert.deepEqual(bundles, ['@deepseek-ai/dsh-base', '@alpar/dsh-dti-intel'])
})

test('an unreadable profile is "cannot tell", never "disabled"', () => {
  // Treating an unknown layout as disabled would stop scheduling on a host
  // whose manifest lives somewhere else, which is worse than a stale timer.
  assert.equal(enabledBundlesOf({ packageName: 'x', profileDir: '/p', exists: () => false }), undefined)
  assert.equal(enabledBundlesOf({ packageName: 'x', profileDir: '/p', exists: () => true, readFile: () => 'not json' }), undefined)
  assert.equal(enabledBundlesOf({ packageName: 'x', profileDir: '/p', exists: () => true, readFile: () => '{}' }), undefined)
})

test('the probe reports enabled, disabled and unknown apart', () => {
  const probe = bundles => createBundleEnabledProbe({
    packageName: '@alpar/dsh-dti-intel',
    profileDir: '/p',
    exists: () => true,
    readFile: () => manifest(bundles),
  })
  assert.equal(probe(['@alpar/dsh-dti-intel']) (), true)
  assert.equal(probe(['@deepseek-ai/dsh-base']) (), false)
  assert.equal(createBundleEnabledProbe({ packageName: '', profileDir: '', exists: () => false })(), undefined)
})

test('the profile directory comes from DSH_PROFILE_HOME, else DSH_HOME/profiles/<profile>', () => {
  assert.equal(profileDirOf({ DSH_PROFILE_HOME: '/explicit/profile' }), '/explicit/profile')
  assert.equal(profileDirOf({ DSH_HOME: '/home/u/.dsh', DSH_PROFILE: 'desktop' }), '/home/u/.dsh/profiles/desktop')
  assert.equal(profileDirOf({ DSH_HOME: '/home/u/.dsh' }), '')
})

test('this package reads its own name, so the probe cannot check a stale literal', () => {
  assert.equal(ownPackageName(), '@alpar/dsh-dti-intel')
})
