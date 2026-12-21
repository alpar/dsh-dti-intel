import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseFrontmatter, parseScalar } from '../lib/automation/tasks/frontmatter.js'
import { loadTemplates } from '../lib/automation/tasks/template-engine.js'
import { listMarkdownTemplates } from '../lib/plugin-page/server/templates.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const TEMPLATES = join(ROOT, 'templates')

test('frontmatter scalars, arrays, quotes and nested roles share one parser', () => {
  const text = [
    '---',
    'title: "带: 冒号的标题"',
    "quoted: ' 保留内侧空格 '",
    'tags: [alpha, "beta gamma", \'delta\']',
    'empty: []',
    'roles:',
    '  - id: collector-cn',
    '    wave: 1',
    '    prompt: "采集 & 核对"',
    '    sources: [rss, github]',
    '  - id: verifier',
    '    wave: 2',
    'timezone: Asia/Shanghai',
    '---',
    '',
    '  正文 {{date}}  ',
    '',
  ].join('\n')
  const parsed = parseFrontmatter(text)
  assert.equal(parsed.meta.title, '带: 冒号的标题')
  assert.equal(parsed.meta.quoted, ' 保留内侧空格 ')
  assert.deepEqual(parsed.meta.tags, ['alpha', 'beta gamma', 'delta'])
  assert.deepEqual(parsed.meta.empty, [])
  assert.equal(parsed.meta.timezone, 'Asia/Shanghai')
  assert.deepEqual(parsed.meta.roles, [
    { id: 'collector-cn', wave: '1', prompt: '采集 & 核对', sources: ['rss', 'github'] },
    { id: 'verifier', wave: '2' },
  ])
  assert.equal(parsed.body, '正文 {{date}}')
  assert.equal(parseScalar(' [ a , "b" ] ')[1], 'b')
})

test('missing or unterminated frontmatter has one consistent body value', () => {
  const plain = parseFrontmatter('\n  无 frontmatter 正文\n')
  assert.deepEqual(plain.meta, {})
  assert.equal(plain.body, '无 frontmatter 正文')
  const broken = parseFrontmatter('---\ntitle: still body\n  正文')
  assert.deepEqual(broken.meta, {})
  assert.equal(broken.body, '---\ntitle: still body\n  正文')
})

test('all sixteen bundled templates parse to the same fields in both surfaces', async () => {
  const engine = await loadTemplates(TEMPLATES)
  const catalog = listMarkdownTemplates(TEMPLATES)
  assert.equal(engine.length, 16)
  assert.equal(catalog.length, 16)
  const byId = new Map(catalog.map(row => [row.id, row]))
  for (const item of engine) {
    const row = byId.get(item.id)
    assert.ok(row, item.id + ' is missing from the page catalog')
    assert.equal(row.version, item.version, item.id + ' version')
    assert.equal(row.title, item.title, item.id + ' title')
    assert.equal(row.summary, item.description, item.id + ' description')
    assert.equal(row.category, item.category, item.id + ' category')
    assert.equal(row.cadence, item.cadence, item.id + ' cadence')
    assert.equal(row.time, item.time, item.id + ' time')
    assert.equal(row.timeZone, item.timezone, item.id + ' timezone')
    assert.deepEqual(row.weekdays, item.weekdays, item.id + ' weekdays')
    assert.equal(row.dayOfMonth ?? 1, item.dayOfMonth ?? 1, item.id + ' dayOfMonth')
    assert.equal(row.output, item.output, item.id + ' output')
    assert.deepEqual(row.variables, item.variables, item.id + ' variables')
    assert.equal(row.instruction, item.instruction, item.id + ' instruction')
    assert.equal(row.body, item.body, item.id + ' body')
  }
})

test('both template surfaces import the shared parser instead of defining one', async () => {
  for (const relative of ['src/automation/tasks/template-engine.ts', 'src/plugin-page/server/templates.ts']) {
    const source = await readFile(join(ROOT, relative), 'utf8')
    assert.equal(/function parseFrontmatter\s*\(/.test(source), false, relative + ' must not define a second parser')
    assert.match(source, /import \{ parseFrontmatter \} from ['"][^'"]*frontmatter\.js['"]/)
  }
  const files = await readdir(join(ROOT, 'templates'))
  assert.equal(files.filter(name => name.endsWith('.md')).length, 16)
})
