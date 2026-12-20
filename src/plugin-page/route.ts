/**
 * Route table for the page host. Matching is pure: it returns the logical
 * handler name plus path captures, and the dispatcher (P3) owns execution.
 *
 * Keeping the table data-only means a route can be unit-tested without a fake
 * HTTP server, and the README can be generated from the same source.
 */
import { PAGE_ROUTE, ERROR_CODES } from './contract.js'

export type RouteMethod = 'GET' | 'POST'

export interface RouteMatch {
  route: RouteSpec
  params: Record<string, string>
}

export interface RouteSpec {
  method: RouteMethod
  /** Literal path under PAGE_ROUTE, or a pattern for parameterized routes. */
  path: string
  /** Logical handler name, resolved by the dispatcher. */
  handler: string
  /** true when the route mutates state; used for method gating. */
  write?: boolean
  /** Named captures for pattern routes. */
  params?: readonly string[]
}

/** Strip the page prefix, decode nothing, and normalize the trailing slash. */
export function splitPagePath(pathname: string): string {
  const sub = pathname.startsWith(PAGE_ROUTE) ? pathname.slice(PAGE_ROUTE.length) : pathname
  if (sub.length === 0 || sub === '/') return '/'
  return sub.endsWith('/') ? sub.slice(0, -1) : sub
}

const ROUTES: readonly RouteSpec[] = Object.freeze([
  // Reads
  { method: 'GET', path: '/', handler: 'health' },
  { method: 'GET', path: '/health', handler: 'health' },
  { method: 'GET', path: '/reports', handler: 'reports.list' },
  { method: 'GET', path: '/report', handler: 'reports.read' },
  { method: 'GET', path: '/report/html', handler: 'reports.html' },
  { method: 'GET', path: '/report/verify', handler: 'reports.verify' },
  { method: 'GET', path: '/tasks', handler: 'tasks.list' },
  { method: 'GET', path: '/task/prompt', handler: 'tasks.prompt' },
  { method: 'GET', path: '/runs', handler: 'runs.list' },
  { method: 'GET', path: '/runs/:id/waves', handler: 'runs.waves', params: ['id'] },
  { method: 'GET', path: '/run/detail', handler: 'runs.detail' },
  { method: 'GET', path: '/run/history', handler: 'runs.history' },
  { method: 'GET', path: '/heatmap', handler: 'runs.heatmap' },
  { method: 'GET', path: '/scheduler/status', handler: 'scheduler.status' },
  { method: 'GET', path: '/notices', handler: 'board.notices' },
  { method: 'GET', path: '/templates', handler: 'templates.list' },
  { method: 'GET', path: '/workspaces', handler: 'system.workspaces' },
  { method: 'GET', path: '/modes', handler: 'system.modes' },
  // Source console reads (settings/observations-derived rows + detail).
  { method: 'GET', path: '/sources', handler: 'sources.list' },
  { method: 'GET', path: '/sources/detail', handler: 'sources.detail' },
  // Credentials: status/status-only reads, write-only setters. The settings
  // card writes tokens here so they never become argv or environment values.
  { method: 'GET', path: '/credentials', handler: 'credentials.list' },
  { method: 'GET', path: '/summary', handler: 'board.summary' },
  { method: 'GET', path: '/board', handler: 'board.aggregate' },
  { method: 'GET', path: '/logs', handler: 'system.logs' },

  // Writes
  { method: 'POST', path: '/sources/set', handler: 'sources.set', write: true },
  { method: 'POST', path: '/sources/roles', handler: 'sources.roles', write: true },
  { method: 'POST', path: '/sources/probe', handler: 'sources.probe', write: true },
  { method: 'POST', path: '/sources/probe-all', handler: 'sources.probe-all', write: true },
  { method: 'POST', path: '/sources/recover', handler: 'sources.recover', write: true },
  { method: 'POST', path: '/run/cancel', handler: 'runs.cancel', write: true },
  { method: 'POST', path: '/report/open', handler: 'reports.open', write: true },
  { method: 'POST', path: '/task/notifications', handler: 'tasks.notifications', write: true },
  { method: 'POST', path: '/task/save', handler: 'tasks.save', write: true },
  { method: 'POST', path: '/task/create', handler: 'tasks.create', write: true },
  { method: 'POST', path: '/task/copy', handler: 'tasks.copy', write: true },
  { method: 'POST', path: '/task/copy-by-template', handler: 'tasks.copyByTemplate', write: true },
  { method: 'POST', path: '/task/hibernate', handler: 'tasks.hibernate', write: true },
  { method: 'POST', path: '/task/sync', handler: 'tasks.sync', write: true },
  { method: 'POST', path: '/task/action', handler: 'tasks.action', write: true },
  { method: 'POST', path: '/task/from-template', handler: 'tasks.fromTemplate', write: true },
  { method: 'POST', path: '/feishu/test', handler: 'feishu.test', write: true },
  { method: 'POST', path: '/credentials/set', handler: 'credentials.set', write: true },
  { method: 'POST', path: '/credentials/clear', handler: 'credentials.clear', write: true },
])

export const ROUTE_TABLE: readonly RouteSpec[] = ROUTES

function matchPattern(pattern: string, sub: string): Record<string, string> | undefined {
  const parts = pattern.split('/').filter(Boolean)
  const actual = sub.split('/').filter(Boolean)
  if (parts.length !== actual.length) return undefined
  const params: Record<string, string> = {}
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index]!
    const value = actual[index]!
    if (part.startsWith(':')) {
      try {
        params[part.slice(1)] = decodeURIComponent(value)
      } catch {
        params[part.slice(1)] = value
      }
    } else if (part !== value) {
      return undefined
    }
  }
  return params
}

/** Match a normalized sub-path against the table. Longest literal patterns win. */
export function matchRoute(method: RouteMethod, sub: string): RouteMatch | undefined {
  const normalized = sub === '' ? '/' : sub
  for (const route of ROUTES) {
    if (route.method !== method) continue
    if (route.params === undefined) {
      if (route.path === normalized) return { route, params: {} }
      continue
    }
    const params = matchPattern(route.path, normalized)
    if (params !== undefined) return { route, params }
  }
  return undefined
}


/** Error body for an unknown route; kept here so the 404 shape is contractual. */
export function notFoundBody(pathname: string): { error: string; path: string } {
  return { error: ERROR_CODES.notFound, path: pathname }
}
