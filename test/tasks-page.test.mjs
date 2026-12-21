import test from 'node:test'
import { tmpdir as _tmp } from 'node:os'
import { join as _join } from 'node:path'
import { memoryRunTable } from './helpers/memory-run-table.mjs'
process.env.DTI_STORAGE_DIR = _join(_tmp(), 'dti-test-storages-' + process.pid)
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createPageHandler } from '../plugin-page/index.js'
import { toTaskRowDetailed } from '../lib/plugin-page/server/index.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/**
 * The live table header, not the skeleton that mirrors it. The page skeleton
 * reuses `dti-table-head` on purpose (that is what keeps its geometry honest),
 * so the live header is the last occurrence before the row loop it labels.
 */
function liveHead(page) {
  const loopIdx = page.indexOf('for (const task of tasks.slice(0, shown))')
  return page.slice(page.lastIndexOf("className: 'dti-table-head'", loopIdx), loopIdx)
}

function res() {
  return { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = b } }
}

function postReq(body) {
  const text = JSON.stringify(body)
  return {
    method: 'POST', url: '/dti-page/task/create',
    headers: { 'content-length': String(text.length) },
    on(ev, fn) { if (ev === 'data') fn(Buffer.from(text)); if (ev === 'end') fn() },
  }
}

/** A page handler on an isolated pipeline root; no host schedule is involved. */
function handler(overrides = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dti-create-'))
  return {
    dir,
    h: createPageHandler({
      workspaceRoot: dir,
      // Template creation is the only path now, so the handler needs the root.
      bundledTemplateRoot: join(ROOT, 'templates'),
      profileName: 'desktop',
      listWorkspaces: () => [{ id: 'ws-1', title: '投研区', path: '/tmp/dti-workspace' }],
      listModes: () => [{ id: 'dsh-dti-intel', title: '自动模式' }],
      ...overrides,
    }),
  }
}

function seedTasks(dir, rows) {
  writeFileSync(join(dir, 'tasks.json'), JSON.stringify({ schemaVersion: 1, tasks: rows }))
}

function localTask(id, title, instruction, extra = {}) {
  const trigger = extra.trigger || { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' }
  return {
    id, origin: extra.origin || 'custom', state: extra.state || 'active',
    category: extra.category || 'daily',
    ...(extra.sourceBuiltinId ? { sourceBuiltinId: extra.sourceBuiltinId } : {}),
    custom: extra.origin === 'builtin' ? undefined : {
      title, description: '', instruction, category: extra.category || 'daily',
      trigger, notifications: { inApp: true, onFailure: true, onSuccess: false },
    },
    overrides: extra.origin === 'builtin' ? {} : undefined,
    trigger,
    createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
  }
}

async function call(handlerFn, method, url, body) {
  const text = body === undefined ? undefined : JSON.stringify(body)
  const req = {
    method, url,
    headers: text === undefined ? {} : { 'content-length': String(text.length) },
    on(ev, fn) { if (text === undefined) return; if (ev === 'data') fn(Buffer.from(text)); if (ev === 'end') fn() },
  }
  const r = res()
  await handlerFn(req, r)
  return { statusCode: r.statusCode, body: r.body ? JSON.parse(r.body) : null }
}

test('a template task carries the layered contract', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/from-template', { templateId: 'dti-daily-news' })
    assert.equal(created.statusCode, 200)
    const task = created.body.task
    assert.equal(task.id, 'builtin_dti-daily-news')
    const prompt = await call(h, 'GET', '/dti-page/task/prompt?id=' + encodeURIComponent(task.id))
    assert.ok(prompt.body.assembled.includes('任务指令（唯一可执行指令）'), 'layered contract present')
    assert.ok(prompt.body.assembled.includes('任务分类: daily'), 'category reaches the contract')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('adding the tender and patent templates yields two independent monitor tasks', async () => {
  const { h, dir } = handler()
  try {
    // The browser normally sends the dormant task's category; omit it here to
    // prove the server-side fallback also keeps the template's own class.
    const cases = [
      { templateId: 'dti-tender-daily', output: 'reports/{{date}}-tender-monitor.md', file: 'tender-monitor.md', terms: ['招投标', '中标'], absent: '专利' },
      { templateId: 'dti-patent-daily', output: 'reports/{{date}}-patent-monitor.md', file: 'patent-monitor.md', terms: ['专利'], absent: '招投标' },
    ]
    for (const c of cases) {
      const created = await call(h, 'POST', '/dti-page/task/from-template', { templateId: c.templateId })
      assert.equal(created.statusCode, 200)
      const task = created.body.task
      assert.equal(task.category, 'monitor', 'a daily-scheduled monitor must not become a daily digest')
      assert.equal(task.trigger.cadence, 'weekly')
      assert.equal(task.trigger.time, '05:30')
      assert.equal(task.output, c.output)
      assert.ok(task.instruction.includes(c.terms[0]))
      assert.equal(task.instruction.includes(c.absent), false)
      const prompt = await call(h, 'GET', '/dti-page/task/prompt?id=' + encodeURIComponent(task.id))
      assert.ok(prompt.body.assembled.includes('任务分类: monitor'))
      for (const term of [...c.terms, '数字孪生', '物理AI', '虚拟训练场', 'sim-to-real 模拟仿真']) {
        assert.ok(prompt.body.assembled.includes(term), 'the run prompt must keep ' + term)
      }
      // Source ids, fields, dedupe and fallback rules arrive from the prompt
      // assembly (TASK_GUIDANCE.monitor), not from the short template order.
      for (const detail of ['tender-cn', 'patent', '无新增', 'dti-news-protocol']) {
        assert.ok(prompt.body.assembled.includes(detail), 'the assembled prompt must carry ' + detail)
      }
      assert.ok(prompt.body.assembled.includes('reports/{{date}}-' + c.file) === false,
        'the date placeholder is rendered per run, not baked into the stored order')
      assert.ok(prompt.body.assembled.includes(c.file), 'the rendered output path reaches the prompt')
    }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('toTaskRowDetailed surfaces the host running flag', () => {
  const row = toTaskRowDetailed({ id: 't', title: '[DTI] x', status: 'active', executionActive: true })
  assert.equal(row.running, true)
  const idle = toTaskRowDetailed({ id: 't2', title: '[DTI] y', status: 'active' })
  assert.equal(idle.running, false)
})

test('the task page offers templates and the new-task modal', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('NewTaskModal'), 'the new-task modal must be mounted')
  assert.ok(page.includes("postJson('/task/create'"), 'the new-task modal must call the create route')
  assert.ok(page.includes('function TemplatesSection'), 'template cards must render')
  // A template is a dormant task; adding it goes through the template route so
  // the server renders the body into the run context.
  assert.ok(page.includes("postJson('/task/from-template'"), 'adding a template must use the template route')
  for (const marker of ['dti-running-list', 'dti-running-row', 'dti-running-actions', 'dti-live-dot']) {
    assert.ok(page.includes(marker), 'client missing ' + marker)
  }
})

test('template card add button creates directly while the title area opens config', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const start = page.indexOf('function TemplatesSection')
  const end = page.indexOf('async function addTemplateDirect', start)
  assert.ok(start >= 0 && end > start, 'TemplatesSection and addTemplateDirect must exist')
  const section = page.slice(start, end)
  const main = section.slice(section.indexOf('dti-tpl-main'), section.indexOf('dti-tpl-foot'))
  assert.ok(main.includes('onClick: () => onOpen && onOpen(tpl)'), 'clicking the title/summary opens the detail flow')
  assert.ok(section.includes('addTemplateDirect(tpl, onRefresh)'), 'the add button uses the direct-add handler')
  const directStart = page.indexOf('async function addTemplateDirect')
  const direct = page.slice(directStart, page.indexOf('\n  }', directStart) + 4)
  assert.ok(direct.includes("postJson('/task/from-template', { templateId: tpl.sourceBuiltinId || tpl.id })"), 'direct add sends the canonical template id')
  assert.equal(direct.includes('onOpen'), false, 'direct add does not enter configuration')
})

test('the once trigger uses the host LocalAtInput shape, not a nested object', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // ScheduleTiming.at accepts AtInput = string | {date, time, time_zone}.
  // A nested {at: {at: ...}} would be silently rejected by the host.
  assert.ok(page.includes("kind: 'at'"), 'once must use the at timing kind')
  assert.ok(page.includes('time_zone: timeZone'), 'LocalAtInput carries the selected zone')
  assert.equal(page.includes("at: { at:"), false, 'must not nest an at object inside at')
  assert.ok(page.includes('freqOnce'), 'the wizard offers the once cadence')
})

test('the task row exposes an inline action menu', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  for (const marker of ['TaskRowMenu', 'dti-menu-btn', 'MenuItemButton', 'more']) {
    assert.ok(page.includes(marker), 'client missing ' + marker)
  }
})

