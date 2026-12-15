/**
 * Back-compat facade for the run-prompt builder.
 *
 * The canonical implementation lives in `automation/roles/prompt-builder.ts` so
 * the automation tools and the page write handlers share one contract. This
 * file re-exports it because the page bundle and the existing tests import
 * from here; keeping the path stable avoids a needless migration and proves
 * there is still exactly one source of truth.
 */
export {
  TASK_GUIDANCE,
  POLICY_ID,
  ROLE_LINE,
  promptData,
  formatLocal,
  buildRunPrompt,
  extractInstruction,
} from '../automation/roles/prompt-builder.js'
