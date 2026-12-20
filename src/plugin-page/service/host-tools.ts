/**
 * Host web tool status for the source console's 宿主工具 block.
 *
 * web_search / web_fetch are not gateway sources: retrieval presets mount
 * dsh-tool-web (backed by ctx.web) and the subagent calls the host tool directly.
 * This readout shows whether the selected provider can authenticate today, the
 * registered provider ids, and which role presets carry each tool.
 */
import { ROLE_TOOL_ALLOW } from '../../automation/roles/role-tool-surface.js'

export interface HostToolStatus {
  id: 'web_search' | 'web_fetch'
  tool: 'web_search' | 'web_fetch'
  name: string
  description: string
  /** true = the selected provider can authenticate; null = host has no web service. */
  available: boolean | null
  error?: string
  providers: string[]
  roles: string[]
}

interface ProviderEntry { id?: unknown }
interface WebServiceLike {
  searchReady?: () => Promise<boolean> | boolean
  fetchReady?: () => Promise<boolean> | boolean
  listProviders?: () => { search?: ReadonlyArray<ProviderEntry>; fetch?: ReadonlyArray<ProviderEntry> }
}

function rolesFor(tool: string): string[] {
  const out: string[] = []
  for (const [role, allow] of Object.entries(ROLE_TOOL_ALLOW)) {
    if ((allow as readonly string[]).includes(tool)) out.push(role)
  }
  return out
}

export async function readHostWebTools(web: unknown): Promise<HostToolStatus[]> {
  const svc = web !== null && typeof web === 'object' ? web as WebServiceLike : undefined
  let list: { search?: ReadonlyArray<ProviderEntry>; fetch?: ReadonlyArray<ProviderEntry> } = {}
  try { list = svc?.listProviders?.() ?? {} } catch { list = {} }
  const ids = (rows: ReadonlyArray<ProviderEntry> | undefined): string[] =>
    Array.isArray(rows) ? rows.map(x => String(x?.id ?? '')).filter(Boolean) : []
  const one = async (kind: 'search' | 'fetch'): Promise<HostToolStatus> => {
    const fn = kind === 'search' ? svc?.searchReady : svc?.fetchReady
    let available: boolean | null = null
    let error: string | undefined
    if (typeof fn === 'function') {
      try { available = (await fn.call(svc)) === true }
      catch (e) { available = false; error = e instanceof Error ? e.message.slice(0, 200) : String(e) }
    }
    const isSearch = kind === 'search'
    return {
      id: isSearch ? 'web_search' : 'web_fetch',
      tool: isSearch ? 'web_search' : 'web_fetch',
      name: isSearch ? '宿主 web_search（综合检索）' : '宿主 web_fetch（正文抓取）',
      description: isSearch
        ? '子智能体直接调用宿主 web_search 工具（ctx.web.search），不经 gateway，不计 gateway 预算。'
        : '子智能体直接调用宿主 web_fetch 工具（ctx.web.fetch）抓正文，不经 gateway。',
      available,
      ...(error === undefined ? {} : { error }),
      providers: ids(list[kind]),
      roles: rolesFor(isSearch ? 'web_search' : 'web_fetch'),
    }
  }
  return [await one('search'), await one('fetch')]
}
