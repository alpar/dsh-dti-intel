
  /** ISO timestamps are unreadable; show local date and time instead. */
  function formatTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const pad = n => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  /** A notice's exact moment, down to the second: 2026-12-12 17:33:45. */
  function formatDateTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const pad = n => String(n).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
  }

  /** Compact run timestamp: MM/DD HH:mm, matching the runs list. */
  function formatRunTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    const pad = n => String(n).padStart(2, '0');
    return pad(date.getMonth() + 1) + '/' + pad(date.getDate()) +
      ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  /**
   * Relative time for a future instant: 35分钟后 / 1小时后 / 1天后 / 1月后.
   * Past the month unit an absolute MM/DD HH:mm is clearer than "N月后".
   */
  function formatRelativeFuture(value) {
    if (!value) return '';
    const at = Date.parse(String(value));
    if (!Number.isFinite(at)) return String(value);
    const diff = at - Date.now();
    if (diff <= 60000) return t('relNow');
    const minutes = Math.floor(diff / 60000);
    if (minutes < 60) return t('relMinutes', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('relHours', { count: hours });
    const days = Math.floor(hours / 24);
    if (days < 30) return t('relDays', { count: days });
    if (days < 60) return t('relMonths', { count: 1 });
    return formatRunTime(value);
  }

  /**
   * Say a weekday set the way a person does: 每天 / 工作日 / 周末, or the
   * explicit list for an irregular set.
   *
   * One function for every surface that prints weekdays. The trigger editor,
   * the task list headline and the server-side schedule summary all read the
   * same set, so they must fold it the same way — a set that shows 工作日 in the
   * picker and 周一、周二、周三、周四、周五 in the list is the same data told twice.
   * @param days - weekday numbers, 1 = Monday … 7 = Sunday.
   * @returns the folded label, or '' when nothing is selected.
   */
  function weekdayText(days) {
    const order = [1, 2, 3, 4, 5, 6, 7];
    const picked = [...new Set((Array.isArray(days) ? days : []).map(Number).filter(day => order.includes(day)))].sort((a, b) => a - b);
    if (picked.length === 0) return '';
    if (picked.length === 7) return t('dayEvery');
    if (picked.length === 5 && [1, 2, 3, 4, 5].every(day => picked.includes(day))) return t('dayWorkdays');
    if (picked.length === 2 && [6, 7].every(day => picked.includes(day))) return t('dayWeekend');
    const names = COPY[locale()].weekdayNames || [];
    return picked.map(day => names[day - 1] || '').filter(Boolean).join(COPY[locale()].listSep || '、');
  }

  /**
   * Elapsed time since a run started, in the same shape CapGen uses: 刚刚 /
   * N 分钟前 / N 小时前 / N 天前. A live row needs "how long has this been
   * going", not the wall-clock start.
   */
  function formatElapsed(value) {
    if (!value) return '';
    const started = Date.parse(String(value));
    if (!Number.isFinite(started)) return '';
    const minutes = Math.max(0, Math.floor((Date.now() - started) / 60000));
    if (minutes < 1) return t('elapsedNow');
    if (minutes < 60) return t('elapsedMinutes', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('elapsedHours', { count: hours });
    return t('elapsedDays', { count: Math.floor(hours / 24) });
  }

  /** Relative day label for "next run": today / tomorrow / in N days / in Nh. */
  function relativeDay(value) {
    if (!value) return '';
    const when = new Date(value);
    if (Number.isNaN(when.getTime())) return '';
    const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
    const startTarget = new Date(when); startTarget.setHours(0, 0, 0, 0);
    const days = Math.round((startTarget.getTime() - startToday.getTime()) / 86400000);
    if (days === 0) return t('relToday');
    if (days === 1) return t('relTomorrow');
    if (days === 2) return t('relAfterTomorrow');
    if (days > 2) return t('relDays', { count: days });
    if (days === -1) return t('relDaysAgo', { count: 1 });
    if (days < -1) return t('relDaysAgo', { count: Math.abs(days) });
    return '';
  }

  /** Cost is fractional: three decimals keep sub-cent differences visible. */
  function formatUsd(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    return '$' + (n >= 0.001 ? n.toFixed(3) : n.toFixed(4));
  }

  function formatCny(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '';
    return '¥' + n.toFixed(2);
  }

  /**
   * Money in whichever currency dsh-cost-meter is configured for: its symbol
   * and decimals come from that plugin's own config, so the page matches it
   * instead of hardcoding $. Trailing zeros are trimmed; very small amounts
   * keep two extra decimals so sub-cent differences stay visible.
   */
  function formatMoney(value, symbol, decimals) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '—';
    const sign = typeof symbol === 'string' && symbol.length > 0 ? symbol : '$';
    const fixed = Number.isFinite(Number(decimals)) ? Math.max(0, Math.min(10, Math.floor(Number(decimals)))) : 2;
    const digits = n > 0 && n < Math.pow(10, -fixed) ? fixed + 2 : fixed;
    return sign + n.toFixed(digits).replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
  }

  /** Token counts are read at a glance, so keep them short: 7.4M / 23.6M. */
  function formatTokens(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return '—';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return Math.round(n / 1e3) + 'K';
    return String(Math.round(n));
  }

  function ensureStyle() {
    if (typeof document === 'undefined') return;
    const existing = document.getElementById(STYLE_ID);
    if (existing) {
      // HMR replaces the client module but keeps the old <style> node. Without
      // refreshing its text, CSS fixes appear to not apply until an app restart.
      if (existing.textContent !== CSS) existing.textContent = CSS;
      return;
    }
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.dataset.dtiPage = 'true';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  /** Persisted boolean: a preference the user sets should survive a reload. */
  function usePersistedFlag(key, fallback) {
    const [value, setValue] = React.useState(() => {
      try {
        const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
        return raw === null ? fallback : raw === '1';
      } catch { return fallback; }
    });
    const set = next => {
      setValue(next);
      try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, next ? '1' : '0'); } catch {}
    };
    return [value, set];
  }

  /** Sidebar glyph. Must be the row's direct icon child: a wrapper lifts it above the label. */
  function DtiPanelIcon({ size }) {
    return h(IconClockOutlineRegular, { size });
  }