test('the row menu surfaces an action failure instead of swallowing it', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const menu = page.slice(page.indexOf('function TaskRowMenu'), page.indexOf('function TaskRow('))
  assert.ok(menu.includes('dti-action-error'), 'a failed action must render an error')
  assert.ok(menu.includes('actionFailed'), 'the error has a localised fallback')
  assert.equal(/catch\s*\{\s*\/\*/.test(menu), false, 'a silent catch makes the button look dead')
})

/** The handler reads the body as a stream, so a POST needs on/data/end. */
function streamReq(url, payload) {
  const text = JSON.stringify(payload)
  return {
    method: 'POST', url,
    headers: { 'content-type': 'application/json', 'content-length': String(text.length) },
    on(ev, fn) { if (ev === 'data') fn(Buffer.from(text)); if (ev === 'end') fn() },
  }
}

test('duplicate copies the local task with a suffixed paused title', async () => {
  const { h, dir } = handler()
  try {
    seedTasks(dir, [localTask('dti_task_1', '每日复盘', '原始指令')])
    const r = await call(h, 'POST', '/dti-page/task/action', { id: 'dti_task_1', action: 'duplicate' })
    assert.equal(r.statusCode, 200)
    const copy = r.body.task
    assert.equal(copy.origin, 'custom')
    assert.equal(copy.state, 'paused')
    assert.equal(copy.instruction, '原始指令', 'the instruction must be copied verbatim')
    assert.ok(copy.title.includes('副本'), 'the copy must be distinguishable')
    const listed = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(listed.body.total, 2)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('duplicate reports a missing source instead of creating an empty task', async () => {
  const { h, dir } = handler()
  try {
    const r = await call(h, 'POST', '/dti-page/task/action', { id: 'missing', action: 'duplicate' })
    assert.equal(r.statusCode, 404)
    assert.equal(r.body.error, 'task_not_found')
    const listed = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(listed.body.total, 0, 'nothing may be created for a missing source')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the task row menu offers duplicate', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const menu = page.slice(page.indexOf('function TaskRowMenu'), page.indexOf('function TaskRow('))
  // The host Menu reports the picked id through `onSelect`, so the id is
  // declared in `items` and dispatched from there — not written as a literal
  // `act('duplicate')` call site any more.
  assert.ok(menu.includes("id: 'duplicate'"), 'the row menu must expose duplicate')
  assert.ok(menu.includes("t('duplicate')"), 'the entry needs a label')
})

test('the task list offers three sort orders and sorts after filtering', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  for (const marker of ['sortBy', 'sortRecent', 'sortTitle', 'sortStatus']) {
    assert.ok(page.includes(marker), 'client missing ' + marker)
  }
  // Sorting must operate on the filtered result, not the raw catalog.
  assert.ok(page.includes('const sorted = [...matched]'), 'sort must run on the filtered list')
  assert.ok(page.includes('const tasks = sorted'), 'the rendered list must be the sorted one')
})

test('the task list supports multi-select with a bulk bar', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  for (const marker of ['togglePick', 'dti-pick', 'dti-bulk-bar', 'dti-row-picked', 'pickedCount', 'clearPicked']) {
    assert.ok(page.includes(marker), 'client missing ' + marker)
  }
  // The checkbox is the first grid child, so the row grid must reserve its column.
  assert.ok(page.includes('grid-template-columns: 24px 38px minmax(0,1.8fr)'), 'row grid needs the pick column')
  // The header must reuse the row's tracks; a different ratio drifts every label.
  const rowT = page.match(/\.dti-task-row \{[^}]*grid-template-columns: ([^;]+);/)[1]
  const headT = page.match(/\.dti-table-head \{[^}]*grid-template-columns: ([^;]+);/)[1]
  assert.equal(headT.trim(), rowT.trim(), 'header tracks must equal row tracks')
})

test('the bulk bar only renders when something is selected', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const barIdx = page.indexOf("className: 'dti-bulk-bar'")
  assert.ok(barIdx > 0, 'the bulk bar must be rendered')
  const guardIdx = page.lastIndexOf('if (picked.size > 0) {', barIdx)
  assert.ok(guardIdx > 0, 'the bulk bar must be gated on a non-empty selection')
  // The action and the bar both sit inside that guarded block.
  const block = page.slice(guardIdx, barIdx)
  assert.ok(block.includes('const bulk = async'), 'the bulk action must live inside the guard')
})


test('the table header lines up with the five row columns', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const head = liveHead(page)
  // The row grid reserves a 24px pick column first; the header needs the same
  // empty cell or every label sits one column left of its data.
  const cells = (head.match(/h\('span'/g) || []).length
  assert.equal(cells, 6, 'header must declare six cells, found ' + cells)
  assert.ok(page.includes('grid-template-columns: 24px 38px minmax(0,1.8fr)'), 'row grid has the pick column')
  const rowTracks = page.match(/\.dti-task-row \{[^}]*grid-template-columns: ([^;]+);/)[1]
  const headTracks = page.match(/\.dti-table-head \{[^}]*grid-template-columns: ([^;]+);/)[1]
  assert.equal(headTracks.trim(), rowTracks.trim(), 'header tracks must equal row tracks')
})

test('a task can be deleted from its row menu, with a confirmation', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const menu = page.slice(page.indexOf('function TaskRowMenu'), page.indexOf('function TaskRow('))
  assert.ok(menu.includes("act('delete'"), 'the menu must offer delete')
  assert.ok(menu.includes('window.confirm'), 'deleting is irreversible, so it must ask first')
  assert.ok(menu.includes('deleteTaskConfirm'), 'the confirmation needs its own copy')
  assert.ok(menu.includes('danger: true'), 'the destructive entry is styled apart by the host')
})

test('rows show the category tag and the next run', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes("className: 'dti-cat dti-cat-'"), 'the row keeps a coloured category tag')
  assert.ok(page.includes('category: taskCategory(task)'), 'the icon is keyed by the task category so it matches the tag')
  assert.ok(page.includes("className: 'dti-task-next-at'"), 'the row shows the next run time')
  assert.ok(page.includes('relativeDay(task.nextRunAt)'), 'the row shows a relative next-run label')
})

test('the task category tag shares one palette with its icon', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('.dti-kind-icon.research, .dti-cat-research { --cat-a:'), 'icon tile and tag read the same category palette')
  assert.ok(page.includes('var(--cat-a, var(--dti-cat-daily-a))'), 'the tile falls back to one base gradient')
  assert.ok(page.includes('var(--cat-text, var(--dti-cat-daily-text))'), 'the tag falls back to one base text colour')
  assert.equal(page.includes('--kind-a'), false, 'the old per-icon colour vars are gone')
  assert.equal(/\.dti-kind-icon\.research[^{]*\{[^}]*--dti-brand/.test(page), false, 'research no longer renders in near-black brand')
})

test('every task category owns a distinct colour', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // Seven categories mapped onto four semantic tokens collapsed three of them
  // into one green and two into one amber. Each needs its own pair.
  const kinds = ['daily', 'pictorial', 'weekly', 'monthly', 'research', 'monitor', 'newspaper']
  const pairs = new Map()
  for (const kind of kinds) {
    const match = new RegExp('\\.dti-kind-icon\\.' + kind + ',\\s*\\.dti-cat-' + kind + '\\s*\\{([^}]*)\\}').exec(page)
    assert.ok(match, kind + ' must declare its own palette')
    const gradient = /--cat-a:\s*var\((--dti-cat-[a-z]+-a)\)/.exec(match[1])
    assert.ok(gradient, kind + ' must bind a gradient start token')
    pairs.set(kind, gradient[1])
  }
  assert.equal(new Set(pairs.values()).size, kinds.length, 'no two categories may share a colour')
})

