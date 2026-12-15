  /**
   * A static status chip is the host Tag. The old class names still say which
   * state it is, and this maps them to a tone. The interactive issue chip is not
   * a Tag — it opens a popover — so it keeps its own element.
   */
  function Pill(props) {
    const cls = String(props.className || '');
    const tone = cls.includes('dti-pill-ok') ? 'success'
      : cls.includes('dti-pill-warn') ? 'warning'
        : cls.includes('dti-pill-err') ? 'danger' : 'neutral';
    const rest = { ...props };
    delete rest.className;
    return h(Tag, { tone, ...rest });
  }

  /**
   * The page's buttons are the host Button now. A call site keeps saying what the
   * button *is* (primary/danger/small) through the old class names, and this one
   * wrapper turns that into a host variant — so the mapping lives in one place.
   * `dti-btn-danger` survives as a class because the host has no destructive
   * variant; its color rule stays in the stylesheet.
   */
  function UiButton(props) {
    const cls = String(props.className || '');
    const variant = cls.includes('dti-btn-primary') ? 'primary'
      : cls.includes('dti-btn-ghost') ? 'ghost' : 'outline';
    const size = cls.includes('dti-btn-sm') ? 'sm' : undefined;
    const rest = { ...props };
    delete rest.className;
    // A call site can opt out of this sheet's paint and keep the host's own
    // primary look (dti-btn-native). Nothing of ours is appended then, so the
    // host's fill, radius and states apply untouched.
    const native = cls.includes('dti-btn-native');
    const keep = native ? '' : cls.split(/\s+/).filter(name => name && !name.startsWith('dti-btn') ).concat(
      // `dti-btn` is the page's one stable hook: the stylesheet owns the paint
      // (pill shape, quiet label, solid accent/danger fill), the host keeps the
      // structure, size and semantics. That is why these classes survive even
      // though `variant` already carries the intent.
      ['dti-btn'],
      variant === 'primary' ? ['dti-btn-primary'] : [],
      cls.includes('dti-btn-danger') ? ['dti-btn-danger'] : [],
    ).join(' ');
    return h(Button, {
      variant,
      ...(size === undefined ? {} : { size }),
      ...rest,
      ...(keep ? { className: keep } : {}),
    });
  }

  /** A task action button that reports its own progress and failure. */
  function ActionButton({ label, onClick, primary, busyLabel }) {
    const [busy, setBusy] = React.useState(false);
    const [error, setError] = React.useState('');
    return h('span', { className: 'dti-action' },
      h(UiButton, {
        className: 'dti-btn' + (primary ? ' dti-btn-primary' : '') + ' dti-btn-sm',
        type: 'button',
        disabled: busy,
        onClick: async () => {
          setBusy(true); setError('');
          try { await onClick(); }
          catch (e) { setError(e.message || String(e)); }
          finally { setBusy(false); }
        },
      }, busy ? (busyLabel || '…') : label),
      error ? h('span', { className: 'dti-action-error' }, error) : null);
  }

  /** A non-destructive failure note: the page keeps its last good data below it. */
  function ErrorBanner({ message, code, onRetry }) {
    const text = code === 'host_not_ready' ? t('hostNotReady') : t('loadFailed', { message });
    return h('div', { className: 'dti-banner dti-banner-err dti-error-banner', role: 'alert' },
      h('span', { className: 'dti-banner-text' }, text),
      onRetry ? h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: onRetry }, t('retry')) : null);
  }

  /** A notice's text is the client's job: the server only says what happened. */
  function noticeText(notice) {
    const kind = String((notice && notice.kind) || '');
    if (kind === 'ended') return t('noticeTextEnded');
    if (kind === 'failed') return t('noticeTextFailed', { count: Number(notice.errorCount) || 0 });
    // The compact row shows the finish time on its title line, so the detail
    // holds the fact alone.
    if (kind === 'succeeded') return t('noticeTextSucceeded');
    if (kind === 'paused') return t('noticeTextPaused');
    if (kind === 'stale') return t('noticeTextStale', { hours: Number(notice.hours) || 0 });
    return String((notice && notice.detail) || '');
  }

  /** A notice's line under the title: the exact moment it happened, with the
      failure count appended, or the descriptive fallback when no run time is
      known (paused, ended, never run). */
  function noticeDetail(notice) {
    const at = notice && (notice.runAt || notice.completedAt);
    if (!at) return noticeText(notice);
    const stamp = formatDateTime(at);
    if (notice.kind !== 'failed') return stamp;
    const count = Number(notice.errorCount) || 0;
    return count > 0 ? stamp + ' · ' + t('noticeTextFailed', { count }) : stamp;
  }

  /** One load-more footer for every paged list, so the pattern cannot drift. */
  function Pager({ shown, total, hasMore, onMore, busy }) {
    // `busy` disables the button while a page is in flight: a second click
    // reuses the same cursor and appends the same rows twice.
    return h('div', { className: 'dti-pager' },
      h('span', { className: 'dti-card-meta' }, shown + ' / ' + total),
      hasMore ? h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: onMore, disabled: busy === true },
        busy === true ? t('loading') : t('loadMore')) : null);
  }

  function StateBlock({ state, onRetry, skeleton, children }) {
    // A skeleton reads as "content is coming"; a spinner string reads as "wait".
    if (state.status === 'loading') return skeleton || h(Skeleton, { rows: 3 });
    if (state.status === 'error') {
      // A failed revalidation must not blank a page that already has data.
      if (state.data != null) {
        return h('div', { className: 'dti-state-with-error' },
          h(ErrorBanner, { message: state.error, code: state.code, onRetry }),
          children(state.data));
      }
      const message = state.code === 'host_not_ready' ? t('hostNotReady') : t('loadFailed', { message: state.error });
      return h('div', { className: 'dti-error' },
        h('div', { className: 'dti-error-text' }, message),
        h(UiButton, { className: 'dti-btn', type: 'button', onClick: onRetry }, t('retry')));
    }
    return children(state.data);
  }

  /** Host-wide problems surface once at the top of the page. */
  function PageBanners({ version, onRetry }) {
    const state = useEndpoint('/summary', version);
    const health = state.data && state.data.health ? state.data.health : null;
    const loadError = state.status === 'error' ? String(state.error || '') : '';
    // A transient summary failure must not leave a permanent red box behind:
    // the banner is dismissible, and a later successful read re-arms it.
    const [loadErrorDismissed, setLoadErrorDismissed] = React.useState(false);
    React.useEffect(() => { if (!loadError) setLoadErrorDismissed(false); }, [loadError]);
    // Fingerprinted dismissals, persisted so the warn banner does not nag while
    // the same failures persist; a genuinely new failure brings it back.
    const [dismissedIssues, setDismissedIssues] = React.useState(() => {
      try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('dti.banners.issues.dismissed') : null;
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch { return []; }
    });
    const issueKey = issue => String(issue && issue.taskId || '') + '|' + String(issue && issue.startedAt || '') + '|' + String(issue && issue.status || '');
    const banners = [];
    if (health && health.unavailable) {
      banners.push(h('div', { key: 'unavailable', className: 'dti-banner dti-banner-warn' },
        h('span', { className: 'dti-banner-text' }, t('bannerScheduleUnavailable'))));
    }
    const issues = health && Array.isArray(health.recentIssues) ? health.recentIssues : [];
    const dismissed = new Set(dismissedIssues);
    const unseen = issues.filter(issue => !dismissed.has(issueKey(issue)));
    if (issues.length > 0 && unseen.length > 0) {
      banners.push(h('div', { key: 'issues', className: 'dti-banner dti-banner-warn' },
        h('span', { className: 'dti-banner-text' }, t('bannerRecentIssues', { count: issues.length })),
        h('button', {
          type: 'button', className: 'dti-banner-close',
          'aria-label': t('dismissBanner'), title: t('dismissBanner'),
          onClick: () => {
            const keys = issues.map(issueKey);
            setDismissedIssues(keys);
            try { if (typeof localStorage !== 'undefined') localStorage.setItem('dti.banners.issues.dismissed', JSON.stringify(keys)); } catch {}
          },
        }, '\u00d7')));
    }
    if (loadError && !loadErrorDismissed) {
      banners.push(h('div', { key: 'load', className: 'dti-banner dti-banner-err' },
        h('span', { className: 'dti-banner-text' }, loadError),
        onRetry ? h(UiButton, { className: 'dti-btn dti-btn-sm', type: 'button', onClick: onRetry }, t('retry')) : null,
        h('button', {
          type: 'button', className: 'dti-banner-close',
          'aria-label': t('dismissBanner'), title: t('dismissBanner'),
          onClick: () => setLoadErrorDismissed(true),
        }, '\u00d7')));
    }
    if (banners.length === 0) return null;
    return h('div', { className: 'dti-banners' }, banners);
  }

  function Empty({ title, hint, icon }) {
    return h('div', { className: 'dti-empty' },
      icon ? h('div', { className: 'dti-empty-icon' }, icon) : null,
      h('div', { className: 'dti-empty-title' }, title),
      hint ? h('div', { className: 'dti-empty-hint' }, hint) : null);
  }

  /** Small stat tile used by the board and the task overview. */
  function Stat({ label, value, hint, tone, size, onClick }) {
    const body = h('div', { className: 'dti-stat' + (onClick ? ' dti-stat-link' : '') },
      h('div', { className: 'dti-stat-label' }, label),
      h('div', { className: 'dti-stat-value' + (size === 'sm' ? ' dti-stat-value-sm' : '') + (tone ? ' dti-stat-' + tone : '') }, String(value)),
      hint ? h('div', { className: 'dti-stat-hint' }, hint) : null);
    if (!onClick) return body;
    return h('button', { type: 'button', className: 'dti-stat-btn', onClick }, body);
  }

  function jumpTo(anchor) {
    try {
      const node = typeof document !== 'undefined' && document.getElementById('dti-anchor-' + anchor);
      if (node && typeof node.scrollIntoView === 'function') node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch {}
  }

  function formatDuration(ms) {
    const value = Number(ms) || 0;
    if (value <= 0) return '—';
    if (value < 1000) return value + 'ms';
    const seconds = Math.round(value / 1000);
    if (seconds < 60) return seconds + 's';
    const minutes = Math.floor(seconds / 60);
    return minutes + 'm ' + (seconds % 60) + 's';
  }

  /**
   * Alerts built from real run records and task state. Severity decides the
   * colour; an empty list is a real answer, not a placeholder.
   */
  /** A label that names the actual condition, not a generic severity word. */
  function noticeLabel(notice) {
    if (notice.kind === 'succeeded') return t('success');
    if (notice.kind === 'failed') return t('failed');
    if (notice.kind === 'stale') return t('noticeStale');
    if (notice.kind === 'never') return t('noticeNever');
    if (notice.kind === 'paused') return t('paused');
    if (notice.kind === 'ended') return t('ended');
    return t('status');
  }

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
  /**
   * Plain-text editor matching CapGen's PlainTextEditor: a contenteditable that
   * syncs from `value` when not focused, enforces maxLength, pastes as plain
   * text, and reports committed text via onChange. Placeholder renders through
   * CSS `:empty:before` reading `data-placeholder`.
   */
  function PlainTextEditor(props) {
    const { value, onChange, onBlur, placeholder, disabled, ariaLabel, invalid, className, maxLength } = props
    const ref = React.useRef(null)
    const limit = typeof maxLength === 'number' ? maxLength : undefined
    React.useEffect(() => {
      const node = ref.current
      if (node === null || node === undefined) return
      const next = value ?? ''
      if (document.activeElement !== node && node.innerText !== next) node.innerText = next
    }, [value])
    const read = node => (node.innerText ?? '').replace(/\r\n?/g, '\n')
    const commit = node => {
      let text = read(node)
      if (limit !== undefined && Array.from(text).length > limit) {
        text = Array.from(text).slice(0, limit).join('')
        node.innerText = text
        const range = document.createRange()
        range.selectNodeContents(node)
        range.collapse(false)
        const selection = window.getSelection()
        if (selection) { selection.removeAllRanges(); selection.addRange(range) }
      }
      if (text.length === 0 && node.innerHTML !== '') node.innerHTML = ''
      onChange(text)
    }
    return h('div', {
      ref,
      className,
      contentEditable: disabled === true ? 'false' : 'true',
      role: 'textbox',
      'aria-multiline': 'true',
      'aria-label': ariaLabel,
      'aria-invalid': invalid ? 'true' : undefined,
      'data-placeholder': placeholder,
      spellCheck: false,
      suppressContentEditableWarning: true,
      onInput: event => commit(event.currentTarget),
      onBlur: event => { commit(event.currentTarget); if (typeof onBlur === 'function') onBlur() },
      onPaste: event => {
        const text = event.clipboardData ? event.clipboardData.getData('text/plain') : undefined
        if (typeof text !== 'string') return
        event.preventDefault()
        const selection = window.getSelection()
        if (selection === null || selection.rangeCount === 0) return
        selection.deleteFromDocument()
        const range = selection.getRangeAt(0)
        const node = document.createTextNode(text)
        range.insertNode(node)
        range.setStartAfter(node)
        range.collapse(true)
        selection.removeAllRanges()
        selection.addRange(range)
        commit(event.currentTarget)
      },
    })
  }
