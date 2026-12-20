/**
 * Source console probe runner (Phase 4).
 *
 * Probes go through the same source adapter as real calls, but their results
 * live in sourceProbes (not sourceObservations) and never affect successRate.
 * A probe can be attempted in any source state.
 */
import type { SourceAdapter } from './source-gateway.js'
import type { ProbeResult, SourceDef } from './types.js'

export type SourceProber = (def: SourceDef) => Promise<ProbeResult>

export function createSourceProber(adapter: SourceAdapter): SourceProber {
  return async (def: SourceDef): Promise<ProbeResult> => {
    const at = new Date().toISOString()
    const started = Date.now()
    if (def.probe === null) {
      return { at, ok: false, ms: 0, detail: 'no probe for ' + def.id, kind: 'config' }
    }
    const action = def.actions.includes('search') ? 'search' : (def.actions.includes('latest') ? 'latest' : def.actions[0])
    if (action === undefined) return { at, ok: false, ms: 0, detail: 'no action for probe', kind: 'config' }
    try {
      const probeInput = { source: def.id, action, query: 'AI', limit: 1, ...(def.probe.url === undefined ? {} : { url: def.probe.url }) }
      const result = await adapter(def, probeInput, {})
      const ms = Math.max(0, Date.now() - started)
      if (result.ok === true) {
        return { at: new Date().toISOString(), ok: true, ms, detail: '返回 ' + String(result.items?.length ?? 0) + ' 条' }
      }
      const error = result.error ?? {}
      return {
        at: new Date().toISOString(), ok: false, ms,
        detail: error.message !== undefined && error.message.length > 0 ? error.message : (error.kind ?? 'unknown'),
        kind: error.kind ?? 'unknown',
      }
    } catch (error) {
      return { at: new Date().toISOString(), ok: false, ms: Math.max(0, Date.now() - started), detail: error instanceof Error ? error.message : String(error), kind: 'unknown' }
    }
  }
}
