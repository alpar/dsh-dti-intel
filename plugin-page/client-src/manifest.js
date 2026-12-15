/**
 * Load order for the page client fragments.
 *
 * The fragments share one factory closure: the prelude opens it, `app` closes
 * it, and everything between only has to be defined before the code that calls
 * it. This list is the order, so a filename never has to carry a number again —
 * the previous `00-`/`10-`/`90-` prefixes were a sort trick, and they made a
 * rename mean renumbering every file that followed.
 *
 * Adding a fragment: write it, then put it in the list at the point its
 * definitions must exist. Forgetting to list it fails the build loudly rather
 * than silently shipping a page with a missing function.
 */
export const FRAGMENTS = [
  // The loader envelope and the host primitives every other fragment uses.
  'prelude.js',
  // Copy, categories and glyphs: data only, so it must exist before any view.
  'constants.js',
  // Stylesheets. Each is a complete block; `styles.js` joins them in cascade
  // order, so the split follows the rules' job, not a line budget.
  'styles-tokens.js',
  'styles-components.js',
  'styles-panels.js',
  'styles.js',
  // Formatting helpers used by every surface below.
  'format.js',
  // Offline snapshots (localStorage), then the HTTP layer that reads them.
  'snapshots.js',
  'api.js',
  // Shared atoms: buttons, pills, switches, the plain-text editor.
  'atoms.js',
  // Skeletons: placeholders painted before the first payload. They reuse the
  // real row classes for geometry, so they must come after the atoms.
  'skeletons.js',
  // Board: report list, its stat strip and the run heatmap.
  'board.js',
  'board-stats.js',
  'heatmap.js',
  // The trigger control, shared by the task list and the new-task dialog.
  'trigger.js',
  // Tasks: rows, the config form, the detail view.
  'tasks.js',
  'task-config.js',
  'tasks-view.js',
  // Runs page.
  'runs.js',
  // Creating a task, plus the template catalog beneath the task list.
  'task-create.js',
  // The page shell: navigation, routing, and the loader close.
  'app.js',
]
