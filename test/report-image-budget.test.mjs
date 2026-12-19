import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  INLINE_IMAGE_MAX_BYTES,
  INLINE_IMAGE_TOTAL_ENCODED_MAX_BYTES,
  inlineReportImages,
} from '../lib/plugin-page/service/reports.js'
import { renderPictorialHtml } from '../lib/plugin-page/server/report-pictorial.js'

test('pictorial inline images obey the total budget and keep over-budget references', () => {
  const base = mkdtempSync(join(tmpdir(), 'dti-image-budget-'))
  try {
    const workspace = join(base, 'ws')
    mkdirSync(join(workspace, 'img'), { recursive: true })
    mkdirSync(join(workspace, 'reports'), { recursive: true })
    const head = '<svg xmlns="http://www.w3.org/2000/svg">'
    const tail = '</svg>'
    const filler = 'A'.repeat(INLINE_IMAGE_MAX_BYTES - head.length - tail.length)
    for (let i = 0; i < 5; i += 1) writeFileSync(join(workspace, 'img', `big-${i}.svg`), head + filler + tail)
    const refs = Array.from({ length: 5 }, (_, i) => `![大图 ${i}](img/big-${i}.svg)`)
    const markdown = ['## 🌙 图片预算 2026-12-17', '### 今晚的故事', '正文。', ...refs].join('\n')
    const reportFile = join(workspace, 'reports', '2026-12-17-pictorial-budget.md')
    const inlined = inlineReportImages(markdown, reportFile)
    const uris = inlined.match(/data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+/g) || []
    assert.equal(uris.length, 2, 'only the number of full-size images fitting 6 MiB may be inlined')
    assert.ok(uris.reduce((sum, uri) => sum + uri.length, 0) <= INLINE_IMAGE_TOTAL_ENCODED_MAX_BYTES)
    for (let i = 2; i < 5; i += 1) {
      assert.ok(inlined.includes(refs[i]), `over-budget image ${i} keeps its original reference`)
    }
    const html = renderPictorialHtml({ title: '预算', markdown: inlined, date: '2026-12-17' })
    assert.ok(Buffer.byteLength(html) <= INLINE_IMAGE_TOTAL_ENCODED_MAX_BYTES + 512 * 1024,
      'the rendered HTML stays bounded by the encoded budget plus page chrome')
    assert.equal((html.match(/<img src="data:image\/svg\+xml;base64,/g) || []).length, 2)
  } finally { rmSync(base, { recursive: true, force: true }) }
})

test('a single image over the per-file cap stays a reference', () => {
  const base = mkdtempSync(join(tmpdir(), 'dti-image-single-cap-'))
  try {
    const workspace = join(base, 'ws')
    mkdirSync(join(workspace, 'img'), { recursive: true })
    mkdirSync(join(workspace, 'reports'), { recursive: true })
    const file = join(workspace, 'img', 'too-big.svg')
    writeFileSync(file, '<svg>' + 'A'.repeat(INLINE_IMAGE_MAX_BYTES) + '</svg>')
    const markdown = '![太大](img/too-big.svg)'
    const out = inlineReportImages(markdown, join(workspace, 'reports', 'x.md'))
    assert.equal(out, markdown)
    assert.equal(out.includes('data:image'), false)
  } finally { rmSync(base, { recursive: true, force: true }) }
})

test('pictorial image inlining accepts non-SVG formats', () => {
  const base = mkdtempSync(join(tmpdir(), 'dti-image-formats-'))
  try {
    const workspace = join(base, 'ws')
    mkdirSync(join(workspace, 'reports', 'images'), { recursive: true })
    writeFileSync(join(workspace, 'reports', 'images', 'scene.webp'), Buffer.from('RIFFxxxxWEBP'))
    const markdown = '![场景](images/scene.webp)'
    const out = inlineReportImages(markdown, join(workspace, 'reports', 'x.md'))
    assert.match(out, /^!\[场景\]\(data:image\/webp;base64,/)
  } finally { rmSync(base, { recursive: true, force: true }) }
})
