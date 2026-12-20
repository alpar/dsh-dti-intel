
  // ── Source console: the 数据源 tab of the DTi config card ─────────────────
  // The console is a React component in its own source file (kept below the
  // 900-line hard limit); build-config-client inlines it at the marker below.
  const SOURCE_COPY = {
    zh: {
      tabSources: '数据源', title: '数据源',
      hint: '采集通道的健康状态、检测结果与开关。停用的源不再交给采集员；点击一行看详情、可用子智能体与凭据。',
      all: '全部', bad: '异常', degraded: '降级', off: '已停用',
      window: '近 7 天 · 实测归并', probeAll: '全部检测', probing: '检测中…',
      probeAllHint: '只检测有直连检测方式的数据源；没有检测通道的源会停在未检测',
      empty: '这个筛选下没有数据源', loading: '正在读取数据源…', loadFailed: '数据源读取失败',
      ok: '正常', degradedTone: '降级', fail: '故障', offTone: '已停用', unknown: '未检测',
      success: '成功', skip: '跳过', failed: '失败',
      noRecord: '尚无记录', probeNone: '无直连检测方式：这个源没有独立探测通道，只能等下一轮采集观察。',
      noCreds: '此源无需凭据。', creds: '凭据', configured: '已配置', notConfigured: '未配置',
      save: '保存', clear: '清除', roleTitle: '可用子智能体',
      roleHint: '可选角色 = 每源 grantableRoles 授权上限 ∩ 工具白名单。只有勾选的角色能用；未勾选记 skip。改完下一次调用生效。',
      probeTitle: '检测', probe: '立即检测', recover: '手动恢复', probeLog: '检测记录', records: '使用记录（source_health）',
      desc: '说明', channel: '渠道', need: '所需能力', aliases: '归并别名', successRate: '成功率',
      howTitle: '状态怎么判定？', how: '已停用：总开关关闭。故障：<50% 或最近检测失败。降级：50–80% 或最近失败。正常：≥80% 且最近成功。skip 不计入成功率分母。',
      credHint: '密钥经 DSH 凭据库加密存储，只写不回读；配置保存在宿主凭据中心，删除 dsh-free-search 前在这里完成搜索 token 配置。',
      saving: '保存中…', saved: '已保存', clickProbe: '检测完成', opFailed: '操作失败',
      hostToolsTitle: '宿主工具（web_search / web_fetch）',
      hostToolsHint: '直接挂给子智能体的宿主工具，不经 gateway、不计 gateway 预算。显示可用性、已注册 provider 和可用角色。',
      hostToolsReady: '可用', hostToolsUnready: '不可用', hostToolsUnknown: '未知',
      hostToolProviders: 'Provider', hostToolRoles: '可用角色'
    },
    en: {
      tabSources: 'Data sources', title: 'Data sources',
      hint: 'Health, probe results and switches for collection channels. Disabled sources are not offered to collectors; click a row for details, roles and credentials.',
      all: 'All', bad: 'Issues', degraded: 'Degraded', off: 'Disabled',
      window: '7 days · live aggregation', probeAll: 'Check all', probing: 'Checking…',
      probeAllHint: 'Only probes sources with a direct probe channel; the rest stay untested',
      empty: 'No sources in this filter', loading: 'Loading data sources…', loadFailed: 'Failed to load data sources',
      ok: 'OK', degradedTone: 'Degraded', fail: 'Failed', offTone: 'Disabled', unknown: 'Untested',
      success: 'OK', skip: 'Skipped', failed: 'Failed',
      noRecord: 'No records yet', probeNone: 'No direct probe: this source has no probe channel; wait for the next collection.',
      noCreds: 'This source needs no credentials.', creds: 'Credentials', configured: 'Configured', notConfigured: 'Not configured',
      save: 'Save', clear: 'Clear', roleTitle: 'Available agents',
      roleHint: 'Selectable roles = grantableRoles ∩ tool allowlist. Only checked roles may use the source; variations take effect on the next call.',
      probeTitle: 'Probe', probe: 'Probe now', recover: 'Recover', probeLog: 'Probe log', records: 'Usage (source_health)',
      desc: 'Description', channel: 'Channel', need: 'Need', aliases: 'Aliases', successRate: 'Success rate',
      howTitle: 'How is state decided?', how: 'Disabled: switch off. Failed: <50% or last probe failed. Degraded: 50–80% or latest failure. OK: ≥80% and latest success. skip is excluded.',
      credHint: 'Secrets live in the encrypted DSH credential store (write-only); configure search tokens here before removing dsh-free-search.',
      saving: 'Saving…', saved: 'Saved', clickProbe: 'Probe finished', opFailed: 'Operation failed',
      hostToolsTitle: 'Host tools (web_search / web_fetch)',
      hostToolsHint: 'Host tools given directly to subagents; they bypass the gateway and its budget. Shows availability, registered providers and allowed roles.',
      hostToolsReady: 'Available', hostToolsUnready: 'Unavailable', hostToolsUnknown: 'Unknown',
      hostToolProviders: 'Providers', hostToolRoles: 'Roles'
    }
  };
  const SOURCE_TONE_COPY = { ok: 'ok', degraded: 'degradedTone', fail: 'fail', off: 'offTone', unknown: 'unknown' };
  const SOURCE_KIND_COPY = { search: '搜索', news: '新闻', code: '代码', paper: '论文', social: '社媒', feed: '订阅', data: '数据' };
  const SOURCE_ROLE_NAMES = {
    'dti-collector-cn': ['中文采集', 'CN'], 'dti-collector-en': ['英文采集', 'EN'], 'dti-verifier': ['验收', 'V']
  };
  function sct(key) {
    const t = SOURCE_COPY[currentLocale] || SOURCE_COPY.zh;
    return Object.prototype.hasOwnProperty.call(t, key) ? t[key] : SOURCE_COPY.zh[key];
  }
  function sourceRoleName(role) { const x = SOURCE_ROLE_NAMES[role]; return x === undefined ? role : x[0]; }
  function sourceRoleShort(role) { const x = SOURCE_ROLE_NAMES[role]; return x === undefined ? '?' : x[1]; }
  function sourceToneLabel(tone) { return sct(SOURCE_TONE_COPY[tone] || 'unknown'); }

  function ensureSourceConsoleStyle() {
    if (typeof document === 'undefined' || document.getElementById('dti-source-console-style')) return;
    const style = document.createElement('style');
    style.id = 'dti-source-console-style';
    style.textContent = [
      '.dti-src-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}',
      '.dti-src-toolbar-right{display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.dti-src-filters{display:flex;gap:6px;flex-wrap:wrap}',
      '.dti-src-filters .dti-btn{height:24px}',
      '.dti-src-list{border-top:0.5px solid var(--dsw-alias-border-l2)}',
      '.dti-src-row{display:grid;grid-template-columns:8px minmax(0,1fr) auto auto;align-items:center;column-gap:10px;padding:9px 0;border-bottom:0.5px solid var(--dsw-alias-border-l2);cursor:pointer}',
      '.dti-src-row:hover{background:#fafbfc}',
      '.dti-src-row:focus-visible{outline:2px solid var(--dsw-alias-border-focus);outline-offset:2px}',
      '.dti-src-main{min-width:0}',
      '.dti-src-name{font-size:12.5px;font-weight:500;line-height:18px}',
      '.dti-src-name .dti-cat,.dti-src-name .dti-src-kind{margin-left:6px}',
      '.dti-src-kind{font-size:10.5px;color:var(--dsw-alias-label-tertiary);border:0.5px solid var(--dsw-alias-border-l2);border-radius:4px;padding:0 4px;line-height:16px}',
      '.dti-src-sub{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dti-src-empty{padding:24px 0;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:12px}',
      '.dti-role-pills{display:inline-flex;align-items:center;gap:0}',
      '.dti-role-pill{display:inline-flex;align-items:center;height:17px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;background:#fff;margin-left:-4px;position:relative}',
      '.dti-role-pill:first-child{margin-left:0}',
      '.dti-role-pill[data-tip]::after{content:attr(data-tip);position:absolute;left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);background:#1c2434;color:#fff;font-size:11.5px;line-height:1.4;padding:3px 8px;border-radius:6px;white-space:nowrap;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .12s;z-index:30}',
      '.dti-role-pill[data-tip]:hover::after{opacity:1;visibility:visible}',
      '.dti-role-pill-more{background:var(--dsw-alias-bg-module-platform)}',
      '.dti-role-pill-none{opacity:.5}',
      '.dti-src-row.is-off .dti-src-name,.dti-src-row.is-off .dti-src-sub{opacity:.55}',
      '.dti-cat{display:inline-flex;align-items:center;height:17px;padding:0 6px;border-radius:999px;font-size:10.5px;font-weight:500;background:color-mix(in srgb,var(--cat-text,#2f6fd0) 12%,#fff);color:var(--cat-text,#2f6fd0)}',
      '.dti-cat-st-ok{--cat-text:var(--dsw-alias-state-success-primary)}',
      '.dti-cat-st-degraded{--cat-text:var(--dsw-alias-state-warn-label)}',
      '.dti-cat-st-fail{--cat-text:var(--dsw-alias-state-error-primary)}',
      '.dti-cat-st-off,.dti-cat-st-unknown{--cat-text:var(--dsw-alias-label-tertiary)}',
      '.dti-src-switch{width:32px;height:18px;border-radius:99px;border:0;background:#c8d0db;position:relative;cursor:pointer;padding:0;flex:none}',
      '.dti-src-switch span{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:left .12s}',
      '.dti-src-switch[aria-checked=\"true\"]{background:#1f7a52}',
      '.dti-src-switch[aria-checked=\"true\"] span{left:16px}',
      '.dti-src-legend{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}',
      '.dti-src-legend summary{cursor:pointer}',
      '.dti-src-legend ul{margin:6px 0 0;padding-left:18px}',
      '.dti-src-scrim{position:fixed;inset:0;background:rgba(15,20,30,.36);z-index:90}',
      '.dti-src-drawer{position:fixed;top:0;right:0;bottom:0;width:min(560px,100vw);background:#fff;z-index:100;box-shadow:-8px 0 30px rgba(20,30,50,.12);overflow:auto}',
      '.dti-src-drawer-head{position:sticky;top:0;background:#fff;border-bottom:1px solid var(--dsw-alias-border-l2);padding:16px 22px 13px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;z-index:2}',
      '.dti-src-drawer-head h2{font-size:16px;margin:0;line-height:1.3}',
      '.dti-src-drawer-close{border:0;background:#f1f3f7;border-radius:6px;width:28px;height:28px;cursor:pointer;font-size:18px;line-height:1;color:var(--dsw-alias-label-secondary)}',
      '.dti-src-drawer-body{padding:14px 22px 40px}',
      '.dti-src-meta{display:grid;grid-template-columns:76px 1fr;gap:4px 12px;margin:0 0 14px;font-size:12px}',
      '.dti-src-meta dt{color:var(--dsw-alias-label-tertiary)}',
      '.dti-src-meta dd{margin:0;word-break:break-word}',
      '.dti-src-drawer h3{font-size:13px;font-weight:600;margin:20px 0 8px}',
      '.dti-src-role-checks{display:flex;flex-wrap:wrap;gap:6px}',
      '.dti-src-role-check{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:3px 8px;cursor:pointer;font-size:12px}',
      '.dti-src-role-check input{accent-color:var(--dsw-alias-state-business-primary);margin:0}',
      '.dti-src-role-check:has(input:checked){border-color:#b9c6ff;background:#eef1ff}',
      '.dti-src-probe-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--dsw-alias-bg-module-platform);border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;padding:7px 9px;font-size:12px}',
      '.dti-src-probe-log{list-style:none;margin:0;padding:0}',
      '.dti-src-probe-log li{display:flex;gap:8px;flex-wrap:wrap;padding:4px 0;border-bottom:0.5px solid var(--dsw-alias-border-l2);font-size:11.5px}',
      '.dti-src-table{width:100%;border-collapse:collapse;font-size:11.5px}',
      '.dti-src-table th{text-align:left;color:var(--dsw-alias-label-tertiary);font-weight:500;padding:4px 6px;border-bottom:0.5px solid var(--dsw-alias-border-l2);white-space:nowrap}',
      '.dti-src-table td{padding:4px 6px;border-bottom:0.5px solid var(--dsw-alias-border-l2);vertical-align:top}',
      '.dti-src-cred{border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;padding:8px 10px;background:var(--dsw-alias-bg-module-platform);margin-bottom:6px}',
      '.dti-src-cred-row{display:flex;gap:6px;align-items:center;margin-top:6px}',
      '.dti-src-cred input{flex:1;min-width:0;height:28px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;padding:0 8px;font-size:12px}',
      '.dti-src-pill{font-size:10.5px;border-radius:4px;padding:0 5px;line-height:17px;white-space:nowrap}',
      '.dti-src-pill.ok{color:var(--dsw-alias-state-success-primary);background:#e9f5ee}',
      '.dti-src-pill.fail{color:var(--dsw-alias-state-error-primary);background:#fbeaea}',
      '.dti-src-pill.skip{color:var(--dsw-alias-label-tertiary);background:#eef0f4}'
    ].join('\n');
    document.head.appendChild(style);
  }

  async function sourceApi(path, init) {
    const response = await fetch(PAGE_ROUTE + path, Object.assign({ headers: { accept: 'application/json' } }, init || {}));
    let body = {};
    try { body = await response.json(); } catch (_) { body = {}; }
    if (!response.ok || body.ok === false) {
      throw new Error(String(body.reason || body.error || ('HTTP ' + response.status)));
    }
    return body;
  }

  function SourceConsole() {
    ensureSourceConsoleStyle();
    const [snap, setSnap] = React.useState(null);
    const [error, setError] = React.useState('');
    const [filter, setFilter] = React.useState('all');
    const [openId, setOpenId] = React.useState(null);
    const [detail, setDetail] = React.useState(null);
    const [detailError, setDetailError] = React.useState('');
    const [busy, setBusy] = React.useState({});
    const [probeAllBusy, setProbeAllBusy] = React.useState(false);
    const [notice, setNotice] = React.useState('');
    const [credDraft, setCredDraft] = React.useState({});

    const refresh = async function () {
      try { setSnap(await sourceApi('/sources')); setError(''); }
      catch (e) { setError(String((e && e.message) || e)); }
    };
    const loadDetail = async function (id) {
      try { setDetail(await sourceApi('/sources/detail?id=' + encodeURIComponent(id))); setDetailError(''); }
      catch (e) { setDetailError(String((e && e.message) || e)); }
    };
    const openDetail = function (id) {
      setOpenId(id); setDetail(null); setDetailError(''); setCredDraft({}); setNotice('');
      void loadDetail(id);
    };
    const closeDetail = function () { setOpenId(null); setDetail(null); };
    const finish = async function (id, text) {
      setNotice(text || '');
      await refresh();
      if (id && openId === id) await loadDetail(id);
    };
    React.useEffect(function () { void refresh(); }, []);
    React.useEffect(function () {
      if (openId === null || openId === undefined) return undefined;
      const onKey = function (e) { if (e.key === 'Escape') closeDetail(); };
      document.addEventListener('keydown', onKey);
      return function () { document.removeEventListener('keydown', onKey); };
    }, [openId]);

    const toggle = async function (row, enabled) {
      setBusy(function (b) { return Object.assign({}, b, { [row.id]: true }); });
      try {
        await sourceApi('/sources/set', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: row.id, enabled }) });
        setNotice(row.name + (enabled ? ' 已启用' : ' 已停用，设置已保留'));
        await refresh();
        if (openId === row.id) await loadDetail(row.id);
      } catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
      finally { setBusy(function (b) { const n = Object.assign({}, b); delete n[row.id]; return n; }); }
    };
    const probe = async function (id) {
      setBusy(function (b) { return Object.assign({}, b, { [id]: true }); });
      try { const r = await sourceApi('/sources/probe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }); setNotice(sct('clickProbe') + ': ' + (r.probe.ok ? 'ok' : (r.probe.kind || 'fail'))); await refresh(); if (openId === id) await loadDetail(id); }
      catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
      finally { setBusy(function (b) { const n = Object.assign({}, b); delete n[id]; return n; }); }
    };
    const probeAll = async function () {
      setProbeAllBusy(true); setNotice('');
      try { const r = await sourceApi('/sources/probe-all', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); setNotice('已检测 ' + r.summary.total + ' 个可检测源 · ' + r.summary.ok + ' 成功 · ' + r.summary.fail + ' 失败' + (r.summary.skipped ? ' · 另有 ' + r.summary.skipped + ' 个未检测（无直连检测方式）' : '')); await refresh(); if (openId) await loadDetail(openId); }
      catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
      finally { setProbeAllBusy(false); }
    };
    const recover = async function (id) {
      setBusy(function (b) { return Object.assign({}, b, { [id]: true }); });
      try { await sourceApi('/sources/recover', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }); setNotice('已手动恢复并重新检测'); await refresh(); if (openId === id) await loadDetail(id); }
      catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
      finally { setBusy(function (b) { const n = Object.assign({}, b); delete n[id]; return n; }); }
    };
    const saveCredential = async function (ref) {
      const value = String(credDraft[ref] || '').trim();
      try { await sourceApi('/credentials/set', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref, value }) }); setCredDraft(function (d) { const n = Object.assign({}, d); delete n[ref]; return n; }); setNotice(sct('saved')); if (openId) await loadDetail(openId); }
      catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
    };
    const clearCredential = async function (ref) {
      try { await sourceApi('/credentials/clear', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ref }) }); setNotice(sct('saved')); if (openId) await loadDetail(openId); }
      catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
    };
    const changeRole = async function (id, role, checked) {
      if (!detail) return;
      const current = Array.isArray(detail.settings.roles) ? detail.settings.roles : [];
      const roles = current.filter(function (x) { return x !== role; });
      if (checked) roles.push(role);
      try { await sourceApi('/sources/roles', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, roles }) }); await refresh(); await loadDetail(id); setNotice((checked ? '已给 ' : '已收回 ') + sourceRoleName(role) + '（下一次调用生效）'); }
      catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
    };

    if (snap === null) return h('div', { className: 'dti-block' }, h('p', { className: 'dti-field-hint' }, error ? sct('loadFailed') + ': ' + error : sct('loading')));
    const rows = Array.isArray(snap.rows) ? snap.rows : [];
    const counts = snap.counts || { all: rows.length, bad: 0, degraded: 0, off: 0 };
    const hostTools = Array.isArray(snap.hostTools) ? snap.hostTools : [];
    const shown = rows.filter(function (r) {
      if (filter === 'bad') return r.tone === 'fail' || r.tone === 'degraded';
      if (filter === 'degraded') return r.tone === 'degraded';
      if (filter === 'off') return r.tone === 'off';
      return true;
    });
    const current = openId === null ? null : rows.filter(function (r) { return r.id === openId; })[0] || null;

    function rowPills(r) {
      const list = Array.isArray(r.roles) ? r.roles : [];
      if (list.length === 0) return h('span', { className: 'dti-role-pills' }, h('span', { className: 'dti-role-pill dti-role-pill-none' }, '—'));
      const showList = list.slice(0, 3);
      const nodes = showList.map(function (role) { return h('span', { key: role, className: 'dti-role-pill', 'data-tip': sourceRoleName(role), title: sourceRoleName(role) }, sourceRoleShort(role)); });
      if (list.length > 3) nodes.push(h('span', { key: 'more', className: 'dti-role-pill dti-role-pill-more', title: list.slice(3).map(sourceRoleName).join('、') }, '+' + (list.length - 3)));
      return h('span', { className: 'dti-role-pills', title: list.map(sourceRoleName).join('、') }, nodes);
    }

    function lastText(r) {
      if (!r.last) return sct('noRecord');
      const st = r.last.status === 'ok' ? sct('success') : (r.last.status === 'skip' ? sct('skip') : sct('failed'));
      return st + ' ' + r.last.at + ' · ' + (r.last.note || '—');
    }

    const rowViews = shown.map(function (r) {
      const sub = sct('window') + ' · ' + (r.rate === null ? '—' : r.rate + '%') + ' · ' + (r.stats ? r.stats.ok : 0) + ' ' + sct('success') + ' · ' + (r.stats ? r.stats.fail : 0) + ' ' + sct('failed') + ' · ' + (r.stats ? r.stats.skip : 0) + ' ' + sct('skip') + ' · ' + lastText(r);
      return h('div', {
        key: r.id, className: 'dti-src-row' + (r.tone === 'off' ? ' is-off' : ''), role: 'listitem', tabIndex: 0,
        'data-id': r.id, 'aria-label': r.name,
        onClick: function () { openDetail(r.id); },
        onKeyDown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.id); } }
      },
        h('span', { className: 'dti-dot', 'data-tone': r.tone, 'data-on': r.tone === 'ok' ? 'true' : 'false', 'aria-hidden': 'true' }),
        h('div', { className: 'dti-src-main' },
          h('div', { className: 'dti-src-name' }, r.name,
            h('span', { className: 'dti-cat dti-cat-st-' + r.tone }, sourceToneLabel(r.tone)),
            h('span', { className: 'dti-src-kind' }, SOURCE_KIND_COPY[r.kind] || r.kind)),
          h('div', { className: 'dti-src-sub', title: sub }, sub)),
        rowPills(r),
        h('button', {
          type: 'button', className: 'dti-src-switch', role: 'switch', 'aria-checked': r.enabled ? 'true' : 'false',
          'aria-label': (r.enabled ? '停用 ' : '启用 ') + r.name, disabled: busy[r.id] === true,
          onClick: function (e) { e.stopPropagation(); void toggle(r, !r.enabled); }
        }, h('span', { 'aria-hidden': 'true' }))
      );
    });

    function filterButton(key, label, count) {
      return h('button', { key, type: 'button', className: 'dti-btn' + (filter === key ? ' is-on' : ''), 'aria-pressed': filter === key ? 'true' : 'false', onClick: function () { setFilter(key); } }, label + ' ' + String(count));
    }

    const detailNode = (function () {
      if (openId === null) return null;
      if (detail === null) return h('aside', { className: 'dti-src-drawer' }, h('div', { className: 'dti-src-drawer-body' }, h('p', { className: 'dti-field-hint' }, detailError || sct('loading'))), h('button', { type: 'button', className: 'dti-src-drawer-close', onClick: closeDetail, 'aria-label': '关闭' }, '×'));
      const s = detail.source; const st = detail.state; const probe = detail.probe;
      const tread = current ? current.tone : 'unknown';
      const credentialRows = Array.isArray(detail.credentials) ? detail.credentials : [];
      const roleList = Array.isArray(s.grantableRoles) ? s.grantableRoles : [];
      const roles = Array.isArray(detail.settings.roles) ? detail.settings.roles : [];
      return h('aside', { className: 'dti-src-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': s.name },
        h('div', { className: 'dti-src-drawer-head' },
          h('div', null,
            h('div', { className: 'dti-cat dti-cat-st-' + tread }, sourceToneLabel(tread)),
            h('h2', null, s.name)),
          h('button', { type: 'button', className: 'dti-src-drawer-close', onClick: closeDetail, 'aria-label': '关闭' }, '×')),
        h('div', { className: 'dti-src-drawer-body' },
          h('p', { className: 'dti-field-hint' }, s.description),
          h('dl', { className: 'dti-src-meta' },
            h('dt', null, sct('channel')), h('dd', null, s.adapter ? s.adapter.ref : '—'),
            h('dt', null, sct('need')), h('dd', null, s.need),
            h('dt', null, sct('aliases')), h('dd', null, (s.aliases || []).join('、')),
            h('dt', null, sct('successRate')), h('dd', null, (detail.stats.rate === null ? '—' : detail.stats.rate + '%') + ' · ' + detail.stats.ok + ' ' + sct('success') + ' / ' + detail.stats.fail + ' ' + sct('failed') + ' / ' + detail.stats.skip + ' ' + sct('skip'))),
          h('h3', null, sct('creds')), credentialRows.length === 0 ? h('p', { className: 'dti-field-hint' }, sct('noCreds')) : credentialRows.map(function (c) {
            return h('div', { key: c.ref, className: 'dti-src-cred' },
              h('div', null, h('code', null, c.ref), ' ', h('span', { className: 'dti-src-pill ' + (c.configured ? 'ok' : 'skip') }, c.configured ? sct('configured') : sct('notConfigured')), c.mask ? h('span', { className: 'dti-field-hint' }, ' ' + c.mask) : null),
              h('div', { className: 'dti-src-cred-row' },
                h('input', { type: 'password', 'aria-label': '新的 ' + c.ref, placeholder: '新的 ' + c.ref, value: credDraft[c.ref] || '', onChange: function (e) { const v = e.target.value; setCredDraft(function (d) { const n = Object.assign({}, d); n[c.ref] = v; return n; }); } }),
                h('button', { type: 'button', className: 'dti-btn', onClick: function () { void saveCredential(c.ref); } }, sct('save')),
                h('button', { type: 'button', className: 'dti-btn', onClick: function () { void clearCredential(c.ref); } }, sct('clear'))));
          }),
          h('p', { className: 'dti-field-hint' }, sct('credHint')),
          h('h3', null, sct('roleTitle')),
          h('div', { className: 'dti-src-role-checks' }, roleList.map(function (role) {
            const on = roles.indexOf(role) >= 0;
            return h('label', { key: role, className: 'dti-src-role-check' }, h('input', { type: 'checkbox', checked: on, onChange: function (e) { void changeRole(s.id, role, e.target.checked); } }), sourceRoleName(role));
          })),
          h('p', { className: 'dti-field-hint' }, sct('roleHint')),
          h('h3', null, sct('probeTitle')),
          s.probe === null ? h('p', { className: 'dti-field-hint' }, sct('probeNone')) : h('div', null,
            probe ? h('div', { className: 'dti-src-probe-line' }, h('span', { className: 'dti-src-pill ' + (probe.ok ? 'ok' : 'fail') }, probe.ok ? sct('success') : sct('failed')), h('span', null, probe.at + ' · ' + probe.ms + 'ms'), h('span', null, probe.detail)) : null,
            h('div', { className: 'dti-src-cred-row' },
              h('button', { type: 'button', className: 'dti-btn', disabled: busy[s.id] === true, onClick: function () { void probe(s.id); } }, busy[s.id] ? sct('probing') : sct('probe')),
              (tread === 'fail' || tread === 'degraded') ? h('button', { type: 'button', className: 'dti-btn', disabled: busy[s.id] === true, onClick: function () { void recover(s.id); } }, sct('recover')) : null)),
          h('h3', null, sct('probeLog')),
          h('ul', { className: 'dti-src-probe-log' }, (detail.probeLog || []).length === 0 ? h('li', { className: 'dti-field-hint' }, sct('noRecord')) : detail.probeLog.map(function (p, i) { return h('li', { key: i }, h('span', { className: 'dti-src-pill ' + (p.ok ? 'ok' : 'fail') }, p.ok ? sct('success') : sct('failed')), h('span', null, p.at), h('span', null, p.ms + 'ms'), h('span', null, p.detail)); })),
          h('h3', null, sct('records')),
          h('table', { className: 'dti-src-table' }, h('thead', null, h('tr', null, h('th', null, '时间'), h('th', null, '结果'), h('th', null, '条数'), h('th', null, '说明'))), h('tbody', null, (detail.records || []).length === 0 ? h('tr', null, h('td', { colSpan: 4, className: 'dti-field-hint' }, sct('noRecord'))) : detail.records.map(function (rec, i) { return h('tr', { key: i }, h('td', null, rec.at), h('td', null, rec.status === 'ok' ? sct('success') : (rec.status === 'skip' ? sct('skip') : sct('failed'))), h('td', null, String(rec.count || 0)), h('td', null, rec.note || '—')); })))
        ));
    })();

    return h('div', null,
      h('div', { className: 'dti-block' },
        h('div', { className: 'dti-section-head' }, sct('title')),
        h('p', { className: 'dti-field-hint' }, sct('hint')),
        h('div', { className: 'dti-src-toolbar' },
          h('div', { className: 'dti-src-filters', role: 'group', 'aria-label': sct('title') }, filterButton('all', sct('all'), counts.all), filterButton('bad', sct('bad'), counts.bad), filterButton('degraded', sct('degraded'), counts.degraded), filterButton('off', sct('off'), counts.off)),
          h('span', { className: 'dti-src-toolbar-right' }, h('span', { className: 'dti-field-hint' }, sct('window')), h('button', { type: 'button', className: 'dti-btn', disabled: probeAllBusy, title: sct('probeAllHint'), onClick: function () { void probeAll(); } }, probeAllBusy ? sct('probing') : sct('probeAll')))),
        notice ? h('p', { className: 'dti-field-hint', role: 'status' }, notice) : null,
        h('div', { className: 'dti-src-list', role: 'list' }, shown.length === 0 ? h('div', { className: 'dti-src-empty' }, sct('empty')) : rowViews),
        h('details', { className: 'dti-src-legend' }, h('summary', null, sct('howTitle')), h('p', null, sct('how')))
      ),
      h('div', { className: 'dti-block dti-host-tools' },
        h('div', { className: 'dti-section-head' }, sct('hostToolsTitle')),
        h('p', { className: 'dti-field-hint' }, sct('hostToolsHint')),
        hostTools.map(function (t) {
          const st = t.available === true ? sct('hostToolsReady') : (t.available === false ? sct('hostToolsUnready') : sct('hostToolsUnknown'));
          const pillClass = t.available === true ? 'ok' : (t.available === false ? 'fail' : 'skip');
          return h('div', { key: t.id, className: 'dti-host-tool', 'data-id': t.id },
            h('div', { className: 'dti-host-tool-head' },
              h('strong', null, t.name || t.id),
              h('span', { className: 'dti-src-pill ' + pillClass }, st),
              h('code', null, t.tool || t.id)),
            h('div', { className: 'dti-field-hint' }, t.description || ''),
            h('div', { className: 'dti-field-hint' }, sct('hostToolProviders') + ': ' + ((t.providers || []).join(', ') || '—')),
            h('div', { className: 'dti-field-hint' }, sct('hostToolRoles') + ': ' + ((t.roles || []).map(sourceRoleName).join('、') || '—')),
            t.error ? h('div', { className: 'dti-field-hint' }, t.error) : null);
        })
      ),
      detailNode === null ? null : h('div', { className: 'dti-src-scrim', onClick: closeDetail }),
      detailNode
    );
  }
