/**
 * Read the durable turn boundary out of a finished session log.
 *
 * The host writes `turn/end` into the session log, and that is the only durable
 * proof of how a turn ended. A live run reads the same event through the Agent;
 * this module is the after-the-fact path used by startup recovery, for runs
 * whose own finalize step never ran.
 *
 * The log is a concatenation of zstd frames. Node's own decompressor stops after
 * the first frame, so the whole file is decoded with the `zstd` CLI when it is
 * available; without it the caller falls back to "cannot prove".
 */
import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** Turn-end reason, the same shape the live path maps with `outcomeOf`. */
export interface TurnEndProof {
  kind?: string
  timeout?: boolean
}

/**
 * The host's session log directory.
 *
 * Resolved from the DSH home directly rather than by walking up from a data
 * root: that inversion assumed one fixed directory depth, so any layout change
 * silently pointed the reader at a directory that does not exist and every
 * recovery fell back to "cannot prove".
 * @param env - environment to read `DSH_HOME` from.
 * @returns the sessions directory, or '' when no home can be determined.
 */
export function sessionsRootFor(env: Record<string, string | undefined> = process.env): string {
  const explicit = String(env.DSH_HOME || '').trim()
  const home = explicit.length > 0 ? explicit : join(homedir(), '.dsh')
  return home ? join(home, 'sessions') : ''
}

/**
 * Last `turn/end` reason for one session, or undefined when it cannot be read.
 *
 * Never throws: a recovery helper that fails must leave the run "unknown", not
 * break startup.
 */
export function readLastTurnEndFromLog(sessionsRoot: string, sessionId: string): TurnEndProof | undefined {
  const root = String(sessionsRoot || '').trim()
  const id = String(sessionId || '').trim()
  if (!root || !id) return undefined

  let dirs: string[] = []
  try {
    dirs = readdirSync(root, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
  } catch {
    return undefined
  }

  for (const dir of dirs) {
    const file = join(root, dir, id, 'session.v4.jsonl.zstd')
    if (!existsSync(file)) continue
    try {
      const out = spawnSync('zstd', ['-dc', file], {
        encoding: 'utf8',
        maxBuffer: 256 * 1024 * 1024,
        timeout: 10_000,
      })
      if (out.status !== 0 || typeof out.stdout !== 'string' || out.stdout.length === 0) return undefined
      let last: TurnEndProof | undefined
      for (const line of out.stdout.split('\n')) {
        if (!line.includes('turn/end')) continue
        try {
          const row = JSON.parse(line) as { type?: unknown; data?: { reason?: TurnEndProof } }
          if (row && row.type === 'turn/end') last = row.data?.reason
        } catch { /* one malformed line must not hide the rest */ }
      }
      return last
    } catch {
      return undefined
    }
  }
  return undefined
}
