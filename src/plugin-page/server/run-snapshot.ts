/**
 * A content-fingerprinted snapshot of the runs table.
 *
 * Why this exists: one board request reads the runs table several times and
 * normalizes the whole thing each time — `board.summary` and `board.aggregate`
 * both call `readRunHistory`, then call `buildRunHealth` and `buildNotices` on
 * the result. With a 2000-row scan limit that is thousands of wasted object
 * builds per page load, and it grows with history.
 *
 * Why the fingerprint is content, not length, and not time:
 *
 *  - NOT length: a run is written twice under the same key — `writeLiveRun`
 *    stores `running`, `writeTerminalRun` overwrites it with the terminal state
 *    (see session-runner-support.ts). The count is identical while `status` and
 *    `finishedAt` changed, so a length key would serve the running row forever.
 *  - NOT a TTL: the table is an in-memory domain, so `entries()` is synchronous
 *    and costs no I/O. A time-based cache could only make a just-finished run
 *    appear late, which is a regression, not a saving. AGENTS.md requires file
 *    data to be cached by `mtime + size` and forbids time-based caching; this
 *    table is not a file and does not even need mtime.
 *
 * A direct comparison of the per-row fields (not a hash) is used deliberately:
 * the table is bounded at a few thousand rows, and a hash collision here would
 * mean showing one request's data for another's. Memory is cheap; a wrong answer
 * is not.
 *
 * Keyed by table object in a WeakMap so two workspaces cannot see each other's
 * rows, and so a discarded table does not stay alive through this cache. The
 * same technique and the same reason as the cost cache further down runs.ts.
 *
 * Lives in server/, not service/: `server/runs.ts` is a reader, and a server module
 * must not import from service/ or the layering inverts.
 */
interface Snapshot {
  fingerprint: string
  /**
   * One entry per `limit`, not one per table.
   *
   * A single slot is fragile: `board.ts` reads with `runScanLimit` (2000) and
   * also with 500, so alternating between them thrashed the cache and recomputed
   * every time — measured at 118ms for 200 calls versus 35ms for the same call
   * repeated. Keyed by limit, each is served from its own entry.
   *
   * Untyped on purpose: this module must not import the run-row type it caches.
   */
  byLimit: Map<number, unknown[]>
}

const CACHE = new WeakMap<object, Snapshot>()

/**
 * Canonicalize any JSON-like value with sorted object keys. A run row carries
 * IDs, messages, errors, waves, role metrics and future fields that
 * `normalizeRun` reads; hashing only a fixed subset let every other change hide
 * behind the cache. Values that JSON would collapse (undefined, NaN, Infinity)
 * get distinct markers so adding or changing them still moves the fingerprint.
 */
function canonical(value: unknown, seen: WeakSet<object> = new WeakSet()): string {
  if (value === undefined) return 'undefined'
  if (value === null) return 'null'
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return 'number:NaN'
    if (value === Infinity) return 'number:Infinity'
    if (value === -Infinity) return 'number:-Infinity'
    if (Object.is(value, -0)) return 'number:-0'
    return 'number:' + String(value)
  }
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'bigint') return 'bigint:' + value.toString()
  if (typeof value !== 'object') return typeof value + ':' + String(value)
  if (value instanceof Date) return 'date:' + value.toISOString()
  if (seen.has(value)) return 'circular'
  seen.add(value)
  try {
    if (Array.isArray(value)) return '[' + value.map(item => canonical(item, seen)).join(',') + ']'
    const record = value as Record<string, unknown>
    return '{' + Object.keys(record).sort()
      .map(key => JSON.stringify(key) + ':' + canonical(record[key], seen)).join(',') + '}'
  } finally {
    seen.delete(value)
  }
}

/**
 * A string that changes whenever a row is added, removed, or any field in its
 * content changes.
 *
 * The whole row is serialized rather than a hand-picked field list so the key
 * cannot drift behind `normalizeRun` (taskId, title, sessionId, message, errors,
 * waves, roleMetrics, runtime/delivery and any future field all participate).
 */
export function fingerprintOf(table: { entries(): IterableIterator<[string, unknown]> } | undefined): string {
  if (table === undefined || typeof table.entries !== 'function') return ''
  const parts: string[] = []
  for (const [, value] of table.entries()) {
    parts.push(canonical(value))
  }
  // Sorted so an equivalent table in a different iteration order is recognised
  // as unchanged; the domain makes no ordering promise.
  parts.sort()
  return parts.join('\n')
}

/**
 * The normalized rows for this table, reused when the content is unchanged.
 *
 * `normalize` is the caller's own reader (`readRunHistory`), passed in rather
 * than imported so this module stays independent of the run-row shape and cannot
 * become a second source of truth for it.
 */
export function runsSnapshot<T>(
  table: { entries(): IterableIterator<[string, unknown]> } | undefined,
  limit: number,
  normalize: () => T[],
): T[] {
  if (table === undefined || typeof table.entries !== 'function') return normalize()
  const fingerprint = fingerprintOf(table)
  // A different `limit` must recompute — the slice depends on it, and returning
  // the longer array would ignore the caller's bound. Keeping one entry per
  // limit means two limits coexist instead of evicting each other.
  const cached = CACHE.get(table as unknown as object)
  const reusable = cached !== undefined && cached.fingerprint === fingerprint
  const hit = reusable ? cached.byLimit.get(limit) : undefined
  if (hit !== undefined) return hit as unknown as T[]

  const rows = normalize()
  // A changed fingerprint invalidates every limit at once: the rows underneath
  // them changed, so each cached slice is stale.
  const byLimit = reusable ? cached.byLimit : new Map<number, unknown[]>()
  byLimit.set(limit, rows as unknown as unknown[])
  CACHE.set(table as unknown as object, { fingerprint, byLimit })
  return rows
}

/**
 * Drop the memo for one table. Tests use it to prove the cache would have hidden
 * a change; production never needs it, because the fingerprint already re-reads
 * whenever the content moves. A WeakMap cannot be cleared wholesale, so there is
 * deliberately no "reset everything" variant — one would be a lie.
 */
export function resetRunSnapshot(table: object): void {
  CACHE.delete(table)
}