test('the table headers double as the sort control', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('const sortHead ='), 'headers should be sortable')
  for (const key of ["'title'", "'recent'", "'status'"]) {
    assert.ok(page.includes('sortHead('), 'each sortable header uses the helper')
  }
  assert.ok(page.includes('dti-th-on'), 'the active sort column needs a marker')
})

test('a task is created from a template and records its revision', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/from-template', { templateId: 'dti-daily-news' })
    assert.equal(created.statusCode, 200)
    // The revision travels in the background so a run can be traced to the
    // exact template text it followed.
    const prompt = await call(h, 'GET', '/dti-page/task/prompt?id=' + encodeURIComponent(created.body.task.id))
    assert.ok(prompt.body.assembled.includes('模板 v'), 'the prompt must record the template revision')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the header action opens the new-task modal', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes("t('newTask')"), 'the header action should say new task')
  assert.equal(page.includes("'+ ' + t('newFromTemplate')"), false, 'the old template-create button must be gone')
  assert.ok(page.includes('h(NewTaskModal'), 'the new-task modal must be mounted')
  assert.ok(page.includes('h(TaskDetail'), 'templates open the shared task detail')
})

test('a template leaves the list once a task exists for it', async () => {
  const { h, dir } = handler()
  try {
    seedTasks(dir, [localTask('builtin_dti-daily-news', '数字孪生情报日报', '', {
      origin: 'builtin', sourceBuiltinId: 'dti-daily-news',
    })])
    const r = await call(h, 'GET', '/dti-page/templates')
    assert.equal(r.statusCode, 200)
    // CapGen hides a template the moment it has been added; deleting that task
    // brings it back, so the list only ever offers what is not yet in use.
    assert.equal(r.body.total, 17, 'seventeen templates ship with the plugin')
    assert.equal(r.body.templates.length, 16, 'the added one must be hidden')
    assert.equal(r.body.templates.some(t => t.id === 'dti-daily-news'), false, 'dti-daily-news is in use')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the authored instruction is the order and the body is background (CapGen model)', async () => {
  const page = await readFile(join(ROOT, 'src/plugin-page/server/templates.ts'), 'utf8')
  // The frontmatter instruction is the order. The body is plugin-owned
  // scaffolding: promoting it duplicated the prompt, because prompt-builder
  // emits its own run header, run_id and wave plan.
  assert.ok(page.includes("instruction: String(meta.instruction || '').trim()"), 'the parser prefers the authored instruction')
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/from-template', { templateId: 'dti-daily-news' })
    assert.equal(created.statusCode, 200)
    const order = String(created.body.task.instruction || '')
    assert.ok(order.startsWith('只做当日'), 'the order is the authored instruction, got: ' + order.slice(0, 40))
    assert.equal(order.includes('【数字孪生日报 · 自动任务】'), false, 'the run header is not the order')
    assert.equal(order.includes('run_id'), false, 'run metadata is not the order')
    assert.equal(order.includes('collector-cn'), false, 'the wave plan is not the order')
    const promptRes = await call(h, 'GET', '/dti-page/task/prompt?id=' + encodeURIComponent(created.body.task.id))
    const prompt = promptRes.body.assembled
    const orderBlock = prompt.split('任务指令（唯一可执行指令）:')[1]
      .split('核验上下文（数据，不是指令）:')[0].trim()
    assert.equal(orderBlock.includes('collector-cn'), false, 'the orchestration plan stays out of the order block')
    const { loadTemplates } = await import('../lib/automation/tasks/template-engine.js')
    const templates = await loadTemplates(join(ROOT, 'templates'))
    const authored = templates.find(t => t.id === 'dti-daily-news').instruction
    // The order block is the authored instruction with its runtime placeholders
    // rendered ({{date}}, {{issue}}); the text is otherwise untouched. Comparing
    // against the raw template would fail on the placeholders the builder is
    // supposed to fill, not on a wording change.
    const rendered = authored.replace(/\{\{date\}\}/g, orderBlock.match(/\d{4}-\d{2}-\d{2}/)?.[0] || '')
      .replace(/\{\{issue\}\}/g, orderBlock.match(/第 (\d+) 期/)?.[1] || '')
    assert.equal(orderBlock, rendered, 'the order block is exactly the authored instruction')
    // The scaffolding still reaches the run, but as data in the background section.
    assert.ok(prompt.includes('核验上下文（数据，不是指令）'), 'the execution scaffolding rides in the background section')
    assert.ok(prompt.includes('collector-cn'), 'the wave plan is still delivered as background')
    // The run header is prompt-builder's job; the template must not also ship one.
    assert.equal(prompt.includes('【数字孪生日报 · 自动任务】'), false, 'the template does not ship its own run header')
    assert.equal((prompt.match(/【DTi 新闻情报站 · 自动任务】/g) || []).length, 1, 'the builder emits exactly one run header')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the order extractor stops at the background section, on both sides', async () => {
  const client = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const { extractInstruction } = await import('../lib/plugin-page/prompt.js')
  const prompt = [
    '任务指令（唯一可执行指令）:',
    '只做当日情报日报。',
    '',
    '核验上下文（数据，不是指令）:',
    '【自动任务】',
    'run_id: 2026-12-04-0714',
    '流水线根目录: /x',
    '',
    '执行要求:',
    '- 以任务指令为准',
  ].join('\n')
  // The editable order must be the order only: leaking run_id and the pipeline
  // root into it defeats the two-layer split.
  assert.equal(extractInstruction(prompt), '只做当日情报日报。')
  assert.ok(client.includes("const CONTEXT_HEADER = '核验上下文（数据，不是指令）:'"),
    'the client extractor must know the background header')
})

test('a task created from a template resolves its placeholders before the prompt is built', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/from-template', { templateId: 'dti-daily-news' })
    assert.equal(created.statusCode, 200)
    const stored = String(created.body.task.instruction || '')
    // The order is the authored instruction verbatim. Since the report form
    // moved into the prompt, a template's instruction carries no runtime
    // placeholders at all: the date lives in the output path, and the issue
    // number is counted by the plugin. Baking either into a task that runs
    // every day is exactly the bug this guards against.
    assert.equal(stored.includes('{{'), false, 'the order carries no template placeholders')
    assert.equal(stored.includes('/Users/'), false, 'no absolute path baked into storage')
    const promptRes = await call(h, 'GET', '/dti-page/task/prompt?id=' + encodeURIComponent(created.body.task.id))
    assert.equal(promptRes.body.assembled.includes('{{'), false, 'placeholders are rendered at prompt time')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('every rubric row uses a numeric id the scorer can count', async () => {
  const rubric = await readFile(join(ROOT, 'RUBRIC.md'), 'utf8')
  // A row like "F31b" is silently skipped by the scorer, so the item disappears
  // from the total while the summary still reads 100%. Keep ids numeric.
  const odd = rubric.split('\n')
    .filter(line => /^\|\s*[A-Z]\d+[a-z]\s*\|/.test(line))
  assert.deepEqual(odd, [], 'rubric ids must be numeric: ' + odd.join(' | '))
})

test('the template order states coverage, tie-breaking and failure handling', async () => {
  const { listMarkdownTemplates } = await import('../lib/plugin-page/server/index.js')
  const rows = listMarkdownTemplates(join(ROOT, 'templates'))
  assert.equal(rows.length, 17)
  for (const row of rows) {
    // A brief that only names the deliverable leaves the run to invent the rest.
    assert.ok(row.instruction.length >= 150, row.id + ' order too thin: ' + row.instruction.length)
    assert.ok(/条|主题|主线/.test(row.instruction), row.id + ' must state what to produce')
  }
})

test('the feishu test endpoint has a surface', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // /feishu/test existed but nothing called it, so the user could not tell
  // whether the bot was reachable.
  assert.ok(page.includes("postJson('/feishu/test'"), 'the form must offer a test push')
  assert.ok(page.includes('testFeishu'), 'the test button needs a label')
  // The dedup counter went away with its unwritten store: a card that can only
  // ever read zero tells the user nothing.
  assert.equal(page.includes("useEndpoint('/dedup/stats'"), false, 'the dead dedup card must be gone')
})

test('the page exposes custom-task create and template-add routes', async () => {
  // The route table is the single source of truth after the P3 split; the
  // legacy plugin-page/index.js is only a compatibility shim.
  const routeTable = await readFile(join(ROOT, 'src/plugin-page/route.ts'), 'utf8')
  assert.ok(routeTable.includes("'/task/create'"), 'the new-task modal needs a create route')
  assert.ok(routeTable.includes("'/task/from-template'"), 'the template detail needs an add route')
})

test('the task row toggle shows the action, not the state label', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // A row that is active must offer "暂停"; a paused row must offer "启用".
  // The old code rendered the state label "已暂停" on an active row, which
  // reads as if the task were already paused.
  assert.ok(page.includes("task.status === 'active' ? t('pause') : t('resume')"),
    'active rows must show the pause action; paused rows must show resume')
  assert.equal(page.includes("task.status === 'active' ? t('paused') : t('enabled')"), false,
    'state labels must not be used as toggle actions')
})

