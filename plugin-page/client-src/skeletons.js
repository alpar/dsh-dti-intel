  // ---------------------------------------------------------------------------
  // Skeletons: the placeholders painted before the first payload arrives.
  //
  // Geometry is borrowed from the real classes (a placeholder row carries
  // .dti-task-row), so replacing a skeleton never shifts the layout. Colour
  // belongs to the theme, never to these components.
  // ---------------------------------------------------------------------------
  /** Small placeholder used by panels that are not a whole page. */
  function Skeleton({ rows }) {
    const count = Number(rows) || 3;
    const parts = [];
    for (let index = 0; index < count; index += 1) {
      parts.push(h('div', { key: String(index), className: 'dti-skeleton-row' },
        h('div', { className: 'dti-skeleton-bar dti-skeleton-lg' }),
        h('div', { className: 'dti-skeleton-bar dti-skeleton-sm' })));
    }
    return h('div', { className: 'dti-skeleton', 'aria-hidden': 'true' }, parts);
  }

  // ---------------------------------------------------------------------------
  // Page skeletons. Each one mirrors the layout it stands in for by reusing the
  // real row and panel classes, so a change to a row's padding, grid or height
  // moves the placeholder with it instead of leaving a stale copy down here.
  // Only the paint and the dropped interaction affordances are ours.
  //
  // The colour is the host's skeleton token: `--dti-surface-alt` equals the card
  // background on both themes, which is why the old flat blocks read as a blank
  // white panel instead of "content is coming".
  // ---------------------------------------------------------------------------

  /** One placeholder bar. Size goes inline; the colour belongs to the theme. */
  function SkeletonBlock({ width, height, radius, className }) {
    const style = {};
    if (width != null) style.width = width;
    if (height != null) style.height = height;
    if (radius != null) style.borderRadius = radius;
    return h('div', {
      className: 'dti-skel-block' + (className ? ' ' + className : ''),
      style: Object.keys(style).length ? style : undefined,
    });
  }

  /**
   * Wraps a page skeleton: `aria-busy` marks the region and one polite status
   * announces loading, while the placeholder blocks stay out of the accessibility
   * tree instead of reading as a run of empty divs.
   */
  function LoadingSkeleton({ children }) {
    return h('div', { className: 'dti-skel', 'aria-busy': 'true' },
      h('span', { className: 'dti-skel-label', role: 'status', 'aria-live': 'polite' }, t('loading')),
      children);
  }

  /** A placeholder row: real row class for geometry, no pointer affordance. */
  function SkeletonRow({ className, children }) {
    return h('div', { className: className + ' dti-skel-row', 'aria-hidden': 'true' }, children);
  }

  /** Brief card shape, shared by the board page and the report list. */
  function SkeletonBriefCards({ count }) {
    const cards = [];
    for (let index = 0; index < count; index += 1) {
      cards.push(h(SkeletonRow, { key: 'brief' + index, className: 'dti-brief-card' },
        h('span', { className: 'dti-brief-top' },
          h(SkeletonBlock, { width: 22, height: 22, radius: 6 }),
          h(SkeletonBlock, { width: 52, height: 18, radius: 999 }),
          h(SkeletonBlock, { width: 44, height: 12 }),
          h('span', { className: 'dti-brief-spacer' }),
          h(SkeletonBlock, { width: 48, height: 12 })),
        h(SkeletonBlock, { width: '62%', height: 16 }),
        h(SkeletonBlock, { width: '92%', height: 12 }),
        h(SkeletonBlock, { width: '76%', height: 12 })));
    }
    return h('div', { className: 'dti-brief-list' }, cards);
  }

  function BoardSkeleton({ railOpen = true }) {
    // Same three bands as the real board: the filter row over the stat strip,
    // then the reading column beside the rail.
    const filters = h('div', { className: 'dti-filter-row dti-board-filter', 'aria-hidden': 'true' },
      [0, 1, 2].map(index => h(SkeletonBlock, { key: 'filter' + index, width: 62, height: 26, radius: 999 })),
      h(SkeletonBlock, { width: 92, height: 26, radius: 999 }),
      h(SkeletonBlock, { width: 96, height: 26, radius: 999 }));
    const stats = [];
    for (let index = 0; index < 5; index += 1) {
      // Five counters: the strip is laid out for five, a sixth wrapped alone.
      stats.push(h('div', { key: 'stat' + index, className: 'dti-stat dti-skel-row', 'aria-hidden': 'true' },
        h(SkeletonBlock, { width: '46%', height: 11 }),
        h(SkeletonBlock, { width: '68%', height: 22 }),
        h(SkeletonBlock, { width: '58%', height: 11 })));
    }
    // The rail stacks two collapsible panels (health, notices); each mirrors the
    // real head (title + chevron) and its rows, so the placeholder keeps the
    // shape the loaded page paints.
    const railRows = (prefix, count) => {
      const rows = [];
      for (let index = 0; index < count; index += 1) {
        rows.push(h('div', { key: prefix + index, className: 'dti-health-row' },
          h(SkeletonBlock, { width: '56%', height: 11 }),
          h(SkeletonBlock, { width: 44, height: 10, className: 'dti-card-meta' })));
      }
      return rows;
    };
    const railPanel = (key, withGrid, rows) => h('div', { key, className: 'dti-railpanel dti-skel-row', 'aria-hidden': 'true' },
      h('div', { className: 'dti-railpanel-head' },
        h(SkeletonBlock, { width: 70, height: 12 }),
        h(SkeletonBlock, { width: 14, height: 12 })),
      withGrid
        ? h('div', { className: 'dti-health-grid' },
            h(SkeletonBlock, { width: 28, height: 11 }),
            h(SkeletonBlock, { width: '76%', height: 11 }))
        : null,
      rows);
    const rail = h('aside', { className: 'dti-rail', 'aria-hidden': 'true' },
      railPanel('health', true, railRows('issue', 3)),
      railPanel('notices', false, railRows('notice', 2)));

    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-board-head' },
        filters,
        h('div', { className: 'dti-stats dti-stats-full', 'aria-hidden': 'true' }, stats)),
      h('div', { className: 'dti-split', 'data-rail': railOpen === true ? 'open' : 'closed' },
        h('div', { className: 'dti-split-main' },
          h('div', { className: 'dti-reports-page' },
            h('div', { 'aria-hidden': 'true' }, h(SkeletonBriefCards, { count: 5 })))),
        h('div', { className: 'dti-split-rail', hidden: railOpen !== true }, rail)));
  }

  function TasksSkeleton() {
    // The real list is a bordered table: one header band, then task rows whose
    // grid comes from .dti-task-row, the same class the live rows use.
    const rows = [];
    for (let index = 0; index < 6; index += 1) {
      rows.push(h(SkeletonRow, { key: 'row' + index, className: 'dti-task-row' },
        h(SkeletonBlock, { width: 16, height: 16, radius: 4 }),
        h(SkeletonBlock, { width: 32, height: 32, radius: 8 }),
        h(SkeletonBlock, { width: '78%', height: 13 }),
        h(SkeletonBlock, { width: '64%', height: 11 }),
        h(SkeletonBlock, { width: '56%', height: 11 }),
        h(SkeletonBlock, { width: 56, height: 22, radius: 999 })));
    }
    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-page-body' },
        h('div', { className: 'dti-filter-row', 'aria-hidden': 'true' },
          [0, 1, 2].map(index => h(SkeletonBlock, { key: 'chip' + index, width: 58, height: 26, radius: 999 })),
          h(SkeletonBlock, { width: 220, height: 26, radius: 8 })),
        h('div', { className: 'dti-table' },
          // Six cells, like the live header: the grid it sits in has six tracks,
          // so four blocks would leave the last two columns empty.
          h('div', { className: 'dti-table-head', 'aria-hidden': 'true' },
            h(SkeletonBlock, { width: 14, height: 14, radius: 4 }),
            h(SkeletonBlock, { width: 24, height: 12 }),
            h(SkeletonBlock, { width: '70%', height: 11 }),
            h(SkeletonBlock, { width: '64%', height: 11 }),
            h(SkeletonBlock, { width: '58%', height: 11 }),
            h(SkeletonBlock, { width: 44, height: 11 })),
          rows)));
  }

  /**
   * One run row placeholder. It mirrors RunRow's own nesting — .dti-run-summary
   * carries the padding, .dti-run-main holds the title and meta lines — because
   * .dti-card.dti-run-row sets padding: 0 for the live row's inner layout.
   */
  function SkeletonRunRow() {
    return h(SkeletonRow, { className: 'dti-card dti-run-row' },
      h('div', { className: 'dti-run-summary' },
        h('div', { className: 'dti-run-main' },
          h('div', { className: 'dti-run-titleline' },
            h(SkeletonBlock, { width: 168, height: 12 }),
            h(SkeletonBlock, { width: 52, height: 16, radius: 999 })),
          h('div', { className: 'dti-run-metaline' },
            h(SkeletonBlock, { width: 86, height: 10 }),
            h(SkeletonBlock, { width: 58, height: 10 }),
            h(SkeletonBlock, { width: 104, height: 10 }))),
        h('div', { className: 'dti-run-headactions' },
          h(SkeletonBlock, { width: 64, height: 26, radius: 999 }))));
  }

  function RunsSkeleton() {
    // Only the run list is placeholder. The calendar and the filter chips above
    // read their own endpoints and are already painted, so a placeholder for
    // them would paint a second, fake copy underneath the real thing.
    const runRows = [];
    for (let index = 0; index < 5; index += 1) {
      runRows.push(h(SkeletonRunRow, { key: 'run' + index }));
    }
    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-run-flat', 'aria-hidden': 'true' }, runRows));
  }

  function ReportsSkeleton() {
    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-reports-page' },
        h('div', { 'aria-hidden': 'true' }, h(SkeletonBriefCards, { count: 4 }))));
  }

  function DetailSkeleton() {
    // Serves both detail panes: the runs tab lists run rows, the notices tab
    // lists notice rows under the same short head.
    const rows = [];
    for (let index = 0; index < 4; index += 1) {
      rows.push(h(SkeletonRunRow, { key: 'line' + index }));
    }
    return h(LoadingSkeleton, null, h('div', { className: 'dti-detail-pane' }, rows));
  }

  function ReportViewSkeleton() {
    // The detail view is a newspaper front page: a centred masthead over a
    // double rule, an edition line, then flowing columns of stories. The
    // placeholder mirrors that shape so replacing it does not reflow the page.
    // Each column carries a ruled heading and a run of stories, because a short
    // stub of bars in a tall frame reads as a rendering bug: the real page is a
    // full screen of prose, so the placeholder fills the same height.
    const story = (column, index, lineCount) =>
      h('div', { key: 'story' + column + '-' + index, className: 'dti-skel-story' },
        h(SkeletonBlock, { width: index % 2 === 0 ? '92%' : '84%', height: 12 }),
        ...Array.from({ length: lineCount }, (_, line) =>
          h(SkeletonBlock, { key: 'l' + column + '-' + index + '-' + line, width: line === lineCount - 1 ? '62%' : '96%', height: 9 })));
    // Story lengths vary so the column reads as an edited page, not a table.
    // Six stories per column fills the detail frame (100vh - 150px) at the
    // common window heights without leaving a visible gap under the fold.
    const LENGTHS = [
      [5, 4, 3, 5, 3, 4],
      [4, 5, 4, 3, 4, 4],
      [5, 3, 4, 5, 3, 4],
      [4, 4, 5, 3, 4, 3],
    ];
    const column = (index) =>
      h('div', { key: 'col' + index, className: 'dti-skel-column' },
        h(SkeletonBlock, { width: index === 0 ? '52%' : '64%', height: 15, className: 'dti-skel-coltitle' }),
        ...LENGTHS[index].map((lineCount, storyIndex) => story(index, storyIndex, lineCount)));
    return h(LoadingSkeleton, null,
      h('div', { className: 'dti-report-frame dti-report-frame-page dti-skel-frame', 'aria-hidden': 'true' },
        h('div', { className: 'dti-skel-masthead' },
          h(SkeletonBlock, { width: '54%', height: 34, className: 'dti-skel-title' }),
          h(SkeletonBlock, { width: '30%', height: 10 }),
          h(SkeletonBlock, { width: '22%', height: 9 })),
        h('div', { className: 'dti-skel-columns' },
          column(0), column(1), column(2), column(3))));
  }
