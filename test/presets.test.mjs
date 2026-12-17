import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PATCH = join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml')

async function readPatch() { return await readFile(PATCH, 'utf8') }

test('declares eight presets', async () => {
  const text = await readPatch()
  const ids = [...text.matchAll(/^        id: (dti-[a-z-]+|dsh-dti-intel)$/gm)].map(m => m[1])
  assert.equal(new Set(ids).size, 8)
  for (const id of ['dsh-dti-intel','dti-collector-cn','dti-collector-en','dti-verifier','dti-analyst','dti-daily-writer','dti-research-writer','dti-painter']) {
    assert.ok(ids.includes(id), 'missing preset ' + id)
  }
})

test('preset blocks keep their required plugin sections exactly once', async () => {
  const text = await readPatch()
  const blocks = text.split(/^    - id: preset-/m).slice(1)
  assert.equal(blocks.length, 8)
  const common = [
    'persona',
    'agent-instructions',
    'compaction',
    'tool-subagent-control',
  ]
  // The user-facing lead keeps the global skill registry and is not a guarded
  // leaf role. Every delegated role additionally mounts the tool guard, error
  // recorder and isolated skill scope.
  const delegated = ['dti-tool-guard', 'dti-run-error-recorder', 'dti-skill-scope']
  for (const block of blocks) {
    const id = block.split('\n')[0].trim()
    for (const section of [...common, ...(id === 'dsh-dti-intel' ? [] : delegated)]) {
      const matches = block.match(new RegExp('^          - id: ' + section + '$', 'gm')) || []
      assert.equal(matches.length, 1, `${id} must declare exactly one ${section} section, found ${matches.length}`)
    }
  }
})

test('main preset has seven dedicated spawn tools', async () => {
  const text = await readPatch()
  const tools = [...text.matchAll(/toolName: (subagent_dti_[a-z_]+)/g)].map(m => m[1])
  assert.equal(new Set(tools).size, 7)
  for (const tool of ['subagent_dti_collector_cn','subagent_dti_collector_en','subagent_dti_verifier','subagent_dti_analyst','subagent_dti_daily_writer','subagent_dti_research_writer','subagent_dti_painter']) {
    assert.ok(tools.includes(tool), 'missing spawn tool ' + tool)
  }
})

test('role presets isolate a private skill registry; the main preset keeps the global one', async () => {
  const text = await readPatch()
  const blocks = text.split(/^    - id: preset-/m).slice(1)
  assert.equal(blocks.length, 8)
  for (const block of blocks) {
    const id = block.split('\n')[0].trim()
    assert.ok(block.includes("name: '@deepseek-ai/dsh-persona'"), 'missing persona')
    // The role provider serves the shipped skills. A filesystem row here would
    // list every global skill to the role again.
    assert.equal(block.includes("name: '@deepseek-ai/dsh-skill-filesystem'"), false, 'skill filesystem must not return')
    assert.ok(block.includes("name: '@alpar/dsh-dti-intel/role-skills'"), `${id} missing the role provider`)
    if (id === 'dsh-dti-intel') {
      // Interactive main keeps the host registry so skill discovery still works.
      assert.equal(block.includes('skills: true'), false, 'main must not isolate skills')
    } else {
      // Unattended roles get a private registry: only their own skills exist,
      // so no global catalog rides in every request.
      assert.ok(/isolate:\s*\n\s+skills: true/.test(block), `${id} must isolate its skill registry`)
      // An isolated realm with no provider resolves `skills` to undefined, so
      // the group must mount the registry itself before the role provider.
      const group = block.slice(block.indexOf('- id: dti-skill-scope'))
      assert.ok(group.includes("name: '@deepseek-ai/dsh-skill'"), `${id} must provide the isolated skill registry`)
    }
  }
})