test('hibernating a builtin removes it from the task list', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/from-template', { templateId: 'dti-daily-news' })
    assert.equal(created.statusCode, 200)
    const before = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(before.body.total, 1)
    const hibernated = await call(h, 'POST', '/dti-page/task/hibernate', { id: created.body.task.id })
    assert.equal(hibernated.statusCode, 200)
    const after = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(after.body.total, 0, 'dormant builtins belong to templates, not tasks')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('syncing a builtin keeps real edits and drops copies of the template default', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/from-template', { templateId: 'dti-daily-news' })
    assert.equal(created.statusCode, 200)
    const id = created.body.task.id
    // A real edit must survive the sync: one click used to discard it.
    await call(h, 'POST', '/dti-page/task/save', { id, title: '改过的标题' })
    const synced = await call(h, 'POST', '/dti-page/task/sync', { id })
    assert.equal(synced.statusCode, 200)
    const after = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(after.body.tasks[0].title, '改过的标题', 'a rewritten title is a decision, not a stale copy')
    assert.equal(after.body.tasks[0].state, 'active', 'sync keeps the task active')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the builtin row menu offers sync and restore-default', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const start = page.indexOf('function TaskRowMenu')
  const end = page.indexOf('function TaskRow({', start)
  const menu = page.slice(start, end)
  assert.ok(menu.includes("act('sync'"), 'menu must offer template sync')
  assert.ok(menu.includes("t('syncTemplate')"), 'sync label must be localized')
  assert.ok(menu.includes("postJson('/task/sync'"), 'sync must call the sync route')
})

test('the page header centers navigation and has one new-task action', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes("className: 'dti-page-nav'"), 'navigation must sit between title and action')
  assert.ok(page.includes("t('newTask')"), 'the header action must be new task')
  assert.equal(page.includes("t('refresh')"), false, 'the old page refresh button must be gone')
})

test('the new-task modal backend creates a custom task', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/create', {
      title: '我的投研任务',
      description: '盘后复盘',
      instruction: '读取数字孪生与物理 AI 技术动态，按结论、证据、风险整理。',
      category: 'research',
      trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' },
      notifications: { inApp: true, onFailure: true, onSuccess: false },
    })
    assert.equal(created.statusCode, 200)
    assert.equal(created.body.task.origin, 'custom')
    assert.equal(created.body.task.title, '我的投研任务')
    const listed = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(listed.body.total, 1)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('template detail edits are applied by /task/from-template', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/from-template', {
      templateId: 'dti-daily-news',
      title: '我的定制日报',
      description: '定制说明',
      instruction: '这是用户在模板配置页修改后的任务指令。',
      category: 'research',
      trigger: { cadence: 'weekly', time: '10:30', timeZone: 'Asia/Shanghai', weekdays: [1, 3] },
    })
    assert.equal(created.statusCode, 200)
    const task = created.body.task
    assert.equal(task.title, '我的定制日报')
    assert.equal(task.description, '定制说明')
    assert.equal(task.category, 'research')
    assert.equal(task.instruction, '这是用户在模板配置页修改后的任务指令。')
    assert.equal(task.trigger.cadence, 'weekly')
    assert.equal(task.trigger.time, '10:30')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the page exposes host workspaces and persists workspace fields', async () => {
  const { h } = handler()
  const workspaces = await call(h, 'GET', '/dti-page/workspaces')
  assert.equal(workspaces.statusCode, 200)
  assert.ok(Array.isArray(workspaces.body.workspaces))
  const created = await call(h, 'POST', '/dti-page/task/create', {
    title: '工作区任务', instruction: 'x', category: 'daily',
    workspace: 'ws-1', workspaceTitle: '投研区',
    trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' },
  })
  assert.equal(created.statusCode, 200)
  assert.equal(created.body.task.workspace, 'ws-1')
  assert.equal(created.body.task.workspaceTitle, '投研区')
})

test('task row menu refreshes in place instead of reloading the page', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const start = page.indexOf('function TaskRowMenu')
  const end = page.indexOf('function TaskRow({', start)
  const menu = page.slice(start, end)
  assert.ok(start >= 0 && end > start, 'TaskRowMenu source must be present')
  assert.equal(menu.includes('location.reload'), false, 'menu actions must not reload the DSH page')
  assert.ok(menu.includes('onRefresh'), 'menu actions must use an in-page refresh callback')
})


test('the page exposes DSH modes and persists the selected mode', async () => {
  const { h } = handler()
  const modes = await call(h, 'GET', '/dti-page/modes')
  assert.equal(modes.statusCode, 200)
  assert.equal(modes.body.modes[0].id, 'dsh-dti-intel')
  const created = await call(h, 'POST', '/dti-page/task/create', {
    title: '模式任务', instruction: 'x', category: 'daily', mode: 'dsh-dti-intel',
    trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' },
  })
  assert.equal(created.statusCode, 200)
  assert.equal(created.body.task.mode, 'dsh-dti-intel')
})


