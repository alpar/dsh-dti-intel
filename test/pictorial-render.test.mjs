import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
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

test('the pictorial golden stays byte-identical', () => {
  const html = renderPictorialHtml({ title: '🌙 一瓣一瓣的春天', markdown: SAMPLE, date: '2026-12-16', issue: '第 3 期' })
  assert.equal(
    createHash('sha256').update(html).digest('hex'),
    '4b25d0ff0819a75c1024108fb3b3db9a04b9842c2c1da3604b7f259c7a99eb6a',
  )
})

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

test('time-named chapters render as sections and 故事寓意 stays the moral card', () => {
  const html = renderPictorialHtml({
    title: 'T',
    markdown: ['### 太阳落山时', '天边烧起一片晚霞。', '### 夜深了', '月亮爬上了树梢。', '### 故事寓意', '分享让光更亮。'].join('\n'),
    date: '2026-12-16',
  })
  assert.match(html, /<h2 class="sp-h">[\s\S]*?太阳落山时/)
  assert.match(html, /<h2 class="sp-h">[\s\S]*?夜深了/)
  assert.match(html, /sp-moral[\s\S]*?故事寓意/)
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

test('art embeds inside the prose and the text wraps around it', () => {
  const art = 'data:image/svg+xml;base64,eHNz'
  const html = renderPictorialHtml({
    title: 'T',
    markdown: ['### 今晚的故事', '正文段落。', `![窗台小景](${art})`, '后续段落。'].join('\n'),
    date: '2026-12-16',
  })
  // The default placement floats right inside the story text — the prose wraps
  // the picture instead of the picture splitting the page.
  assert.match(html, /<figure class="sp-fig"><div class="sp-art"><img src="data:image\/svg\+xml;base64,eHNz"/)
  assert.match(html, /class="sp-text"[\s\S]*<figure class="sp-fig"/, 'the art rides inside the prose block')
  // The picture sits between paragraphs: prose follows it, or nothing wraps it.
  assert.match(html, /<\/figure><p>/, 'a paragraph follows the picture inside the prose flow')
  const tail = renderPictorialHtml({
    title: 'T',
    markdown: ['### 今晚的故事', '第一段。', '第二段。', '第三段。', `![节尾插画](${art})`].join('\n'),
    date: '2026-12-16',
  })
  // A reference left on the section's last line has no prose after it; the
  // renderer hoists it above the final paragraph so the last sentences wrap it.
  // (Prose text is per-character ruby, so assert on positions, not literals.)
  const figAt = tail.indexOf('<figure class="sp-fig"')
  const lastPAt = tail.lastIndexOf('<p>')
  assert.ok(figAt > 0 && lastPAt > figAt, 'a trailing art is hoisted above the final paragraph')
  assert.match(tail, /<\/figure><p>/, 'and the final paragraph then wraps around it')
  // The caption decides where the picture lands: it moves to the front fifth
  // of the paragraph its caption describes, wherever the reference line sat.
  const matched = renderPictorialHtml({
    title: 'T',
    markdown: ['### 今晚的故事', '小棠趴在窗台往外看，院子里一片白。', '雪地上留下一小串脚印。', `![雪地脚印](${art})`].join('\n'),
    date: '2026-12-16',
  })
  const firstP = matched.indexOf('<p>')
  const secondP = matched.indexOf('<p>', firstP + 1)
  const figPos = matched.indexOf('<figure class="sp-fig"')
  assert.ok(figPos > firstP && figPos < secondP, 'the picture lands at the front of the paragraph its caption describes')
  // The moral section always opens with its picture, before any sentence.
  const moral = renderPictorialHtml({
    title: 'T',
    markdown: ['### 今晚的寓意', '慢慢来的事情，最后都会开成花。', `![寓意插画](${art})`].join('\n'),
    date: '2026-12-16',
  })
  const moralCard = moral.slice(moral.indexOf('sp-moral'))
  assert.ok(moralCard.indexOf('<figure') < moralCard.indexOf('<p>'), 'the moral picture leads its section')
  assert.equal(tail.includes('class="sp-fig-wide"'), false, 'bare references never go full-width')
  // Placement markers ride in the alt text.
  const left = renderPictorialHtml({ title: 'T', markdown: `![场景|左](${art})`, date: '2026-12-16' })
  assert.match(left, /<figure class="sp-fig sp-fig-sp-left">/, 'the 左 marker floats the art left')
  assert.equal(left.includes('alt="场景|左"'), false, 'the marker never leaks into the caption')
  const wide = renderPictorialHtml({ title: 'T', markdown: `![雪原全景|通栏](${art})`, date: '2026-12-16' })
  assert.match(wide, /<figure class="sp-fig-wide">/, 'the 通栏 marker spans the column')
  assert.equal(wide.includes('alt="雪原全景|通栏"'), false, 'the marker never leaks into the alt')
})

test('the footer is the deep-night card with the shipped whale vector', () => {
  const html = renderPictorialHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16' })
  assert.match(html, /<div class="sp-foot-card">/, 'the footer renders as the deep-night card')
  assert.match(html, /sp-foot-decor/, 'the candle glow and stars ride behind the copy')
  assert.match(html, /🌙 晚安时间/, 'the good-night badge opens the copy column')
  assert.match(html, /class="sp-foot-art"/, 'the whale sits in its own column')
  assert.match(html, /鲸鱼女仆|aria-label="DSH 大肥鱼"/, 'the mascot ships detailed, or falls back built-in')
  assert.match(html, /sp-foot-meta">DSH 大肥鱼 · 2026-12-16/)
})

test('the toolbar ships the pinyin toggle and the moon progress meter', () => {
  const html = renderPictorialHtml({ title: 'T', markdown: SAMPLE, date: '2026-12-16' })
  assert.match(html, /<button class="sp-pinyin"[^>]*>拼音<i>开<\/i><\/button>/)
  assert.match(html, /id="spLitRect"/, 'the moon progress meter rides the toolbar')
  assert.match(html, /aria-label="DSH 大肥鱼/, 'the footer carries the shipped mascot vector')
})

test('an unmatched picture is rendered once, not once in order and once as leftover', () => {
  const art = 'data:image/svg+xml;base64,ONCE-TEST'
  const html = renderPictorialHtml({
    title: 'T',
    markdown: ['### 今晚的故事', '与画面无关的正文。', `![远处的鲸鱼](${art})`].join('\n'),
    date: '2026-12-16',
  })
  assert.equal((html.match(/src="data:image\/svg\+xml;base64,ONCE-TEST"/g) || []).length, 1,
    'one markdown reference must produce exactly one img element')
})
