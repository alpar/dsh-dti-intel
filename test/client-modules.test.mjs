import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import vm from 'node:vm'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE_DIR = join(ROOT, 'plugin-page', 'client-src')
const SOURCE = join(ROOT, 'plugin-page', 'client.src.js')
const BUNDLE = join(ROOT, 'plugin-page', 'client.js')
const BUILD_CLIENT = join(ROOT, 'scripts', 'build-client.mjs')
const BUILD_CONFIG_CLIENT = join(ROOT, 'scripts', 'build-config-client.mjs')

const CORE_FRAGMENTS = [
  'prelude.js',
  'constants.js',
  'api.js',
  'atoms.js',
  'board.js',
  'tasks.js',
  'runs.js',
  'app.js',
]

/** The load order, from the manifest — not from filename sorting. */
async function manifestOrder() {
  const mod = await import(pathToFileURL(join(SOURCE_DIR, 'manifest.js')).href)
  return mod.FRAGMENTS
}

/** Fragments present on disk, excluding the manifest itself. */
function fragmentsOnDisk() {
  return readdirSync(SOURCE_DIR)
    .filter(name => name.endsWith('.js') && name !== 'manifest.js')
    .sort()
}

function fragmentText(name) {
  return readFileSync(join(SOURCE_DIR, name), 'utf8')
}

function lineCount(text) {
  return text.trimEnd().split('\n').length
}

/** Rebuild when any fragment or the build script changed. */
function ensureBuild() {
  const inputs = [BUILD_CLIENT, join(SOURCE_DIR, 'manifest.js'), SOURCE, ...fragmentsOnDisk().map(name => join(SOURCE_DIR, name))]
  const newest = Math.max(...inputs.map(file => statSync(file).mtimeMs))
  if (!existsSync(BUNDLE) || statSync(BUNDLE).mtimeMs < newest) {
    execFileSync(process.execPath, [BUILD_CLIENT], { cwd: ROOT, stdio: 'ignore' })
  }
}

function loadFactory(relativeFile) {
  let captured
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load: descriptor => { captured = descriptor },
      },
    },
  }
  sandbox.globalThis = sandbox
  const code = readFileSync(join(ROOT, relativeFile), 'utf8')
  vm.runInNewContext(code, sandbox, { filename: relativeFile })
  return captured
}

test('the manifest opens with the prelude and closes with the app shell', async () => {
  assert.ok(existsSync(SOURCE_DIR), 'plugin-page/client-src directory must exist')
  const names = await manifestOrder()
  for (const name of CORE_FRAGMENTS) {
    assert.ok(names.includes(name), `missing core fragment ${name}`)
  }
  assert.equal(names[0], 'prelude.js', 'the prelude opens the loader envelope')
  assert.equal(names[names.length - 1], 'app.js', 'the app fragment closes it')

  const prelude = fragmentText('prelude.js')
  const firstLine = prelude.split('\n')[0]
  assert.equal(firstLine, "window.__ModuleLoader__.load({ id: '@alpar/dsh-dti-intel-page', factory: require => {")
  assert.ok(prelude.includes('var module = { exports: {} };'), 'module shell must live in the prelude')
  assert.ok(prelude.includes('var exports = module.exports;'), 'exports alias must live in the prelude')
  assert.ok(prelude.includes("const React = require('react');"), 'react must be required in the prelude')
  assert.ok(prelude.includes("require('@deepseek-ai/dsh-client-ui-primitives')"), 'host primitives must be required in the prelude')

  const app = fragmentText('app.js')
  assert.ok(app.includes('function DtiDailyPage(props)'), 'the page component must live in app.js')
  assert.ok(app.includes('function apply(ctx)'), 'apply must live in app.js')
  assert.ok(app.includes('exports.apply = apply;'), 'the app fragment must export apply')
  assert.ok(app.trimEnd().endsWith('return module.exports;\n} });'), 'app.js must close the factory and loader')
})