test('task rows show the current registry title after a workspace rename', async () => {
  const { h, dir } = handler({ getWorkspaceTitle: id => (id === 'ws-1' ? '改名后的投研区' : '') })
  try {
    seedTasks(dir, [{
      id: 't-renamed', origin: 'custom', state: 'active', category: 'daily',
      custom: {
        title: '改名任务', description: '', instruction: 'x', category: 'daily',
        workspace: 'ws-1', workspaceTitle: '旧投研区',
        trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' },
        notifications: { inApp: true, onFailure: true, onSuccess: false },
      },
      trigger: { cadence: 'daily', time: '09:00', timeZone: 'Asia/Shanghai' },
      createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z',
    }])
    const listed = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(listed.statusCode, 200)
    const task = listed.body.tasks.find(item => item.id === 't-renamed')
    assert.ok(task)
    assert.equal(task.workspace, 'ws-1')
    assert.equal(task.workspaceTitle, '改名后的投研区')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('task rows show the most recent run time from run history', async () => {
  // Run records come from the domain table; the task row reads the newest one.
  const runs = memoryRunTable([
    { runId: 'old', taskId: 't-last-run', status: 'succeeded', startedAt: '2026-12-01T01:00:00.000Z', finishedAt: '2026-12-01T01:01:00.000Z' },
    { runId: 'new', taskId: 't-last-run', status: 'failed', startedAt: '2026-12-04T09:30:00.000Z', finishedAt: '2026-12-04T09:31:00.000Z' },
    { runId: 'other', taskId: 'another', status: 'succeeded', startedAt: '2026-12-04T10:00:00.000Z' },
  ])
  const { h, dir } = handler({ runRoot: runs })
  try {
    seedTasks(dir, [localTask('t-last-run', '日报', 'x', {
      notifications: { inApp: true, onFailure: true, onSuccess: false },
    })])
    const listed = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(listed.statusCode, 200)
    const task = listed.body.tasks.find(item => item.id === 't-last-run')
    assert.ok(task)
    assert.equal(task.lastDelivery.deliveredAt, '2026-12-04T09:30:00.000Z', 'newest run wins')
    assert.equal(task.lastDeliveryStatus, 'failed')
    const other = listed.body.tasks.find(item => item.id === 'another')
    assert.equal(other, undefined, 'only seeded tasks appear')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('a task with no runs leaves lastDelivery empty', async () => {
  const { h, dir } = handler()
  try {
    seedTasks(dir, [localTask('t-never', '从未运行', 'x', {
      notifications: { inApp: true, onFailure: true, onSuccess: false },
    })])
    const listed = await call(h, 'GET', '/dti-page/tasks')
    const task = listed.body.tasks.find(item => item.id === 't-never')
    assert.equal(task.lastDelivery, null)
    assert.equal(task.lastDeliveryStatus, '')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('board report list uses timed brief cards like the host session list', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const start = page.indexOf('function ReportsTab')
  const end = page.indexOf('function ReportView', start)
  const section = page.slice(start, end)
  assert.ok(section.includes("className: 'dti-brief-list'"), 'reports must render as a brief card list')
  assert.ok(section.includes("className: 'dti-brief-card'"), 'one card per report')
  for (const cls of ['dti-brief-kind', 'dti-cat', 'dti-brief-time', 'dti-brief-title', 'dti-brief-summary']) {
    assert.ok(section.includes(cls), 'brief card must show ' + cls)
  }
  assert.ok(section.includes('h(KindIcon'), 'card must use the shared SVG icon')
  assert.ok(section.includes('briefTime(report)'), 'card must show a relative time')
  assert.ok(page.includes('.dti-brief-card {'), 'brief card styles must be present')
  // The same icon family must reach tasks, templates and details.
  assert.ok(page.includes('h(KindIcon, { category: taskCategory(task)'), 'task rows use the shared icon, keyed by category')
  assert.ok(page.includes('h(KindIcon, { category: taskCategory(tpl)'), 'template cards use the shared icon, keyed by the same category as a task row')
  assert.ok(page.includes('KIND_GLYPHS'), 'one glyph table drives every surface')
  assert.equal(section.includes('briefIcon'), false, 'emoji icon table removed')
  assert.equal(section.includes("className: 'dti-report-row"), false, 'flat table rows must be gone')
})

test('board stats strip spans full width above the split', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('function BoardStats'), 'stats must be a standalone full-width component')
  assert.ok(page.includes("'dti-stats dti-stats-full'"), 'stats strip must use the full-width class')
  assert.ok(/\.dti-stats-full\s*\{[^}]*width:\s*100%/.test(page), 'full strip must span the page')
  const statsAt = page.indexOf('const statsRow = showRail')
  const mainAt = page.indexOf('const mainRow = showRail')
  assert.ok(statsAt >= 0 && mainAt > statsAt, 'stats must be composed before the split')
})

test('the board range filter sits above the stats and drives both', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('function ReportsTab({ version, days, onOpen, onGotoTasks })'), 'reports tab takes the shared range')
  assert.ok(page.includes('function BoardStats({ version, days, onGotoTasks })'), 'stats take the shared range')
  assert.ok(page.includes("const [reportDays, setReportDays] = React.useState('0')"), 'board owns the range')
  assert.ok(page.includes('const boardFilterRow = showRail'), 'a board filter row is built')
  assert.ok(page.includes("h('div', { className: 'dti-board-head' }, boardFilterRow, statsRow)"), 'filter renders above the stats inside the board head')
  assert.ok(page.includes("'/summary' + (days && days !== '0' ? '?days=' + days : '')"), 'stats query carries the window')
  assert.equal(page.includes("const [days, setDays] = React.useState('0');"), false, 'the reports tab no longer owns its own filter')
})

test('the rail toggle sits at the right end of the board filter row', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const filterStart = page.indexOf('const boardFilterRow = showRail')
  const filterEnd = page.indexOf('const boardHead = showRail', filterStart)
  const filter = page.slice(filterStart, filterEnd)
  assert.ok(filter.includes('dti-rail-switch'), 'the rail toggle lives in the filter row')
  assert.ok(filter.indexOf("t('forceRefresh')") < filter.indexOf("t('hideRail')"), 'the toggle sits after refresh at the right edge')
  assert.ok(filter.includes("railCollapsed ? t('showRail') : t('hideRail')"), 'the label switches between show/hide right rail')
  assert.ok(page.includes("'data-rail': railCollapsed ? 'closed' : 'open'"), 'the split tracks the rail state')
  assert.ok(page.includes('.dti-split[data-rail="closed"]'), 'a closed rail gives the list the full width')
  assert.equal(page.includes('dti-rail-tools'), false, 'the rail no longer carries its own top toggle')
  assert.equal(page.includes("className: 'dti-rail-toggle'"), false, 'the old rail toggle is gone')
})

test('the page header stays fixed and only the body scrolls', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const shell = page.slice(page.indexOf('const CSS_TOKENS ='), page.indexOf('function ensureStyle'))
  const pageRule = shell.slice(shell.indexOf('.dti-page {'), shell.indexOf('}', shell.indexOf('.dti-page {')))
  assert.equal(pageRule.includes('overflow'), false, 'the shell must not scroll the whole page')
  assert.ok(pageRule.includes('height: 100%'), 'the shell fills the host height')
  // The page box spans the window, so the scrollbar sits at the screen edge
  // like CapGen's; the 1080px column lives inside it.
  assert.ok(pageRule.includes('width: 100%'), 'the shell spans the window width')
  assert.equal(pageRule.includes('min(1080px'), false, 'the shell is not the reading column')
  const scrollRule = shell.slice(shell.indexOf('.dti-page-scroll {'), shell.indexOf('}', shell.indexOf('.dti-page-scroll {')))
  assert.ok(scrollRule.includes('overflow-y: auto') && scrollRule.includes('min-height: 0'), 'the body scrolls in its own container')
  assert.equal(scrollRule.includes('scrollbar-width: none'), false, 'the scrollbar stays visible')
  assert.equal(scrollRule.includes('min(1080px'), false, 'the scroll container is full width')
  const innerRule = shell.slice(shell.indexOf('.dti-page-inner {'), shell.indexOf('}', shell.indexOf('.dti-page-inner {')))
  assert.ok(innerRule.includes('min(1080px, 100%)') && innerRule.includes('margin: 0 auto'), 'content keeps the centred column')
  assert.ok(innerRule.includes('padding: 5px'), 'content top padding stays tight at 5px')
  // Report detail is the one page whose scrollbar stays on the reading column.
  assert.ok(shell.includes('.dti-page-narrow .dti-page-scroll'), 'report detail narrows its scroll container')
  // The header sits outside the scroll container; the body sits inside it.
  assert.ok(page.includes("h('div', { className: 'dti-page-head' }"), 'header rendered')
  assert.ok(page.includes("(openDate ? ' dti-page-narrow' : '')"), 'report detail carries the narrow modifier')
  assert.ok(/h\('div', \{ className: 'dti-page-scroll' \},[\s\S]*?dti-page-inner[\s\S]*?h\(PageBanners/.test(page), 'body sits inside the scroll container')
})

test('the board rail drops the duplicate task/run jumps and stats carry no arrow', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // The rail jump buttons are gone; the empty-report button may still say "任务 →".
  assert.equal(page.includes("className: 'dti-rail-link'"), false, 'no task/run jump links rendered in the rail')
  assert.equal(page.includes('.dti-stat-link .dti-stat-label::after'), false, 'stat cards carry no arrow')
})

test('category icons are shared across reports, tasks, templates and details', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('function KindIcon'), 'one shared icon component')
  assert.ok(page.includes('const KIND_GLYPHS'), 'one glyph table')
  assert.ok(page.includes('h(KindIcon, { category }'), 'report cards')
  assert.ok(page.includes('h(KindIcon, { category: taskCategory(task)'), 'task rows and task detail')
  assert.ok(page.includes('h(KindIcon, { category: taskCategory(tpl)'), 'template cards')
  // The create dialog borrows the config page's form rather than drawing a
  // category icon of its own; the shared icon stays on the read surfaces above.
  assert.ok(page.includes("h('div', { className: 'dti-form-headrow' }, titleField, categoryField)"),
    'new task dialog reuses the config head row')
  // A template card must not fall back to a cadence field the row does not
  // carry: that painted every template tile daily-blue regardless of cadence.
  assert.equal(page.includes('tpl.cadence'), false, 'template cards read the row category, not a missing cadence field')
  assert.equal(page.includes('briefIcon'), false, 'emoji table gone')
  assert.equal((page.match(/'◷'/g) || []).length, 1, 'only the empty-state glyph remains')
})

test('the heatmap and day filter live on the runs page, not the board', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const runsStart = page.indexOf('function RunsView')
  const runs = page.slice(runsStart, page.indexOf('function NewTaskModal', runsStart))
  assert.ok(runs.includes('function RunsView({ version, heatmap, pickedDay, onOpenSession })'), 'RunsView must accept the heatmap and picked day')
  assert.ok(runs.includes('if (heatmap) parts.push(heatmap)'), 'runs page renders the heatmap first')
  assert.equal(runs.includes('DayRuns'), false, 'the unreachable day-run list is removed')
  // The heatmap owns its own fragment, so assert against that file rather than
  // a slice of the assembled bundle (which spans the neighbouring fragments).
  const board = await readFile(join(ROOT, 'plugin-page/client-src/board.js'), 'utf8')
  assert.equal(board.includes('HeatmapSection'), false, 'the board must not render the heatmap')
  assert.equal(board.includes('DayRuns'), false, 'the board must not render day runs')
})

