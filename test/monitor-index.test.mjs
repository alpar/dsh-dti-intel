import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ALLOWED_SCRIPTS, SCRIPT_FLAGS, WRITING_SCRIPTS, scriptArgv } from '../lib/automation/tools/script-run.js'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

test('孪生 variants normalise into the digital-twin domain', () => {
  // The scope doc lists 孪生 / 数字建模与孪生 / 孪生服务 as synonyms of 数字孪生.
  // A record carrying one of them must land on 数字孪生, not on a domain of its
  // own, or the per-domain counts silently lose those notices.
  const dir = mkdtempSync(join(tmpdir(), 'dti-monitor-variant-'))
  try {
    const variants = ['孪生', '数字建模与孪生', '数字孪生体', '数字孪生平台', '孪生服务']
    const write = (name, value) => writeFileSync(join(dir, name), JSON.stringify(value))
    write('verified_items.json', {
      run_id: 'run-variant', items: variants.map((domain, i) => ({
        candidate_id: 'v' + i, verdict: 'keep', title: '某孪生项目 ' + i + ' 招标公告',
        url: 'https://example.com/v' + i, source: 'tender-cn',
        published_at: '2026-12-17T00:00:00+08:00', source_grade: 'A',
      })),
    })
    write('candidates_cn.json', {
      items: variants.map((domain, i) => ({
        candidate_id: 'v' + i, 领域: domain, 类型: '招标', 项目名称: '某孪生项目 ' + i,
        地区: '上海', 关键日期: "{'发布日期': '2026-12-17'}", 来源链接: 'https://example.com/v' + i,
      })),
    })
    write('candidates_en.json', { items: [] })
    execFileSync('python3', [join(ROOT, 'pipeline/build_monitor_index.py'), '--run-dir', dir, '--today', '2026-12-21'], { cwd: ROOT, encoding: 'utf8' })
    const index = JSON.parse(readFileSync(join(dir, 'monitor_index.json'), 'utf8'))
    const domains = index.groups.flatMap(group => group.items).map(item => item.domain)
    assert.equal(domains.length, variants.length)
    for (const domain of domains) assert.equal(domain, '数字孪生')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), 'dti-monitor-index-'))
  const verified = {
    run_id: 'run-monitor-index', window: { from: '2026-12-14', to: '2026-12-21' },
    items: [
      { candidate_id: 'cn-1', verdict: 'keep', title: '某数字孪生项目（第二次）(TEST26A001) 招标公告', url: 'https://example.com/1', source: 'tender-cn', published_at: '2026-12-17T00:00:00+08:00', source_grade: 'A', window_basis: 'publication_date' },
      { candidate_id: 'cn-drop', verdict: 'drop', reason: 'dup_title', title: '重复项目', url: 'https://example.com/dup', source: 'tender-cn', published_at: '2026-12-16T00:00:00+08:00' },
      { candidate_id: 'cn-2', verdict: 'keep', title: '某中标结果公告', url: 'https://example.com/2', source: 'tender-cn', published_at: '2026-12-15T00:00:00+08:00', source_grade: 'A' },
      { candidate_id: 'cn-3', verdict: 'keep', title: 'Domestic Digital Twin English Notice', url: 'https://www.szggzy.com/3', source: 'tender-cn', published_at: '2026-12-18T00:00:00+08:00', source_grade: 'A' },
      { candidate_id: 'en-1', verdict: 'keep', title: 'Digital Twin Tender Notice', url: 'https://example.com/en-1', source: 'SAM.gov', published_at: '2026-12-16T00:00:00+08:00', source_grade: 'B' },
    ],
  }
  const cn = {
    run_id: 'run-monitor-index', items: [
      { candidate_id: 'cn-1', title: '某数字孪生项目（第二次）(TEST26A001) 招标公告', url: 'https://example.com/1', source: 'tender-cn', 领域: '数字孪生', 类型: '招标', '采购人/招标人': '采购单位甲', 项目名称: '某数字孪生项目（第二次）', 地区: '上海', 关键日期: "{'发布日期': '2026-12-17', '截止日': '2026-12-31 10:00'}", 金额: '预算 300 万元', 来源平台名: '平台甲', 关联点: '数字孪生平台建设', 来源链接: 'https://example.com/1', source_tier: 'official', uncertainty: 'low' },
      { candidate_id: 'cn-drop', title: '重复项目', url: 'https://example.com/dup', 类型: '招标', 领域: '数字孪生' },
      { candidate_id: 'cn-2', title: '某中标结果公告', url: 'https://example.com/2', 类型: '中标', 领域: '物理AI', '采购人/招标人': '采购单位乙', '中标人/成交供应商': '成交公司丙', 项目名称: '某中标项目', 地区: '北京', 关键日期: "{'中标公告日': '2026-12-15'}", 金额: '中标金额 500 万元', 来源平台名: '平台乙', 关联点: '中标实施数字孪生平台' },
      { candidate_id: 'cn-3', title: 'Domestic Digital Twin English Notice', url: 'https://www.szggzy.com/3', type: 'tender', domain: 'digital_twin', buyer: 'Shenzhen Agency', project_title: 'Domestic Digital Twin English Project', region: '广东省深圳市', key_dates: "{'publication_date': '2026-12-18'}", value: "{'amount': 1000000, 'currency': 'CNY', 'text': '预算 100 万元'}", source_platform: '深圳公共资源交易中心', relevance_note: 'Digital twin demonstration.' },
    ],
  }
  const en = {
    run_id: 'run-monitor-index', items: [
      { candidate_id: 'en-1', title: 'Digital Twin Tender Notice', url: 'https://example.com/en-1', type: 'tender', domain: 'digital_twin', buyer: 'Agency', project_title: 'Digital Twin Tender Project', region: 'United States', key_dates: "{'publication_date': '2026-12-16', 'response_deadline': '2027-01-10 17:00'}", value: "{'amount': 1200000, 'currency': 'USD', 'text': '$1,200,000'}", source_platform: 'SAM.gov', relevance_note: 'Digital twin demonstration procurement.' },
    ],
  }
  writeFileSync(join(dir, 'verified_items.json'), JSON.stringify(verified))
  writeFileSync(join(dir, 'candidates_cn.json'), JSON.stringify(cn))
  writeFileSync(join(dir, 'candidates_en.json'), JSON.stringify(en))
  return dir
}