test('no fragment is large enough to be doing several jobs', async () => {
  const names = await manifestOrder()
  assert.ok(names.length >= 8, 'the page client must be split into at least the eight planned fragments')
  for (const name of names) {
    const count = lineCount(fragmentText(name))
    // Same rule as src/: 900 is the only red line. Size is a review signal,
    // not a limit; a cohesive 600+ line stylesheet is fine.
    assert.ok(count <= 900, `${name} has ${count} lines, over the 900-line red line`)
    assert.ok(count > 0, `${name} must not be empty`)
  }
})

test('build-client concatenates fragments in filename order and enables minify', async () => {
  ensureBuild()
  const script = readFileSync(BUILD_CLIENT, 'utf8')
  assert.ok(script.includes('client-src'), 'build-client must read the fragment directory')
  assert.ok(script.includes('manifest.js'), 'build-client must read the fragment order from the manifest')
  assert.equal(/\.sort\(\)/.test(script), false, 'build-client must not order fragments by filename')
  assert.match(script, /minify:\s*true/, 'build-client must minify the bundle')

  const order = await manifestOrder()
  const onDisk = fragmentsOnDisk()
  assert.deepEqual([...order].sort(), onDisk,
    'manifest.js must list exactly the fragments on disk (no silent orphans)')
  const expected = order
    .map(name => fragmentText(name).replace(/\n+$/, ''))
    .join('\n\n') + '\n'
  const assembled = readFileSync(SOURCE, 'utf8')
  assert.equal(assembled, expected, 'client.src.js must be the sorted concatenation of client-src fragments')
})

test('the minified bundle is materially smaller than the readable source', async () => {
  ensureBuild()
  const sourceSize = statSync(SOURCE).size
  const bundleSize = statSync(BUNDLE).size
  assert.ok(bundleSize < sourceSize * 0.85, `minify must shrink the bundle: ${bundleSize} vs ${sourceSize}`)
  assert.ok(lineCount(readFileSync(BUNDLE, 'utf8')) < lineCount(readFileSync(SOURCE, 'utf8')),
    'the bundle must have fewer lines than the readable source')
})

test('the factory loads from the minified bundle', async () => {
  ensureBuild()
  const descriptor = loadFactory('plugin-page/client.js')
  assert.ok(descriptor, 'the bundle must register through window.__ModuleLoader__')
  assert.equal(descriptor.id, '@alpar/dsh-dti-intel-page')
  assert.equal(typeof descriptor.factory, 'function')

  const stubComponent = () => null
  const primitives = new Proxy({}, { get: () => stubComponent })
  const react = {
    createElement: (...args) => ({ type: args[0], props: args[1] }),
    useState: value => [typeof value === 'function' ? value() : value, () => {}],
    useEffect: () => {},
    useRef: value => ({ current: value }),
    useCallback: fn => fn,
    useMemo: fn => fn(),
  }
  const mod = descriptor.factory(name => {
    if (name === 'react') return react
    if (name.includes('ui-primitives')) return primitives
    return {}
  })
  assert.equal(typeof mod.apply, 'function', 'apply must survive minification')
  assert.equal(typeof mod.DtiDailyPage, 'function', 'DtiDailyPage must survive minification')
  assert.equal(typeof mod.DtiPanelIcon, 'function', 'DtiPanelIcon must survive minification')
  assert.ok(Array.from(mod.inject).includes('slots'), 'the page must inject slots')
  assert.ok(Array.from(mod.inject).includes('locale'), 'the page must follow the locale channel')
  assert.equal(mod.__lazyTest__.snapshotKey('/summary'), 'dti.page.snapshot.v1:/summary', 'lazy hooks must still be reachable')
})

test('client.src.js keeps the lazy test hooks and all six skeleton components', async () => {
  ensureBuild()
  const source = readFileSync(SOURCE, 'utf8')
  assert.ok(source.includes('exports.__lazyTest__'), '__lazyTest__ export must remain in the assembled source')
  const skeletons = ['BoardSkeleton', 'TasksSkeleton', 'RunsSkeleton', 'ReportsSkeleton', 'DetailSkeleton', 'ReportViewSkeleton']
  for (const name of skeletons) {
    assert.ok(source.includes(`function ${name}(`), `missing skeleton component ${name}`)
  }
})