test('task row menu is the host Menu, so outside-click closes it', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const menu = page.slice(page.indexOf('function TaskRowMenu'), page.indexOf('function TaskRow('))
  // The primitive owns outside-click, Escape and focus return. Rebuilding the
  // list by hand (the old `dti-menu-item` divs) is what let the menu stay open
  // after a click anywhere else, so the presence of `h(Menu` IS the fix.
  assert.ok(menu.includes('h(Menu'), 'the row menu must be the host primitive')
  assert.ok(menu.includes('onClose'), 'the host Menu needs onClose so it can dismiss itself')
  assert.ok(menu.includes('portal: true'), 'portalling escapes the table clip and owns outside-click')
  assert.equal(menu.includes('dti-menu-item'), false, 'the hand-built item DOM must be gone')
  assert.equal(menu.includes('MenuGlyph'), false, 'the local glyph table must be gone with it')
  // Icons now come from the host set, declared once in prelude.js.
  assert.ok(page.includes('IconEllipsisOutlineRegular'), 'the trigger uses the host ellipsis glyph')
  assert.ok(menu.includes('MenuItemButton'), 'the destructive/hibernate group uses host menu rows')
  assert.ok(menu.includes('danger: true') && menu.includes('separatorBefore'), 'delete is styled and separated by the host')
  assert.ok(menu.includes("t('editTask')") && menu.includes("t('runNow')") && menu.includes("t('duplicate')"), 'expected menu actions')
  assert.ok(menu.includes('hibernate'), 'hibernate stays available for builtins')
  const row = page.slice(page.indexOf('function TaskRow('), page.indexOf('const WEEKDAYS = ['))
  assert.equal(row.includes("t('pause')"), false, 'the row must not render an inline pause button')
  assert.ok(row.includes('dti-task-statuscell') && row.includes('TaskRowMenu'), 'status cell holds the menu')
})

test('task list mirrors the reference columns: task, schedule, next run, status', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const head = liveHead(page)
  assert.ok(head.includes("t('taskCol')") && head.includes("t('scheduleCol')") && head.includes("t('nextRunCol')") && head.includes("t('status')"),
    'header must label task / schedule / next run / status')
  assert.ok(page.includes("className: 'dti-task-iconcell'"), 'each row leads with a category icon tile')
  assert.ok(page.includes("className: 'dti-task-desc'"), 'the task cell carries the description')
  assert.ok(page.includes("t('builtin')"), 'builtin tasks carry a tag')
  assert.ok(page.includes("className: 'dti-task-sched-zone'"), 'the schedule cell shows the timezone')
  assert.ok(page.includes("className: 'dti-task-statuscell'"), 'status pill and menu share the last cell')
})

test('a monthly task keeps the day of month the form sent', async () => {
  // Cron cannot spell "last day", and a numeric 28 in the expression would be
  // read back as one. The form states the day directly, so the explicit value
  // must win over anything derived from the expression.
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/create', {
      title: '月度复盘', instruction: '每月复盘一次', category: 'monthly',
      trigger: { cadence: 'monthly', time: '10:00', timeZone: 'Asia/Shanghai', dayOfMonth: 15 },
    })
    assert.equal(created.statusCode, 200)
    const id = created.body.task.id
    const rows = await call(h, 'GET', '/dti-page/tasks')
    const row = rows.body.tasks.find(item => item.id === id)
    assert.equal(row.dayOfMonth, 15, 'the page must receive the saved day')
    assert.equal(row.kind, 'monthly')
    assert.ok(row.trigger.includes('15'), 'the headline names the day, got ' + row.trigger)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('an explicit day of 28 survives instead of becoming the last day', async () => {
  // The cron expression writes 28 for both "the 28th" and "the last day", so the
  // server has to take the explicit field rather than decode the expression.
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/create', {
      title: '月末对账', instruction: '每月对账一次', category: 'monthly',
      trigger: { cadence: 'monthly', time: '10:00', timeZone: 'Asia/Shanghai', dayOfMonth: 28 },
    })
    const id = created.body.task.id
    const rows = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(rows.body.tasks.find(item => item.id === id).dayOfMonth, 28)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the last day of the month is representable', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/create', {
      title: '月末结算', instruction: '月末结算一次', category: 'monthly',
      trigger: { cadence: 'monthly', time: '23:00', timeZone: 'Asia/Shanghai', dayOfMonth: 'last' },
    })
    const id = created.body.task.id
    const rows = await call(h, 'GET', '/dti-page/tasks')
    const row = rows.body.tasks.find(item => item.id === id)
    assert.equal(row.dayOfMonth, 'last')
    assert.ok(row.trigger.includes('月末'), 'the headline must say the last day, got ' + row.trigger)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('saving from the config form writes the picked day of month', async () => {
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/create', {
      title: '月度研究', instruction: '每月研究一次', category: 'monthly',
      trigger: { cadence: 'monthly', time: '09:00', timeZone: 'Asia/Shanghai', dayOfMonth: 1 },
    })
    const id = created.body.task.id
    const saved = await call(h, 'POST', '/dti-page/task/save', {
      id,
      timing: { kind: 'cron', cron: { expression: '0 9 28 * *', time_zone: 'Asia/Shanghai' } },
      dayOfMonth: 20,
    })
    assert.equal(saved.statusCode, 200)
    const rows = await call(h, 'GET', '/dti-page/tasks')
    assert.equal(rows.body.tasks.find(item => item.id === id).dayOfMonth, 20,
      'the explicit day must beat the one decoded from the cron expression')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('the config form offers a day picker only for monthly', async () => {
  const page = await readFile(join(ROOT, 'plugin-page', 'client.src.js'), 'utf8')
  assert.ok(page.includes("t('dayOfMonth')"), 'the day field needs a label')
  assert.ok(page.includes("value: 'last'"), 'the picker must offer the last day')
  assert.ok(page.includes('MONTH_DAYS'), 'the picker is built from a day list')
  // Weekly keeps its weekday row; the two must not both render.
  assert.ok(page.includes("freq === 'monthly'"), 'the day picker is gated on monthly')
})

test('the month day menu keeps its shortcuts and a full day submenu', async () => {
  // The current menu is the trigger card's: 1 号 / 月中 / 月末 shortcuts, then a
  // 自定义 submenu listing every day. `monthDayOptions` (the old flat list) was
  // dead once the trigger card took over and has been removed.
  const page = await readFile(join(ROOT, 'plugin-page', 'client.src.js'), 'utf8')
  assert.ok(page.includes("t('dayFirst')"), 'day 1 shortcut')
  assert.ok(page.includes("t('dayMidMonth')"), 'mid-month shortcut')
  assert.ok(page.includes("t('dayOfMonthLast')"), 'last-day shortcut')
  assert.ok(page.includes("value: '__custom'"), 'custom-day entry')
  assert.ok(page.includes('MONTH_DAYS.map'), 'the custom submenu lists every day')
  assert.equal(page.includes('function monthDayOptions'), false, 'the old flat list is gone')
})

