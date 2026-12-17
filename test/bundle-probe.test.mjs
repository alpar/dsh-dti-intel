import test from 'node:test'
import assert from 'node:assert/strict'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { createBundleEnabledProbe, enabledBundlesOf, ownPackageName, profileDirOf } from '../lib/automation/scheduling/bundle-probe.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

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

test('the profile directory is found in argv when no env variable names it', () => {
  // The Desktop app passes the profile directory as an argument and sets
  // neither DSH_PROFILE nor DSH_PROFILE_DIR. Reading only env left the probe
  // permanently at "cannot tell" in the app users actually run, which is how
  // the first attempt at this fix shipped broken.
  const home = homedir()
  assert.equal(
    profileDirOf({ HOME: home }, ['dsh', '--profile', 'desktop']),
    join(home, '.dsh', 'profiles', 'desktop'),
  )
  assert.equal(
    profileDirOf({ HOME: home }, ['dsh', '--profile=dti-web']),
    join(home, '.dsh', 'profiles', 'dti-web'),
  )
})

test('an explicit DSH_PROFILE_DIR wins over every guess', () => {
  assert.equal(
    profileDirOf({ DSH_PROFILE_DIR: '/app/profile', DSH_PROFILE: 'other' }, ['dsh', '--profile', 'third']),
    '/app/profile',
  )
})

test('this package reads its own name, so the probe cannot check a stale literal', () => {
  assert.equal(ownPackageName(), '@alpar/dsh-dti-intel')
})

// The seam that shipped broken: each half was unit-tested against a
// hand-written boolean, so a probe whose `true` meant ENABLED could be wired to
// a gate whose `true` meant STOP and every test stayed green. These two read the
// real wiring and the real probe contract, so that inversion now fails.
test('assembly wires the probe with the polarity the probe documents', () => {
  const source = readFileSync(join(ROOT, 'src', 'automation', 'assembly.ts'), 'utf8')
  const wiring = /shouldStop:\s*\(\)\s*=>\s*createBundleEnabledProbe\([^)]*\)\(\)\s*===\s*(true|false)/.exec(source)
  assert.ok(wiring !== null, 'assembly must wire createBundleEnabledProbe into shouldStop')
  assert.equal(wiring[1], 'false', 'stop only when the probe reports NOT enabled')
})

test('the probe answers true for an enabled bundle and false for a disabled one', () => {
  const withBundles = bundles => createBundleEnabledProbe({
    packageName: '@alpar/dsh-dti-intel',
    profileDir: '/p',
    exists: () => true,
    readFile: () => manifest(bundles),
  })
  assert.equal(withBundles(['@alpar/dsh-dti-intel'])(), true, 'listed means enabled')
  assert.equal(withBundles([])(), false, 'unlisted means disabled')
})
