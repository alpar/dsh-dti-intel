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