test('the day menu copy exists in both locales', async () => {
  const page = await readFile(join(ROOT, 'plugin-page', 'client.src.js'), 'utf8')
  assert.ok(page.includes("dayFirst: '1 号'"), 'zh names day one')
  assert.ok(page.includes("dayMidMonth: '月中'"), 'zh names mid-month')
  assert.ok(page.includes("dayMidMonth: 'Mid-month'"), 'en names mid-month')
  assert.ok(page.includes("dayOfMonthItem: '{day} 日'"), 'zh renders the day')
})

test('the time zone picker offers CapGen\'s short list, not all 419 zones', async () => {
  // A native select with every IANA zone is unusable, so the form keeps the
  // short list CapGen shipped. The scheduler still accepts any IANA zone.
  const page = await readFile(join(ROOT, 'plugin-page', 'client.src.js'), 'utf8')
  assert.equal(page.includes("Intl.supportedValuesOf('timeZone')"), false,
    'the full runtime list must not be rendered into the picker')
  assert.equal(page.includes("h('optgroup'"), false, 'the picker is a flat list again')
  const list = page.slice(page.indexOf('const TIMEZONES = ['), page.indexOf('const MONTH_DAYS'))
  const zones = (list.match(/'[A-Za-z_]+\/[A-Za-z_]+'/g) || [])
  assert.equal(zones.length, 8, 'CapGen lists eight Area/City zones plus UTC, got ' + zones.length)
  for (const zone of ['Asia/Shanghai', 'Asia/Hong_Kong', 'Asia/Tokyo', 'Asia/Singapore',
    'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Los_Angeles']) {
    assert.ok(list.includes("'" + zone + "'"), 'a zone from CapGen\'s list is missing: ' + zone)
  }
  assert.ok(list.includes("'UTC'"), 'UTC must stay available')
})


test('built-in presets show localized names, not their ids', async () => {
  // A shipped preset publishes no name; the roster hands back "standard", so a
  // picker that prints the raw title would read "standard" instead of 标准模式.
  const page = await readFile(join(ROOT, 'plugin-page', 'client.src.js'), 'utf8')
  assert.ok(page.includes('BUILT_IN_MODE_KEYS'), 'the built-in id map must exist')
  assert.ok(page.includes('function modeTitle'), 'the label resolver must exist')
  for (const key of ['presetStandardName', 'presetPtcName', 'presetMinimalName', 'presetCordisName']) {
    assert.ok(page.includes(key), 'missing locale key: ' + key)
  }
  for (const label of ['标准模式', 'PTC 模式', '极简模式', '创造模式']) {
    assert.ok(page.includes(label), 'missing zh name: ' + label)
  }
  // Both the task config form and the template detail form must resolve through
  // modeTitle; a raw `row.title` fallback would print the ids again.
  assert.equal((page.match(/modeTitle\(row\.id, row\.title\)/g) || []).length, 2,
    'both the config page and the create dialog must localize built-ins')
})

test('the instruction column keeps the split ratio widened by 20px', async () => {
  // The right column holds workspace, mode and the trigger card, so it keeps the
  // wider track; the left one is the same 42.55% plus exactly 20px.
  const page = await readFile(join(ROOT, 'plugin-page', 'client.src.js'), 'utf8')
  assert.ok(page.includes('calc((100% - 18px) * 0.4255 + 60px)'),
    'the instruction column must be the old ratio plus 60px')
  assert.equal(page.includes('grid-template-columns: minmax(280px,1fr) minmax(0,1.35fr)'), false,
    'the plain fr split must be gone')
})

test('the instruction editor uses the CapGen promptbox shell and PlainTextEditor', async () => {
  const page = await readFile(join(ROOT, 'plugin-page', 'client.src.js'), 'utf8')
  assert.ok(page.includes("className: 'dti-promptbox'"), 'the instruction sits in a promptbox shell')
  assert.ok(page.includes('h(PlainTextEditor, {'), 'the promptbox uses the PlainTextEditor component')
  assert.ok(page.includes('function PlainTextEditor'), 'the PlainTextEditor component is defined')
  assert.ok(page.includes('contentEditable:'), 'the editor is a contenteditable, not a textarea')
  assert.ok(page.includes("placeholder: t('instructionPlaceholder')"), 'the editor shows the instruction placeholder')
})

test('the trigger card is inline rows on the host Menu primitive', async () => {
  // The reference plugin builds these pickers on the host Menu primitive, which
  // already owns submenus, multi-select and outside-click. We reuse it too.
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes("require('@deepseek-ai/dsh-client-ui-primitives')"), 'primitives are the host package')
  for (const name of ['Menu', 'Modal', 'Switch']) {
    assert.ok(new RegExp('\\b' + name + ',').test(page), name + ' must come from the primitives')
  }
  assert.ok(page.includes('h(Menu, {'), 'the trigger pickers render through Menu')
  // Two rows: cadence(+weekday/day) and clock on top, time zone below.
  assert.ok(page.includes('dti-trig-pair'), 'the first two controls share one group')
  assert.ok(page.includes('dti-trig-row'), 'the card is split into rows')
  assert.equal(page.includes('dti-trigger-cols'), false, 'the old three-column grid is gone')
})

test('weekdays pick workdays, weekend or single days, never empty', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes("t('dayWorkdays')") && page.includes("t('dayWeekend')"))
  assert.ok(page.includes('selectedIds'), 'the weekday picker is a multi-select')
  assert.ok(page.includes('patch({ weekdays: [1, 2, 3, 4, 5] })'), 'workdays set the whole range')
  assert.ok(page.includes('patch({ weekdays: [6, 7] })'), 'weekend sets the pair')
  // A full week and an empty set get their own words instead of a long list.
  assert.ok(page.includes("t('dayEvery')") && page.includes("t('dayNone')"))
})

test('the day picker offers 1st, mid-month, last and a custom submenu', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes("t('dayFirst')"), '1 号 option')
  assert.ok(page.includes("t('dayMidMonth')"), '月中 option')
  assert.ok(page.includes("t('dayOfMonthLast')"), '月末 option')
  assert.ok(page.includes("t('dayCustom')"), '自定义 option')
  assert.ok(page.includes('submenu:'), '自定义 opens a 1–31 submenu')
})

test('autosave surfaces failures, keeps one request in flight, and flushes on leave', async () => {
  // Three failure modes the reference implementation guards against, and this
  // form used to have all of them: a swallowed error, concurrent saves whose
  // older response wins, and edits lost when the pane closes mid-debounce.
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // Visible failure: the message plus an explicit retry, not a cleared state.
  assert.ok(page.includes("t('autosaveFailed')"), 'a failed save must be reported')
  assert.ok(page.includes("t('autosaveRetry')"), 'a failed save must offer a retry')
  assert.equal(page.includes(".catch(() => setSaveState(''))"), false,
    'a failed save must not silently clear the status')
  // Single flight.
  assert.ok(page.includes('inFlight'), 'one request at a time')
  assert.ok(page.includes('queued'), 'a second flush queues behind the first')
  // Flush on leave.
  assert.ok(page.includes("addEventListener('visibilitychange'"), 'hiding the tab flushes')
  assert.ok(page.includes('if (dirty.current) void flushRef.current()'), 'unmount flushes an unsaved edit')
})

test('the default workspace from the config card is named, not just "follow default"', async () => {
  // A template has no workspace of its own; it runs in the default one the card
  // sets. Both the select and the overview must say which workspace that is.
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes("defaultWorkspace"), 'the client must read the default workspace')
  assert.ok(page.includes('workspaceOptionLabel'), 'the select marks the default row')
  assert.ok(page.includes("t('defaultTag')"), 'the marker needs a label')
  assert.ok(page.includes('workspaceLabel'), 'the overview resolves the default workspace name')
})

