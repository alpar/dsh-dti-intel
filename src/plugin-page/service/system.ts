/**
 * System service: health, dedup stats, workspaces, modes and the operation log.
 * These are the small read-only surfaces around the core board domain.
 */
import { getRuntimeConfig } from '../../config/index.js'
import { listLogFilesAcross, readOperationLogAcross } from '../server/index.js'
import { join } from 'node:path'

import type { PageContext, PageHandlers, PageRequest } from './context.js'

export function createSystemService(ctx: PageContext): PageHandlers {
  return {
    async 'health'(request: PageRequest): Promise<void> {
      // Count from the index, not from one directory: reports are spread across
      // the workspaces that produced them.
      request.json(200, {
        ok: true,
        workspaceRoot: ctx.workspaceRoot,
        reportCount: (await ctx.reportIndex()).length,
        host: ctx.hostCapabilities(),
      })
    },


    'system.workspaces'(request: PageRequest): void {
      request.json(200, {
        workspaces: ctx.listWorkspaces(),
        defaultWorkspace: getRuntimeConfig().defaultWorkspace || '',
      })
    },

    async 'system.modes'(request: PageRequest): Promise<void> {
      request.json(200, { modes: await ctx.listModes() })
    },

    async 'system.logs'(request: PageRequest): Promise<void> {
      // Logs are run artifacts: each workspace owns its own. Merge them instead
      // of reading one directory and reporting an empty history.
      const logRoots = (await ctx.reportRoots()).map(root => join(root, 'logs'))
      const log = readOperationLogAcross(logRoots)
      request.json(200, { entries: log.entries, files: listLogFilesAcross(logRoots), bytes: log.bytes })
    },
  }
}
