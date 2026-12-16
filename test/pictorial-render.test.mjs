import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { renderReportHtml } from '../lib/plugin-page/server/reports.js'
import { renderPictorialHtml } from '../lib/plugin-page/server/report-pictorial.js'

const SAMPLE = [
  '## 🌙 一瓣一瓣的春天 2026-12-16',
  '',
  '> 今晚的故事 · 主角：小狐狸阿栗',
  '',
  '### 今晚的故事',
  '冬至这天，小狐狸阿栗趴在木屋的窗台上。',
  '> 插画位：小狐狸趴在窗台看雪花',
  '它数着院子里的梅花，一瓣，两瓣。',
  '### 今晚的寓意',
  '> 耐心等一等，春天会自己把花送来。',
].join('\n')

test('the pictorial category picks the picture-card layout, others keep the front page', () => {
  const card = renderReportHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16', category: 'pictorial' })
  assert.ok(card.includes('article class="dti-pictorial"'), 'pictorial must render the card')
  assert.ok(card.includes('dti-pictorial-head'), 'front page columns must not appear')
  const front = renderReportHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16' })
  assert.equal(front.includes('dti-pictorial'), false, 'a daily report keeps the newspaper front page')
})

test('the card renders the three bands with the title, sections and mascot footer', () => {
  const html = renderPictorialHtml({ title: '🌙 一瓣一瓣的春天', markdown: SAMPLE, date: '2026-12-16', issue: '第 3 期' })
  assert.match(html, /<h1 class="dti-pictorial-title">[^<]*一瓣一瓣的春天/)
  assert.match(html, /dti-pictorial-meta">2026-12-16 · 第 3 期/)
  assert.match(html, /<h2 class="dti-pictorial-section-name">今晚的故事</)
  assert.match(html, /<h2 class="dti-pictorial-section-name">今晚的寓意</)
  assert.ok(html.includes('aria-label="DSH 大肥鱼"'), 'the footer carries the built-in mascot')
  assert.match(html, /DSH 大肥鱼 · 讲个晚安故事给你/)
})

test('a writer placeholder renders as a soft frame, an image as real art', () => {
  const html = renderPictorialHtml({
    title: 'T',
    markdown: '> 插画位：小狐狸趴在窗台看雪花\n\n![场景插画](data:image/svg+xml;base64,eHNz)',
    date: '2026-12-16',
  })
  assert.match(html, /dti-pictorial-placeholder">插画位：小狐狸趴在窗台看雪花/)
  assert.match(html, /<img src="data:image\/svg\+xml;base64,eHNz" alt="场景插画"/)
})

test('the content band has no height cap: a long story stretches the card', () => {
  const html = renderPictorialHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16' })
  // The user asked for a card whose middle band grows without limit; a height
  // cap or a clipping container would silently cut the tale.
  assert.equal(/dti-pictorial-body\{[^}]*max-height/.test(html), false, 'no max-height on the content band')
  assert.equal(/article\.dti-pictorial\{[^}]*max-height/.test(html), false, 'no max-height on the card')
  assert.equal(/article\.dti-pictorial\{[^}]*overflow:\s*hidden(?!;})/.test(html), false)
})

test('markdown text is escaped; only data-uri and http images pass through', () => {
  const html = renderPictorialHtml({
    title: 'T',
    markdown: '### 节\n正文<script>alert(1)</script>与 ![x](file:///etc/passwd) 混写',
    date: '2026-12-16',
  })
  assert.equal(html.includes('<script>alert(1)</script>'), false, 'inline html must be escaped')
  assert.ok(html.includes('&lt;script&gt;'))
  // A file:// src is not an understood image and must not become an <img>.
  assert.equal(html.includes('src="file:///etc/passwd"'), false, 'local file refs must not leak into the page')
})
