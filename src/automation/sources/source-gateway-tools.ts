/**
 * The three source gateway tools (Phase 2). Registered globally in the
 * automation plane; retrieval roles receive them through ROLE_TOOL_ALLOW.
 */
import { defineTool } from '@deepseek-ai/dsh-tools'
import { roleClaimOf, surfacePresetOf, type GuardContextLike } from '../roles/role-guard.js'
import type { PluginContext } from '../tools/types.js'
import { renderJson } from '../tools/types.js'
import type { SourceGateway, SourceCallInput } from './source-gateway.js'

interface ExecAgentLike {
  readonly session?: {
    readonly id?: string
    readonly header?: { readonly cwd?: string; readonly origin?: string }
  }
}

interface ToolExecLike {
  readonly agent?: ExecAgentLike
  readonly signal?: AbortSignal
}

function agentOf(exec: unknown): ExecAgentLike | undefined {
  return (exec as ToolExecLike | undefined)?.agent
}

function signalOf(exec: unknown): AbortSignal | undefined {
  const candidate = (exec as { signal?: unknown } | undefined)?.signal
  return candidate instanceof AbortSignal ? candidate : undefined
}

/** Caller role comes from the session preset, never from a tool argument. */
export function sourceGatewayRoleOf(ctx: PluginContext, exec: unknown): string | undefined {
  const agent = agentOf(exec)
  if (agent === undefined) return undefined
  try {
    return surfacePresetOf(ctx as unknown as GuardContextLike, agent) ?? roleClaimOf(ctx as unknown as GuardContextLike, agent)
  } catch {
    return undefined
  }
}

/** Runs live under <workspace>/runs/<runId>; fall back to a shared adhoc id. */
export function sourceRunIdOf(exec: unknown): string {
  const cwd = agentOf(exec)?.session?.header?.cwd
  if (typeof cwd === 'string') {
    const m = /(?:^|\/)runs\/([^/]+)\/?$/.exec(cwd)
    if (m !== null && m[1].length > 0) return m[1]
  }
  return 'adhoc'
}

const looseOutput = { type: 'object', additionalProperties: true }

export function registerSourceGatewayTools(ctx: PluginContext, gateway: SourceGateway): void {
  ctx.tools.register(defineTool({
    name: 'dti_source_state',
    description:
      '列出当前角色可用的数据源（actions、state、budget）、blocked 原因与 settings revision。'
      + '每个运行会话首次取数前调用一次；设置未变时沿用结果，不要每次调用前重复查询。',
    parameters: {},
    output: { render: renderJson, schema: looseOutput },
    async execute(_args, rawExec) {
      const role = sourceGatewayRoleOf(ctx, rawExec) ?? ''
      return gateway.state(role)
    },
  }))

  ctx.tools.register(defineTool({
    name: 'dti_source_call',
    description:
      '经 Source Gateway 调用一个数据源（唯一取数入口）。role 来自会话 preset，不接受参数。'
      + '返回统一 items / error.kind（rate_limited、timeout 等）；首次取数前先调 dti_source_state。'
      + 'error.kind=manual_access 表示该源没有可调用的检索接口（如「招投标URL采集」），不是故障：'
      + '它只提供入口页清单，需按 dti_news_protocol 用 web_search / web_fetch 取证。',
    parameters: {
      source: { type: 'string', required: true, description: 'dti_source_state 给出的 source id。' },
      action: { type: 'string', required: true, enum: ['search', 'fetch', 'latest'], description: '该源支持的 action。' },
      query: { type: 'string', description: '搜索词。' },
      url: { type: 'string', description: 'action=fetch 时的目标 URL（只允许该 source 的 allowedHosts）。' },
      since: { type: 'string', description: '最早时间（ISO 8601）。' },
      until: { type: 'string', description: '最晚时间（ISO 8601）。' },
      limit: { type: 'integer', description: '条数 1..60，默认 5；招投标源按 20 条一页向上翻页凑满。' },
    },
    output: { render: renderJson, schema: looseOutput },
    async execute(args, rawExec) {
      const role = sourceGatewayRoleOf(ctx, rawExec) ?? ''
      const input: SourceCallInput = {
        source: String(args.source ?? ''),
        action: String(args.action ?? ''),
        ...(typeof args.query === 'string' ? { query: args.query } : {}),
        ...(typeof args.url === 'string' ? { url: args.url } : {}),
        ...(typeof args.since === 'string' ? { since: args.since } : {}),
        ...(typeof args.until === 'string' ? { until: args.until } : {}),
        ...(typeof args.limit === 'number' ? { limit: args.limit } : {}),
      }
      const signal = signalOf(rawExec)
      return gateway.call(role, input, { runId: sourceRunIdOf(rawExec), ...(signal === undefined ? {} : { signal }) })
    },
  }))

  ctx.tools.register(defineTool({
    name: 'dti_source_call_batch',
    description:
      '一次提交多条 dti_source_call：最多 16 条 calls、并发最多 4（同一源最多 2）、去重、按输入顺序回执，'
      + '单条失败不拖累其它（读 results[i].ok）。整批 deadline 30s。',
    parameters: {
      calls: { type: 'json', required: true, description: 'SourceCallInput 数组，每项与 dti_source_call 的参数同形。' },
      concurrency: { type: 'integer', description: '1..4，默认 4。' },
    },
    output: { render: renderJson, schema: looseOutput },
    async execute(args, rawExec) {
      const role = sourceGatewayRoleOf(ctx, rawExec) ?? ''
      const calls = Array.isArray(args.calls) ? args.calls as SourceCallInput[] : []
      const signal = signalOf(rawExec)
      return gateway.callBatch(role, {
        calls,
        ...(typeof args.concurrency === 'number' ? { concurrency: args.concurrency } : {}),
      }, { runId: sourceRunIdOf(rawExec), ...(signal === undefined ? {} : { signal }) })
    },
  }))
}
