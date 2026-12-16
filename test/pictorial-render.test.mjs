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
  '它数着院子里的梅花，数了好一会儿。他说：“春天一定会来。”',
  '### 今晚的寓意',
  '耐心等一等，春天会自己把花送来。',
].join('\n')

test('the pictorial category picks the storybook layout, others keep the front page', () => {
  const card = renderReportHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16', category: 'pictorial' })
  assert.ok(card.includes('class="sp" id="sp"'), 'pictorial must render the storybook page')
  assert.ok(card.includes('sp-sec'), 'chapters must render as storybook sections')
  const front = renderReportHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16' })
  assert.equal(front.includes('class="sp"'), false, 'a daily report keeps the newspaper front page')
})

test('prose carries ruby pinyin and dialogue is tinted for read-aloud', () => {
  const html = renderPictorialHtml({ title: '🌙 一瓣一瓣的春天', markdown: SAMPLE, date: '2026-12-16', issue: '第 3 期' })
  assert.match(html, /<h1 class="sp-title">[^<]*一瓣一瓣的春天/)
  assert.match(html, /sp-head-meta">2026-12-16 · 第 3 期/)
  assert.match(html, /<ruby>冬<rt>dōng<\/rt><\/ruby>/, 'every story character gets its reading')
  assert.match(html, /<ruby>了<rt>le<\/rt><\/ruby>/, 'the particle 了 stays neutral')
  assert.match(html, /<rt>zhe<\/rt>/, '数着 keeps the neutral 着')
  assert.match(html, /<rt>huìr<\/rt>/, '一会儿 merges the r-coloring')
  assert.match(html, /<span class="sp-say">/, 'dialogue quotes are tinted')
  assert.match(html, /<h2 class="sp-h">[\s\S]*?今晚的故事/)
  assert.match(html, /sp-moral/, 'the moral section renders as the moral card')
})

test('a writer placeholder renders as a soft frame, an image as real art', () => {
  const html = renderPictorialHtml({
    title: 'T',
    markdown: '> 插画位：小狐狸趴在窗台看雪花\n\n![场景插画](data:image/svg+xml;base64,eHNz)',
    date: '2026-12-16',
  })
  assert.match(html, /sp-placeholder">插画位：小狐狸趴在窗台看雪花/)
  assert.match(html, /<img src="data:image\/svg\+xml;base64,eHNz" alt="场景插画"/)
})

test('the content band has no height cap: a long story stretches the page', () => {
  const html = renderPictorialHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16' })
  // The card grows with the story; a height cap or a clipping container would
  // silently cut the tale.
  assert.equal(/\.sp-main\{[^}]*max-height/.test(html), false, 'no max-height on the content band')
  assert.equal(/\.sp-standalone\{[^}]*max-height/.test(html), false, 'no max-height on the page frame')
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

test('the toolbar ships the pinyin toggle and the moon progress meter', () => {
  const html = renderPictorialHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16' })
  assert.match(html, /<button class="sp-pinyin"[^>]*>拼音<i>开<\/i><\/button>/)
  assert.match(html, /id="spLitRect"/, 'the moon progress meter rides the toolbar')
  assert.match(html, /aria-label="DSH 大肥鱼"/, 'the footer carries the built-in mascot')
})