test('build_monitor_index joins verified keeps with candidate fields, sorts and writes both outputs', () => {
  const dir = fixture()
  try {
    const stdout = execFileSync('python3', [join(ROOT, 'pipeline/build_monitor_index.py'), '--run-dir', dir, '--today', '2026-12-21'], { cwd: ROOT, encoding: 'utf8' })
    const printed = JSON.parse(stdout.trim().split('\n').pop())
    assert.equal(printed.ok, true)
    const index = JSON.parse(readFileSync(join(dir, 'monitor_index.json'), 'utf8'))
    assert.equal(index.counts.total, 3, 'only verified keep items, and only China-mainland notices, enter the index')
    assert.deepEqual(index.counts.by_group, { tender: 2, award: 1 })
    assert.equal(index.counts.excluded_non_domestic, 1)
    assert.deepEqual(index.excluded.map(item => item.id), ['en-1'], 'SAM.gov overseas notices are excluded from tender / award')
    assert.deepEqual(index.groups.map(group => group.key), ['tender', 'award'], 'groups follow the fixed order')
    const tender = index.groups[0].items
    assert.equal(tender[0].id, 'cn-1', 'CNY amount (300 万元) sorts above a smaller amount')
    assert.equal(tender[0].project, '某数字孪生项目（第二次）')
    assert.equal(tender[0].code, 'TEST26A001')
    assert.equal(tender[0].buyer, '采购单位甲')
    assert.equal(tender[0].amount, '预算 300 万元')
    assert.equal(tender[0].amount_cny, 3000000)
    assert.equal(tender[0].published, '2026-12-17')
    assert.equal(tender[0].deadline, '2026-12-31 10:00')
    assert.equal(tender[0].source, '平台甲')
    assert.equal(tender[0].domain, '数字孪生')
    assert.equal(tender[1].id, 'cn-3', 'English-named fields from a domestic platform map into the same schema')
    assert.equal(tender[1].buyer, 'Shenzhen Agency')
    assert.equal(tender[1].project, 'Domestic Digital Twin English Project')
    assert.equal(tender[1].amount, '预算 100 万元')
    assert.equal(tender[1].amount_cny, 1000000)
    assert.equal(tender[1].domain, '数字孪生')
    assert.equal(tender[1].region, '广东省深圳市')
    assert.equal(index.groups[1].items[0].winner, '成交公司丙')
    assert.equal(index.groups[1].items[0].amount_cny, 5000000)
    assert.equal(index.items.some(item => item.id === 'cn-drop'), false, 'dropped candidates are excluded')
    assert.equal(index.items.some(item => item.id === 'en-1'), false, 'overseas tender notices are not index items')
    assert.deepEqual(index.deadlines.map(item => [item.id, item.days_left]), [['cn-1', 10]])
    const md = readFileSync(join(dir, 'monitor_index.md'), 'utf8')
    assert.match(md, /^## 招投标 \/ 采购$/m)
    assert.match(md, /^### 1\. 某数字孪生项目（第二次）$/m)
    assert.match(md, /^- 项目编号：TEST26A001$/m)
    assert.match(md, /^- 采购人 \/ 招标人：采购单位甲$/m)
    assert.match(md, /^- 预算 \/ 控制价：预算 300 万元$/m)
    assert.match(md, /^- 截止时间：2026-12-31 10:00$/m)
    assert.match(md, /^- 原文：\[平台甲\]\(https:\/\/example\.com\/1\)$/m)
    assert.match(md, /^### 2\. Domestic Digital Twin English Project$/m)
    assert.match(md, /^## 中标 \/ 成交$/m)
    assert.match(md, /^- 中标人：成交公司丙$/m)
    assert.equal(md.includes('重复项目'), false)
    assert.equal(md.includes('(TEST26A001)'), false)
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('build_monitor_index accepts explicit candidate paths and reports missing fields honestly', () => {
  const dir = fixture()
  try {
    const altDir = mkdtempSync(join(tmpdir(), 'dti-monitor-index-alt-'))
    try {
      writeFileSync(join(altDir, 'v.json'), JSON.stringify({ run_id: 'r', window: { from: '2026-12-14', to: '2026-12-21' }, items: [
        { candidate_id: 'x', verdict: 'keep', title: '无字段的招标公告', url: 'https://example.com/x', source: 'tender-cn', published_at: '2026-12-21T00:00:00+08:00' },
      ] }))
      writeFileSync(join(altDir, 'c.json'), JSON.stringify({ items: [{ candidate_id: 'x', 类型: '招标', title: '无字段的招标公告' }] }))
      const stdout = execFileSync('python3', [join(ROOT, 'pipeline/build_monitor_index.py'), '--run-dir', altDir, '--verified', join(altDir, 'v.json'), '--candidates', join(altDir, 'c.json'), '--today', '2026-12-21'], { cwd: ROOT, encoding: 'utf8' })
      const printed = JSON.parse(stdout.trim().split('\n').pop())
      assert.equal(printed.ok, true)
      const index = JSON.parse(readFileSync(join(altDir, 'monitor_index.json'), 'utf8'))
      assert.equal(index.counts.total, 1)
      assert.equal(index.groups[0].key, 'tender')
      const md = readFileSync(join(altDir, 'monitor_index.md'), 'utf8')
      assert.match(md, /^- 采购人 \/ 招标人：未载明$/m)
      assert.match(md, /^- 预算 \/ 控制价：未载明$/m)
      assert.match(md, /^- 摘要：未载明$/m)
    } finally { rmSync(altDir, { recursive: true, force: true }) }
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('build_monitor_index is on the dti_script_run whitelist with bounded flags', () => {
  assert.ok(ALLOWED_SCRIPTS.includes('build_monitor_index'))
  assert.ok(WRITING_SCRIPTS.includes('build_monitor_index'))
  assert.deepEqual(SCRIPT_FLAGS.build_monitor_index.sort(), ['candidates', 'md-out', 'out', 'run-dir', 'today', 'verified'])
  assert.deepEqual(
    scriptArgv('build_monitor_index', ['--run-dir', 'runs/r1', '--today', '2026-12-21']),
    ['--run-dir', 'runs/r1', '--today', '2026-12-21'],
  )
  assert.throws(() => scriptArgv('build_monitor_index', ['--shell', 'rm']), /script_args_invalid/)
})

test('the toolchain skill documents build_monitor_index', () => {
  const skill = readFileSync(join(ROOT, 'preset/dsh-dti-intel/skills/dti-toolchain/SKILL.md'), 'utf8')
  assert.ok(skill.includes('build_monitor_index.py'))
  assert.ok(skill.includes('monitor_index.md'))
  assert.ok(skill.includes('monitor_index.json'))
  const orchestration = readFileSync(join(ROOT, 'preset/dsh-dti-intel/skills/dti-orchestration/SKILL.md'), 'utf8')
  assert.ok(orchestration.includes('build_monitor_index'))
})