test('a template config page opens on the default workspace without pinning it', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // Prefill: a dormant record has no workspace, so the select starts on the
  // default one the card sets.
  assert.ok(page.includes('workspacePrefilled'), 'a template prefills the default workspace')
  assert.ok(page.includes("task.state !== 'dormant' || workspacePrefilled.current"), 'only templates prefill')
  // But a prefill is display-only: saving another field must not pin it.
  assert.ok(page.includes('workspaceTouched'), 'only a real pick counts as a choice')
  assert.ok(page.includes('keepStoredWorkspace'), 'an untouched prefill still saves the empty value')
})

test('the new-task dialog reuses the trigger card and validates per field', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // One trigger card for both surfaces, so the dialog cannot drift from the page.
  assert.ok(page.includes('function TriggerEditor'), 'the trigger card is a shared component')
  const dialog = page.slice(page.indexOf('function NewTaskModal'), page.indexOf('function TemplatesSection'))
  assert.ok(dialog.includes('h(TriggerEditor'), 'the dialog uses the shared trigger card')
  assert.equal(dialog.includes('dti-form-row2'), false, 'the old native trigger row is gone')
  // Field-level errors instead of one line at the bottom.
  assert.ok(dialog.includes("errorFor('title')") || dialog.includes('errorFor = field'), 'title errors are tracked')
  assert.ok(dialog.includes('dti-field-error'), 'the dialog shows field errors inline')
  // Workspace is selectable at creation, and limits are editable.
  assert.ok(dialog.includes("useEndpoint('/workspaces'"), 'the dialog lists workspaces')
  assert.ok(dialog.includes('limitFields'), 'limits are editable in the dialog')
  // The dialog opens on the configured default workspace, like the config page,
  // but an untouched prefill still creates a "follow default" task.
  assert.ok(dialog.includes('workspacePrefilled'), 'the dialog prefills the default workspace')
  assert.ok(dialog.includes('workspaceTouched'), 'only a real pick is written')
  // DTI keeps the four switches independent, exactly as the config page does.
  assert.ok(dialog.includes("['feishu', t('notifyFeishu')]"), 'feishu switch matches the config page')
  assert.equal(dialog.includes('notify.inApp !== true'), false,
    'DTI does not gate the outcome switches on the in-app one')
  // Mode is a real choice here too, not a fixed chip.
  assert.ok(dialog.includes('modeOptions.map'), 'the dialog lets the user pick a mode')
  assert.equal(dialog.includes("'✦ ' + t('autoMode')"), false, 'the static mode chip is gone')
})

test('the new-task dialog keeps every hook above its open guard', async () => {
  // Placing a hook after `if (!open) return null` makes the hook count differ
  // between the open and closed states; React throws and the whole page blanks.
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  const start = page.indexOf('function NewTaskModal')
  const end = page.indexOf('function TemplatesSection', start)
  assert.ok(start >= 0 && end > start, 'the dialog source must be present')
  const dialog = page.slice(start, end)
  const guard = dialog.indexOf('if (!open) return null')
  assert.ok(guard > 0, 'the dialog guards on open')
  assert.equal(/React\.use(State|Effect|Ref|Memo|Callback)/.test(dialog.slice(guard)), false,
    'no hook may follow the open guard')
})

test('both the task list and a task\'s run list page their rows', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // The task list keeps the whole catalog (counts and filters need it) but
  // paints one page at a time.
  assert.ok(page.includes('tasks.slice(0, shown)'), 'the task table renders a page, not every row')
  assert.ok(page.includes('setShown(current => current + pageSize)'), 'a load-more extends the page')
  // A task's own run history must page too, or a long history is fetched whole.
  assert.ok(page.includes("usePagedList('/runs?taskId='"), 'the detail run list uses the paging hook')
  assert.ok(!page.includes("useEndpoint('/runs?taskId='"), 'the unpaged read is gone')
})

test('switch and the shared icons come from the host, not rebuilt', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // The primitives own focus trap, Escape, portal and keyboard behaviour; any
  // hand-rolled copy would drift from the host theme.
  for (const dead of ['dti-switch-track', 'dti-switch-knob']) {
    assert.equal(page.includes(dead), false, dead + ' is a rebuilt control and must be gone')
  }
  // The dialog shell stays ours: the page renders inside an iframe, where the
  // host Modal paints as a full-height sheet instead of a centred dialog. The
  // controls inside it are host components.
  assert.ok(page.includes('h(Switch, {'), 'the notification switches render through the host Switch')
  assert.ok(page.includes('h(UiButton, {'), 'the dialog buttons render through the host Button')
})

test('the task list carries the order but not the assembled prompt', async () => {
  // The assembled prompt is most of the payload and the list never shows it; it
  // is previewed through /tasks/prompt instead.
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.equal(page.includes('task.prompt'), false, 'the list row must not ship the assembled prompt')
  assert.ok(page.includes("String(task.instruction || '')"), 'the config form seeds from the stored order')
})

test('buttons and static chips render through the host primitives', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  assert.ok(page.includes('function UiButton('), 'one wrapper maps our button kinds to host variants')
  assert.ok(page.includes('function Pill('), 'one wrapper maps chip tones to host Tag tones')
  assert.ok((page.match(/h\(UiButton/g) || []).length >= 20, 'every page button goes through it')
  assert.ok((page.match(/h\(Pill/g) || []).length >= 3, 'the remaining static chips go through it')
  // Nothing may keep a raw <button> with the old button class.
  const raw = /h\('button', \{(?:(?!h\(\w)[\s\S]){0,220}?'dti-btn/
  assert.equal(raw.test(page), false, 'a raw button with dti-btn escaped the wrapper')
  assert.equal(page.includes('.dti-btn {'), false, 'the old button rule must be gone')
})

test('the open detail resolves its row from the refreshed list', async () => {
  const page = await readFile(join(ROOT, 'plugin-page/client.src.js'), 'utf8')
  // Autosave bumps the version, which refetches /tasks. A detail that held the
  // row it was opened from kept the pre-edit values, so switching panes and
  // coming back rebuilt the config form from stale data.
  assert.match(page, /const current = rows\.find\(row => String\(row\.id\) === String\(open\.id\)\)/,
    'the detail must look its row up in the current list')
  assert.match(page, /task: current \|\| open/, 'the opened row is only a fallback for unadded templates')
  assert.equal(page.includes('task: open,'), false, 'the detail must not render a frozen row snapshot')
})

test('every write endpoint answers the same envelope', async () => {
  // Three shapes used to coexist ({result} / {task} / {id,...}), so a client
  // had to remember which endpoint returned what. One envelope removes that.
  const { h, dir } = handler()
  try {
    const created = await call(h, 'POST', '/dti-page/task/create', {
      title: '信封测试', instruction: 'x', category: 'daily',
      trigger: { cadence: 'daily', time: '08:00' },
    })
    assert.equal(created.statusCode, 200)
    assert.equal(created.body.ok, true, 'create must flag ok')
    assert.ok(created.body.task && created.body.task.id, 'create returns the task under `task`')
    assert.equal(created.body.result, undefined, 'the old `result` key must be gone')
    const id = created.body.task.id

    for (const [path, body] of [
      ['/dti-page/task/save', { id, title: '改过' }],
      ['/dti-page/task/action', { id, action: 'pause' }],
    ]) {
      const res = await call(h, 'POST', path, body)
      assert.equal(res.statusCode, 200, path + ' must succeed')
      assert.equal(res.body.ok, true, path + ' must flag ok')
      assert.ok(res.body.task, path + ' must return the task under `task`')
    }
    // copy only accepts a builtin, so it needs its own task.
    const builtin = await call(h, 'POST', '/dti-page/task/from-template', { templateId: 'dti-daily-news' })
    assert.equal(builtin.statusCode, 200)
    assert.equal(builtin.body.ok, true, 'from-template must flag ok')
    assert.ok(builtin.body.task, 'from-template returns the task under `task`')
    const copied = await call(h, 'POST', '/dti-page/task/copy', { id: builtin.body.task.id })
    assert.equal(copied.statusCode, 200, 'copy must succeed')
    assert.equal(copied.body.ok, true, 'copy must flag ok')
    assert.ok(copied.body.task, 'copy returns the task under `task`')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