test('the main preset is named 情报专家 without the 自动模式 suffix', async () => {
  const patch = await readFile(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  assert.match(patch, /id: dsh-dti-intel\n\s+name: 情报专家\n/)
  assert.equal(patch.includes('数字孪生情报·自动模式'), false, 'old suffix still present')
  // The host preset row carries one `name`; the English name lives in the
  // description, which is the only field the picker shows under it.
  assert.match(patch, /id: dsh-dti-intel\n\s+name: 情报专家\n\s+description: .*Intelligence Expert/)
})

test('order does not decide visibility; the roster filter does', async () => {
  // Regression guard for a wrong assumption: an earlier version asserted that
  // a positive `order` hid a preset from the picker. Measured on a live host,
  // order has no effect on registration or visibility — built-in presets with
  // positive orders are listed normally. Visibility comes from the roster
  // filter in lib/index.js, so that is what this test pins.
  const patch = await readFile(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  const rows = [...patch.matchAll(/id: (dti-[\w-]+)\n\s+name: [^\n]+\n\s+description: [^\n]+\n\s+order: (-?\d+)/g)]
  assert.equal(rows.length, 7, 'expected seven internal roles, got ' + rows.length)
  for (const [, id] of rows) {
    assert.ok(patch.includes('id: ' + id + '\n'), id + ' must stay declared so spawn resolves it')
  }
  const { INTERNAL_ROLE_PRESET_IDS, filterPresetRoster } = await import('../lib/index.js')
  const hidden = filterPresetRoster({ presets: rows.map(([, id]) => ({ id })) })
  assert.deepEqual(hidden.presets, [], 'every internal role must be filtered out of the roster')
  assert.deepEqual(new Set(INTERNAL_ROLE_PRESET_IDS), new Set(rows.map(([, id]) => id)))
})

test('every internal role is still reachable through an agentPreset pointer', async () => {
  const patch = await readFile(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  // A role that is registered but never pointed at is dead weight; one that is
  // pointed at but not registered fails at spawn time.
  const { INTERNAL_ROLE_PRESET_IDS } = await import('../lib/index.js')
  for (const id of INTERNAL_ROLE_PRESET_IDS) {
    assert.ok(patch.includes('id: ' + id), 'role not registered: ' + id)
    assert.ok(patch.includes('agentPreset: ' + id), 'role not wired to a spawn tool: ' + id)
  }
})

test('the plugin list shows a Chinese alias', async () => {
  const pkg = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'))
  assert.ok(pkg.description.startsWith('DTi 新闻情报站（DTi）'), 'description must lead with the alias')
  assert.equal(pkg.displayName, 'DTi 新闻情报站')
})

test('the sidebar entry is named DTi 新闻情报站', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes("panel: 'DTi 新闻情报站'"), 'sidebar label not renamed')
  assert.ok(page.includes("title: 'DTi 新闻情报站'"), 'page title not renamed')
  assert.equal(page.includes("'数字孪生日报'"), false, 'old sidebar label still present')
})

test('every internal role documents that it is delegated, not hand-picked', async () => {
  const patch = await readFile(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  // The host has no hidden flag and refuses an inline persona
  // ("tool-subagent: persona is no longer supported"), so a role must stay a
  // registered preset. The description is the only place left to tell the user
  // they should not open it by hand.
  const { INTERNAL_ROLE_PRESET_IDS } = await import('../lib/index.js')
  for (const id of INTERNAL_ROLE_PRESET_IDS) {
    const block = new RegExp('id: ' + id + '\\n\\s+name: [^\\n]+\\n\\s+description: ([^\\n]+)').exec(patch)
    assert.ok(block, 'role description missing: ' + id)
    assert.ok(/委派|由.*调用|内部/.test(block[1]), id + ' description must say it is delegated: ' + block[1])
  }
})

test('roster filter hides exactly the delegated roles', async () => {
  const { filterPresetRoster, INTERNAL_ROLE_PRESET_IDS } = await import('../lib/index.js')
  const roster = {
    presets: [
      { id: 'dsh-dti-intel' },
      { id: 'standard' },
      ...INTERNAL_ROLE_PRESET_IDS.map(id => ({ id })),
      { id: 'ptc' },
    ],
  }
  const out = filterPresetRoster(roster)
  const ids = out.presets.map(r => r.id)
  assert.deepEqual(ids, ['dsh-dti-intel', 'standard', 'ptc'])
  // The caller's array must not be mutated: the registry still owns it.
  assert.equal(roster.presets.length, 10)
})

test('roster filter passes unknown shapes through untouched', async () => {
  const { filterPresetRoster } = await import('../lib/index.js')
  // A future host may change the roster contract; degrade to "roles visible"
  // rather than throwing inside the registry.
  assert.deepEqual(filterPresetRoster([{ id: 'dti-verifier' }]), [])
  assert.equal(filterPresetRoster(null), null)
  assert.deepEqual(filterPresetRoster({ other: 1 }), { other: 1 })
  assert.deepEqual(filterPresetRoster('nope'), 'nope')
})

test('every internal id in the filter is a declared preset', async () => {
  const { INTERNAL_ROLE_PRESET_IDS } = await import('../lib/index.js')
  const patch = await readFile(join(ROOT, 'preset/dsh-dti-intel/agent.patch.yml'), 'utf8')
  for (const id of INTERNAL_ROLE_PRESET_IDS) {
    assert.ok(patch.includes('id: ' + id + '\n'), id + ' must stay declared so spawn resolves it')
  }
  assert.equal(INTERNAL_ROLE_PRESET_IDS.length, 7)
})

test('patch JS expressions evaluate without a require binding', async () => {
  const patch = await readPatch()
  const expressions = [...patch.matchAll(/!!js\s+"([^"\n]+)"/g)].map(m => m[1])
  assert.ok(expressions.length > 0, 'no !!js expressions found; the guard would be vacuous')
  // The host evaluates these with `process` and `baseUrl`, never with `require`,
  // which is exactly why a require-based path broke both runs after restart.
  // Use a real URL so createRequire(baseUrl).resolve('@dti/...') can find the
  // linked plugin from this checkout, as it does in the live host.
  const baseUrl = new URL('../preset/dsh-dti-intel/agent.patch.yml', import.meta.url).href
  for (const expression of expressions) {
    const fn = new Function('process', 'baseUrl', 'require', 'return (' + expression + ')')
    const evaluate = () => fn(process, baseUrl, undefined)
    assert.doesNotThrow(evaluate, 'expression failed: ' + expression)
    evaluate()
  }
  const rootExpr = expressions.find(e => e.includes('DTI_PIPELINE_ROOT'))
  assert.ok(rootExpr, 'the default cwd must be derived at load time')
  assert.equal(rootExpr.includes('require('), false, 'must not use require in patch expressions')
  const value = new Function('process', 'baseUrl', 'return (' + rootExpr + ')')(
    { ...process, env: { DTI_PIPELINE_ROOT: '', HERMES_HOME: '' }, cwd: () => '/tmp/fallback' },
    baseUrl,
  )
  // No plugin-wide data root: with no explicit override the fallback is the
  // process directory, which is what a host without a workspace resolves to.
  assert.equal(value, '/tmp/fallback', 'no fixed pipeline root is assumed')
  // An explicit override still wins: existing installs keep their data.
  const overridden = new Function('process', 'baseUrl', 'return (' + rootExpr + ')')(
    { ...process, env: { DTI_PIPELINE_ROOT: '/srv/dti', HERMES_HOME: '' } },
    baseUrl,
  )
  assert.equal(overridden, '/srv/dti')
})
