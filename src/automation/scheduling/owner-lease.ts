/**
 * Cross-process owner lease for the scheduler.
 *
 * Only one process per profile may fire scheduled runs. Each candidate claims a
 * record under its own directory (so a claim never has to overwrite a live one)
 * and the winner is whoever holds the furthest expiry. The record carries a
 * fencing token that rises on every takeover, so a process that lost the lease
 * cannot act on a stale claim.
 *
 * This is CapGen's `owner.js` reduced to what DTI needs: no legacy-format
 * migration, no heartbeat loop of its own — the scheduler tick renews.
 */
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

/** Lease record written by one candidate. */
export interface OwnerRecord {
  ownerId: string
  profileKey?: string
  fencingToken: number
  expiresAt: number
  updatedAt: number
}

export interface OwnerLeaseOptions {
  /** Directory holding one subdirectory per candidate. */
  directory: string
  /** Stable id of this process. */
  ownerId: string
  /** Lease TTL in ms. */
  leaseMs: number
  profileKey?: string
  now?: () => number
}

export interface OwnerLease {
  /** Claim the lease, or take it over once the incumbent expiry has passed. */
  acquire(): Promise<boolean>
  /** Extend this process's claim; false means the lease was lost. */
  renew(): Promise<boolean>
  /** Give the lease up (best-effort). */
  release(): Promise<void>
  /** Current holder, if any. */
  holder(): Promise<OwnerRecord | undefined>
  /** True while this process holds an unexpired claim. */
  isOwner(): Promise<boolean>
  /** This process's id. */
  readonly ownerId: string
}

function safeSegment(value: string): string {
  return String(value).replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 120) || 'owner'
}

const RECORD_NAME = 'owner.json'

async function readRecord(file: string): Promise<OwnerRecord | undefined> {
  try {
    const parsed = JSON.parse(await readFile(file, 'utf8')) as unknown
    if (parsed === null || typeof parsed !== 'object') return undefined
    const value = parsed as Record<string, unknown>
    if (typeof value.ownerId !== 'string' || value.ownerId === '') return undefined
    if (!Number.isFinite(Number(value.expiresAt))) return undefined
    return {
      ownerId: value.ownerId,
      ...(typeof value.profileKey === 'string' ? { profileKey: value.profileKey } : {}),
      fencingToken: Number.isFinite(Number(value.fencingToken)) ? Number(value.fencingToken) : 0,
      expiresAt: Number(value.expiresAt),
      updatedAt: Number.isFinite(Number(value.updatedAt)) ? Number(value.updatedAt) : 0,
    }
  } catch {
    return undefined
  }
}

/** Write through a temp file so a reader never sees half a record. */
async function writeRecord(file: string, record: OwnerRecord): Promise<void> {
  const temp = `${file}.${process.pid}.${randomUUID()}.tmp`
  await writeFile(temp, JSON.stringify(record) + '\n', { mode: 0o600 })
  await rename(temp, file)
}

export function createOwnerLease(options: OwnerLeaseOptions): OwnerLease {
  const directory = String(options.directory || '')
  const ownerId = String(options.ownerId || '') || `owner-${process.pid}`
  const leaseMs = Number(options.leaseMs) > 0 ? Number(options.leaseMs) : 60_000
  const profileKey = options.profileKey
  const now = typeof options.now === 'function' ? options.now : () => Date.now()
  const ownDir = join(directory, safeSegment(ownerId))
  const ownFile = join(ownDir, RECORD_NAME)
  let fencingToken = 0

  async function candidates(): Promise<OwnerRecord[]> {
    let names: string[] = []
    try {
      names = (await readdir(directory, { withFileTypes: true }))
        .filter(entry => entry.isDirectory())
        .map(entry => entry.name)
    } catch {
      return []
    }
    const records: OwnerRecord[] = []
    for (const name of names) {
      const record = await readRecord(join(directory, name, RECORD_NAME))
      if (record === undefined) continue
      if (profileKey !== undefined && record.profileKey !== undefined && record.profileKey !== profileKey) continue
      records.push(record)
    }
    return records
  }

  /** Furthest expiry wins; ties break on the higher fencing token. */
  async function holder(): Promise<OwnerRecord | undefined> {
    const records = await candidates()
    records.sort((left, right) => (right.expiresAt - left.expiresAt) || (right.fencingToken - left.fencingToken))
    return records[0]
  }

  async function write(token: number): Promise<void> {
    await mkdir(ownDir, { recursive: true })
    await writeRecord(ownFile, {
      ownerId,
      ...(profileKey === undefined ? {} : { profileKey }),
      fencingToken: token,
      expiresAt: now() + leaseMs,
      updatedAt: now(),
    })
    fencingToken = token
  }

  async function acquire(): Promise<boolean> {
    const current = await holder()
    const mine = current !== undefined && current.ownerId === ownerId
    if (mine && current.expiresAt > now()) {
      await write(current.fencingToken)
      return true
    }
    if (current !== undefined && current.expiresAt > now()) {
      // Someone else still holds a live lease; stay standby.
      return false
    }
    // Empty or expired: take over with a token above anything we have seen.
    await write((current?.fencingToken ?? 0) + 1)
    return true
  }

  async function renew(): Promise<boolean> {
    const current = await holder()
    if (current === undefined || current.ownerId !== ownerId) return false
    if (current.expiresAt <= now()) return false
    if (current.fencingToken !== fencingToken && fencingToken !== 0) return false
    await write(current.fencingToken)
    return true
  }

  async function release(): Promise<void> {
    try {
      await rm(ownDir, { recursive: true, force: true })
    } catch { /* nothing to release */ }
  }

  async function isOwner(): Promise<boolean> {
    const current = await holder()
    return current !== undefined && current.ownerId === ownerId && current.expiresAt > now()
  }

  return { acquire, renew, release, holder, isOwner, ownerId }
}
