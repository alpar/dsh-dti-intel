/**
 * DTi Intel automation plane.
 *
 * Entry point only: the plugin config schema, `apply`, and the wiring of the
 * three tool families. Tool definitions live in `./tools/*`; the task table,
 * runner seam and scheduler are assembled in `./assembly`.
 */
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import z from '@deepseek-ai/schemastery'
import { createAutomationRuntime } from './assembly.js'
import { runStartupRepair } from './runs/startup-repair.js'
import { registerTemplateTools } from './tools/template.js'
import { registerTaskTools } from './tools/task.js'
import { registerSecretTools } from './tools/secret.js'
import { registerSchedulerTools } from './tools/scheduler.js'
import { registerWaitForAgentsTool } from './tools/wait-agents.js'
import { registerSourceGatewayTools } from './sources/source-gateway-tools.js'
import { createSourceGateway } from './sources/source-gateway.js'
import type { AutomationConfig, PluginContext } from './tools/types.js'

export type {
  AutomationConfig,
  CredentialsLike,
  PluginContext,
  PluginLoggerLike,
  ToolRegistryLike,
} from './tools/types.js'

export const name = 'dti-automation'

export const inject = ['tools', 'schedule', 'credentials', 'storageDomain']

const HERE = dirname(fileURLToPath(import.meta.url))

export const Config = z.object({
  templateDir: z.string().default(join(HERE, 'templates')),
  // A run's files go to its own workspace. This is only the fallback for a run
  // that has none (a headless host, or a task with no workspace registered).
  defaultCwd: z.string().default(process.cwd()),
  /**
   * An older build's `tasks.json`, imported once on upgrade. Empty means
   * "nothing to migrate" — a fresh install must never read a path it did not name.
   */
  legacyTaskFile: z.string().default(''),
  timezone: z.string().default('Asia/Shanghai'),
  locale: z.string().default('zh'),
  schedulerIntervalMs: z.number().default(60000),
  schedulerLeaseMs: z.number().default(1800000),
  // Optional explicit subagent provider for scheduled runs; empty = first
  // provider registered in this host.
  subagentProvider: z.string().default(''),
  /**
   * One-time workspace move. When both are absolute paths and differ, the
   * plugin repoints task, run and report records from the old workspace to the
   * new one once on startup. Idempotent: after the move nothing matches, so a
   * restart is a no-op. Empty means no migration.
   */
  workspaceMigrationFrom: z.string().default(''),
  workspaceMigrationTo: z.string().default(''),
})

/**
 * Assemble the automation plane: build the runtime first, then register the
 * seven tools grouped by family. Every tool description resolves through
 * t('tools.*') and every user-facing error through t('errors.*') inside its
 * family module.
 */
export function apply(ctx: PluginContext, config: AutomationConfig): void {
  const runtime = createAutomationRuntime(ctx, config)
  // One-time upgrade step: move an older build's task table into the host's
  // storage domain. Only meaningful when the domain actually exists — a host
  // without one (or a test fixture) keeps its own empty table, so importing the
  // live install's file there would hand it production data.
  void (async () => {
    await runtime.readyDomain()
    try { await runtime.sourceStore().ensureSeeded() } catch { /* source seed is best-effort */ }
    // A workspace move runs first: it only repoints records, and it is
    // idempotent, so running it before the legacy import cannot double-write.
    await runtime.migrateWorkspace().catch(() => 0)
    if (!runtime.servesDomain()) return
    await runtime.importLegacyTasks()
  })().catch(() => { /* the old table stays readable */ })
  registerTemplateTools(ctx, runtime.deps)
  registerTaskTools(ctx, runtime.deps)
  registerSecretTools(ctx, runtime.deps)
  registerSchedulerTools(ctx, runtime.deps)
  registerSourceGatewayTools(ctx, createSourceGateway({
    store: runtime.sourceStore(),
    hasCredential: async (refs: readonly string[]) => {
      for (const ref of refs) {
        try {
          const info = await ctx.credentials.describe(ref) as Record<string, unknown> | undefined
          if (info !== undefined && info !== null && info.configured === true) return true
        } catch { /* unreadable credential = not configured */ }
      }
      return false
    },
  }))
  // Root-only ordering barrier: the lead waits on its whole child tree in one
  // turn. Subagent presets never mount dti-automation, and the tool also
  // rejects a delegated caller at call time.
  registerWaitForAgentsTool(ctx)

  // A run interrupted by a restart never reaches its finalize step, so its row
  // stays running. Settle it and repair dead session links once the storage
  // domain is open; both passes are best-effort and retry on the next boot.
  void (async () => {
    try {
      await runtime.readyDomain()
    } catch { return }
    await runStartupRepair({ ctx, runTable: runtime.runTable() })
  })().catch(() => { /* best-effort: the next boot retries */ })

}
