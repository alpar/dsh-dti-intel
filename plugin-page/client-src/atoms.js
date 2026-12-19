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
    if (kind === 'timed_out') return t('noticeTextTimedOut');
    if (kind === 'canceled') return t('noticeTextCanceled');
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
    if (notice.kind === 'failed' || notice.kind === 'timed_out') return t('failed');
    if (notice.kind === 'canceled') return t('noticeCanceled');
    if (notice.kind === 'stale') return t('noticeStale');
    if (notice.kind === 'never') return t('noticeNever');
    if (notice.kind === 'paused') return t('paused');
    if (notice.kind === 'ended') return t('ended');
    return t('status');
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
