/**
 * Preset entry for the host-side run tools (`dti_artifact_write`,
 * `dti_script_run`, `dti_report_publish`).
 *
 * Mounted once per subagent preset (and the lead preset); registered in the
 * preset's own scope at composition time, so it needs no agent/created
 * listener. Failures warn rather than aborting the preset.
 */
import { registerRunTools } from './automation/tools/run-tools.js'
import type { PluginContext } from './automation/tools/types.js'

export const name = 'dti-run-tools'
export const inject = ['tools']

export function apply(ctx: PluginContext): void {
  try {
    registerRunTools(ctx)
  } catch (error) {
    const warn = ctx.logger?.warn
    if (typeof warn === 'function') {
      warn.call(ctx.logger, `dti-run-tools: 注册异常：${error instanceof Error ? error.message : String(error)}`)
    }
  }
}
