/**
 * A storage-domain-shaped JSON file, for hosts that do not mount the service.
 *
 * The host's `storageDomain` is the intended home for the plugin's own records.
 * When it is absent (a minimal profile, a headless runner), the records still
 * must not fall back into a task workspace — the workspace is temp space and
 * may be cleaned at any time. This writes the same document the host's json
 * backend would: `{ unit, global, tables }` under `<dsh-home>/storages/`.
 *
 * That is deliberately the same layout, so a later host build that opens
 * `dti_automation` finds the data where it expects it instead of starting empty.
 */
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

/** The structural table surface this plugin uses. */
export interface JsonDomainTable {
  get(key: string): unknown
  put(key: string, value: unknown): Promise<void>
  delete(key: string): Promise<void>
  entries(): IterableIterator<[string, unknown]>
}

/** The opened document: one table map per declared table. */
export interface JsonDomain {
  readonly name: string
  readonly tables: Record<string, JsonDomainTable>
  close(): Promise<void>
}

interface Document {
  unit: { name: string; version: number }
  global: unknown
  tables: Record<string, Record<string, unknown>>
}

/** The host's storages directory, honouring `DSH_HOME` the way the host does. */
export function storagesDir(env: NodeJS.ProcessEnv = process.env): string {
  // Tests point this at a scratch directory: the plugin's real records must not
  // leak into an isolated run. The legacy `DDI_` name stays readable because the
  // plugin was once the DDI namespace (`LEGACY_DOMAIN_NAME = 'ddi_automation'`),
  // so a launcher that still exports it keeps its scratch directory instead of
  // silently writing into the real one.
  //
  // This read `env.DTI_STORAGE_DIR || env.DTI_STORAGE_DIR` — the same variable
  // twice — while the comment claimed the old name still worked. It never did.
  const explicit = String(env.DTI_STORAGE_DIR || env.DDI_STORAGE_DIR || '').trim()
  if (explicit.length > 0) return explicit
  const home = String(env.DSH_HOME || '').trim()
  return join(home.length > 0 ? home : join(homedir(), '.dsh'), 'storages')
}

/**
 * Open (or create) a domain-shaped JSON document.
 * @param name - domain name; also the file name (`<name>.json`).
 * @param version - declared domain version, written into the document.
 * @param tables - table names to declare; missing ones start empty.
 */
export function openJsonDomain(name: string, version: number, tables: readonly string[]): JsonDomain {
  const file = join(storagesDir(), name + '.json')
  let doc: Document = { unit: { name, version }, global: null, tables: {} }
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf8')) as Partial<Document>
    if (parsed && typeof parsed === 'object' && parsed.tables && typeof parsed.tables === 'object') {
      doc = {
        unit: { name, version },
        global: parsed.global ?? null,
        tables: parsed.tables as Record<string, Record<string, unknown>>,
      }
    }
  } catch { /* first open: the file appears on the first write */ }
  for (const table of tables) if (doc.tables[table] === undefined) doc.tables[table] = {}

  const write = (): void => {
    mkdirSync(dirname(file), { recursive: true })
    const tmp = file + '.tmp'
    writeFileSync(tmp, JSON.stringify(doc, null, 2), 'utf8')
    renameSync(tmp, file)
  }

  const handles: Record<string, JsonDomainTable> = {}
  for (const table of tables) {
    handles[table] = {
      get: key => doc.tables[table][String(key)],
      put: async (key, value) => {
        doc.tables[table][String(key)] = value
        write()
      },
      delete: async key => {
        delete doc.tables[table][String(key)]
        write()
      },
      entries: () => Object.entries(doc.tables[table])[Symbol.iterator](),
    }
  }

  return {
    name,
    tables: handles,
    async close() { /* nothing to release: every write is already durable */ },
  }
}
