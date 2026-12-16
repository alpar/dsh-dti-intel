import test from 'node:test'
import assert from 'node:assert/strict'
import { sanitizeRunMessage } from '../lib/automation/runs/session-runner-support.js'
import { digestLongMessage, ERROR_DIGEST_TRIGGER } from '../lib/automation/reports/error-digest.js'

test('a short failure message passes through untouched', () => {
  const text = 'Error: SSRF blocked: a.example resolves to private address 198.18.1.2'
  assert.equal(sanitizeRunMessage(text), text)
  assert.ok(text.length < ERROR_DIGEST_TRIGGER)
})

test('a long bash dump compacts to exit code and error lines, not its head', () => {
  const lines = []
  for (let i = 1; i <= 300; i += 1) lines.push('step ' + i + ' ok')
  lines.push('npm ERR! code ELIFECYCLE', 'npm ERR! errno 1', 'npm ERR! Failed at the build script.', '[exit code: 1]')
  const out = sanitizeRunMessage(lines.join('\n'))
  assert.ok(out.length < 500, 'digest stays short, got ' + out.length)
  assert.ok(out.includes('exit code: 1'), 'exit code is surfaced')
  assert.ok(out.includes('npm ERR! errno 1'), 'the npm error is surfaced')
  assert.ok(out.includes('[exit code: 1]'), 'the exit marker survives')
})

test('a JSON dump surfaces the failing row and hides the ok rows', () => {
  const body = ['=== source_health ===', '{', '  "sources": [']
  for (let i = 0; i < 80; i += 1) body.push('    { "group": "src' + i + '", "status": "ok", "count": ' + i + ', "error": "" },')
  body.push('    { "group": "weixin.sogou", "status": "fail", "count": 0, "error": "body 0 bytes" }', '  ]', '}')
  const out = sanitizeRunMessage(body.join('\n'))
  assert.ok(out.includes('weixin.sogou'), 'the failing group shows')
  assert.ok(!out.includes('"status": "ok"'), 'ok rows are dropped')
})

test('the transport reason appended after an em dash is kept', () => {
  const text = 'Error: boom\n' + 'x'.repeat(900) + ' — upstream refused before the request left the host'
  const out = sanitizeRunMessage(text)
  assert.ok(out.includes('upstream refused'), 'reason kept')
  assert.ok(out.length < 600, 'digest stays short')
})

test('the digest opens with the failure line, not a header or section label', () => {
  const out = digestLongMessage(['a', 'b', 'c', '[exit code: 2]'].join('\n'))
  assert.ok(out.startsWith('[exit code: 2]'), out)
  assert.ok(!out.includes('〔'), 'no bracketed header: ' + out)
  assert.ok(!out.includes('关键行'), 'no section label: ' + out)
  assert.ok(!out.includes('开头：'), 'no section label: ' + out)
})

test('the page error response is NOT redacted, on purpose', async () => {
  // The two text paths look similar and must not be merged. `sanitizeRunMessage`
  // protects a run row that outlives the process; `errorResponse` renders an
  // error in the user's own browser, on the same machine, where hiding the path
  // they just mistyped would be actively unhelpful. A refactor that "tidies up"
  // by routing one through the other would break that, so it is pinned here.
  const { errorResponse } = await import('../lib/plugin-page/errors.js')
  const { sanitizeRunMessage } = await import('../lib/shared/errors.js')

  const thrown = new Error('cannot open /Users/alpar.wen/private/config.json')
  const response = errorResponse(thrown)
  assert.equal(
    response.body.reason,
    'cannot open /Users/alpar.wen/private/config.json',
    'the browser must see the real path; only storage-bound text is redacted',
  )

  // And confirm the storage path really does differ, so the assertion above is
  // not vacuous.
  const stored = sanitizeRunMessage('cannot open /Users/alpar.wen/private/config.json')
  assert.equal(stored, 'cannot open [path]', 'storage-bound text must redact the path')
  assert.notEqual(response.body.reason, stored, 'the two paths must not collapse into one')
})

test('a thrown null or undefined does not surface as the word "undefined"', async () => {
  // `String(null)` is the literal text "null". Before this, a rejection carrying
  // no value showed the user the word "undefined" — noise with no diagnostic
  // value. The reason is now omitted instead, which the response shape allows.
  const { errorResponse } = await import('../lib/plugin-page/errors.js')
  for (const [label, thrown] of [['null', null], ['undefined', undefined]]) {
    const body = errorResponse(thrown).body
    assert.equal(body.reason, undefined, `${label} must not produce a reason`)
    assert.equal(typeof body.error, 'string', 'the error code is still present')
    assert.equal(JSON.stringify(body).includes('undefined'), false, `${label} leaked the word "undefined"`)
    assert.equal(JSON.stringify(body).includes('null'), false, `${label} leaked the word "null"`)
  }
  // A real message still comes through untouched, including a host path.
  const body = errorResponse(new Error('cannot open /Users/x/private.json')).body
  assert.equal(body.reason, 'cannot open /Users/x/private.json')
})
