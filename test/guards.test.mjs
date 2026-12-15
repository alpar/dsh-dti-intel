import test from 'node:test'
import assert from 'node:assert/strict'
import { isObjectLike, isRecord, messageOf } from '../lib/shared/guards.js'

test('isRecord and isObjectLike differ on arrays on purpose', () => {
  // A JSON array is not a record even though typeof says object; collapsing
  // the two predicates would change behaviour at every call site.
  assert.equal(isRecord([]), false, 'an array is not a record')
  assert.equal(isObjectLike([]), true, 'an array is object-like')
  assert.equal(isRecord({}), true)
  assert.equal(isRecord(null), false)
  assert.equal(isObjectLike(null), false)
})

test('messageOf reads an error message and falls back to its string form', () => {
  assert.equal(messageOf(new Error('boom')), 'boom')
  assert.equal(messageOf({ message: 'hi' }), 'hi')
  assert.equal(messageOf('plain'), 'plain')
  assert.equal(messageOf(null), 'null')
})