test('build-config-client also enables minify', () => {
  const script = readFileSync(BUILD_CONFIG_CLIENT, 'utf8')
  assert.ok(script.includes('config-ui'), 'build-config-client must keep building the config card')
  assert.match(script, /minify:\s*true/, 'build-config-client must minify its bundle')
})

test('the report detail bar puts the external-open button at the far right', async () => {
  const { readFile } = await import('node:fs/promises')
  const board = await readFile(new URL('../plugin-page/client-src/board.js', import.meta.url), 'utf8')
  const constants = await readFile(new URL('../plugin-page/client-src/constants.js', import.meta.url), 'utf8')
  assert.ok(constants.includes("openHtml: '↗ 浏览器打开'"), 'the label must read ↗ 浏览器打开')
  assert.equal(constants.includes("外部浏览器打开"), false, 'the old label must be gone')
  // A spacer between the back button and the action pushes it to the right edge.
  const bar = board.slice(board.indexOf('dti-report-detail-bar'), board.indexOf("h('iframe'"))
  assert.ok(bar.includes('dti-detail-spacer'), 'a spacer must separate back from the action')
  assert.ok(bar.indexOf('dti-detail-spacer') < bar.indexOf('openHtml'), 'the spacer precedes the action button')
})

test('an overflowing issue dialog survives scrolling and scrollbar drags inside it', async () => {
  const { readFile } = await import('node:fs/promises')
  const board = await readFile(new URL('../plugin-page/client-src/board.js', import.meta.url), 'utf8')
  const start = board.indexOf('const onReflow =')
  const end = board.indexOf("document.addEventListener('mousedown', onDown)", start)
  const reflow = board.slice(start, end)
  assert.ok(reflow.includes("target.closest('.dti-issue-pop')"), 'scroll events from inside the dialog must not dismiss it')
  assert.ok(reflow.includes('setPop(null)'), 'scrolling the page outside the dialog still dismisses it')
  const popupStops = board.match(/onMouseDown: event => \{ if \(event && event\.stopPropagation\) event\.stopPropagation\(\); \}/g) || []
  assert.ok(popupStops.length >= 2, 'mousedown inside either dialog (scrollbar drag included) must not reach the outside-click handler')
})

test('the board and the tasks page share one live-task strip', async () => {
  const { readFile } = await import('node:fs/promises')
  const tasksView = await readFile(new URL('../plugin-page/client-src/tasks-view.js', import.meta.url), 'utf8')
  const app = await readFile(new URL('../plugin-page/client-src/app.js', import.meta.url), 'utf8')
  assert.ok(tasksView.includes('function RunningTasksList('), 'one shared strip must own the running rows')
  assert.ok(tasksView.includes('function RunningTasksPanel('), 'the shell needs a self-loading strip')
  // The strip is page-level: it mounts once in the shell, on every tab, right
  // after the error banner — the tasks page must not render a second copy.
  assert.ok(app.includes("h('div', { className: 'dti-live-strip' }, h(RunningTasksPanel"),
    'the page shell must mount the strip unconditionally')
  assert.equal(tasksView.split('h(RunningTasksList').length - 1, 1,
    'only RunningTasksPanel may mount the list; a second copy would double every row')
  assert.ok(app.indexOf('PageBanners') < app.indexOf('dti-live-strip'),
    'the strip must sit after the error banner')
  // One action reaches the task detail from every page: the shell hands a
  // stamped request to the tasks page, which consumes each one once.
  assert.ok(app.includes('openTask'), 'the shell must own the open-task action')
  assert.ok(tasksView.includes('openTaskRequest'), 'the tasks page must accept the open-task request')
  assert.ok(tasksView.includes("useEndpoint('/tasks'"), 'the strip must read the shared task endpoint')
  // A run that starts while the page is open must appear on its own: the strip
  // polls, and skips hidden pages rather than piling up background requests.
  assert.ok(tasksView.includes('setInterval('), 'the strip must poll for newly started runs')
  assert.ok(tasksView.includes('visibilityState'), 'the poll must skip a hidden page')
})
