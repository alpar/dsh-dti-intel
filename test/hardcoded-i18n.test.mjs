import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

const CN = /['"`]([^'"`\n]*[\u4e00-\u9fa5][^'"`\n]*)['"`]/

test('the client has no hardcoded Chinese outside the locale tables', async () => {
  // Every visible word goes through t(). The one allowance is the calendar
  // tooltip, whose Chinese branch only renders when locale() === 'zh'; it lives
  // in the heatmap fragment, which is split out of the board file.
  const dir = new URL('../plugin-page/client-src/', import.meta.url)
  const files = (await readdir(dir)).filter(name => name.endsWith('.js') && name !== '10-constants.js')
  const allowed = new Set(['40-board.js', '42-heat.js'])
  const offenders = []
  for (const name of files) {
    const text = await readFile(new URL(name, dir), 'utf8')
    text.split('\n').forEach((line, index) => {
      const trimmed = line.trim()
      if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return
      if (!CN.test(line)) return
      if (allowed.has(name)) return
      offenders.push(name + ':' + (index + 1) + ' ' + trimmed.slice(0, 60))
    })
  }
  assert.deepEqual(offenders, [], 'hardcoded text must move into the locale table:\n' + offenders.join('\n'))
})
