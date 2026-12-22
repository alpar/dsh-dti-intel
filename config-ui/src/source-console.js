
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
      noRecord: '尚无记录', probeNone: '无自动检索通道：这个渠道只作覆盖清单，用 web_fetch 抓取下面配置的入口页正文。不要把它当检索源调用。',
      probeEntryOnly: '这个渠道没有可调用的检索接口，检测方式是入口页清单自检：本地校验地址合法性，不发网络请求。采集端用 web_fetch 抓下面配置的入口页正文，不要把它当检索源调用。',
      probeLogEmptyManual: '还没有检测过。点上面的「立即检测」按入口页清单判定状态，不需要联网。',
      recordsEmptyManual: '这个渠道按设计不会被检索调用，所以没有调用记录；它是否可用看上面的入口页清单。',
      accessManual: '仅 web_fetch 取证',
      entryTitle: '入口页（web_fetch 取证）', entryHint: '这些地址由采集端用 web_fetch 抓正文，不参与关键词检索；最多 20 条，必须是 http(s) 地址。',
      entryAdd: '添加', entryPlaceholder: 'https://', entryRemove: '删除', entrySave: '保存入口页', entrySaved: '入口页已保存', entryEmpty: '还没有配置入口页，采集端将无页可抓。', entryInvalid: '请填写完整的 http(s) 地址。',
      entryCount: '个入口页', entryReady: '清单就绪', entryUnit: '条', entryLimit: '上限 20 条',
      entryStatLabel: '入口页',
      entryStatusOk: '有正文', entryStatusEmpty: '无正文', entryStatusFail: '取数失败', entryStatusPending: '未检测',
      entryFetchNow: '全部检测', entryFetched: '取数结果', entryChars: '字', entryNoFetch: '还没有取数结果',
      entryRealProbe: '检测会真实请求每个入口页，只有取到正文才算通过。单页应用（Vue 站）的 HTML 里没有正文，会被判为「无正文」。',
      entryColSite: '网站', entryColUrl: '地址', entryColState: '取数状态', entryColAt: '最近检测',
      entryExists: '这个地址已经在清单里。', entryLimitHit: '最多 20 条入口页。',
      probeDone: '检测完成', probeRunning: '检测中', probeAttempts: '尝试', probeErrCode: '错误码',
      entryModeRender: '渲染', entryModeRenderTip: '该站是单页应用，HTTP 取不到正文，已用无头浏览器渲染后取数',
      entryTimeoutHint: '每个入口页最多等待 30 秒，网络类失败自动重试，最多 4 次。',
      entryHow: '检测方式：清单自检（本地校验地址合法性，不发网络请求）。空清单判故障，有非法地址判降级。',
      entrySavedCount: '待保存', entryTip: '入口页是这张清单的全部内容：新增渠道只需在这里加一条地址，不用改代码。',
      noCreds: '此源无需凭据。', creds: '凭据', configured: '已配置', notConfigured: '未配置',
      save: '保存', clear: '清除', roleTitle: '可用子智能体',
      roleHint: '可选角色 = 每源 grantableRoles 授权上限 ∩ 工具白名单。只有勾选的角色能用；未勾选记 skip。改完下一次调用生效。',
      probeTitle: '检测', probe: '立即检测', recover: '手动恢复', probeLog: '检测记录', records: '使用记录（source_health）',
      desc: '说明', channel: '渠道', need: '所需能力', aliases: '归并别名', successRate: '成功率',
      howTitle: '状态怎么判定？', how: '已停用：总开关关闭。故障：<50% 或最近检测失败。降级：50–80% 或最近失败。正常：≥80% 且最近成功。skip 不计入成功率分母。仅 web_fetch 取证的渠道按入口页清单判定：清单为空记故障，含非法地址记降级，全部合法记正常。',
      credHint: '密钥经 DSH 凭据库加密存储，只写不回读；配置保存在宿主凭据中心，删除 dsh-free-search 前在这里完成搜索 token 配置。',
      saving: '保存中…', saved: '已保存', clickProbe: '检测完成', opFailed: '操作失败',
      groupLabel: '用途', groupAll: '全部用途', groupNews: '新闻通用', groupTender: '招投标', groupPatent: '专利',
      stateLabel: '状态',
      recordsTime: '时间', recordsResult: '结果', recordsCount: '条数', recordsNote: '说明',
      sourceEnabled: '已启用', sourceDisabled: '已停用，设置已保留',
      probeAllSummary: '已检测 {total} 个可检测源 · {ok} 成功 · {fail} 失败', probeAllSkipped: ' · 另有 {skipped} 个未检测（无直连检测方式）',
      recoveredNotice: '已手动恢复并重新检测',
      roleGranted: '已给 {role}（下一次调用生效）', roleRevoked: '已收回 {role}（下一次调用生效）',
      disableSource: '停用 {name}', enableSource: '启用 {name}',
      closeLabel: '关闭', newCredential: '新的 {ref}', listSep: '、'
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
      noRecord: 'No records yet', probeNone: 'No automated channel: this source is a coverage note, fetched with web_fetch from the entry pages configured below. Do not call it as a search source.',
      probeEntryOnly: 'This channel has no callable search endpoint, so it is checked by an entry-list self-test (local URL validity, no network request). The collector fetches the entry pages below with web_fetch; do not call it as a search source.',
      probeLogEmptyManual: 'Not checked yet. Use "Probe now" above to judge it from the entry list; no network is needed.',
      recordsEmptyManual: 'This channel is never called for search by design, so it has no call records; whether it works is the entry list above.',
      accessManual: 'web_fetch only',
      entryTitle: 'Entry pages (web_fetch)', entryHint: 'The collector fetches these with web_fetch; they are not used for keyword search. Up to 20 http(s) URLs.',
      entryAdd: 'Add', entryPlaceholder: 'https://', entryRemove: 'Remove', entrySave: 'Save entry pages', entrySaved: 'Entry pages saved', entryEmpty: 'No entry pages yet, so there is nothing to fetch.', entryInvalid: 'Enter a full http(s) URL.',
      entryCount: 'entry pages', entryReady: 'List ready', entryUnit: 'items', entryLimit: 'up to 20',
      entryStatLabel: 'Entries',
      entryStatusOk: 'Has text', entryStatusEmpty: 'No text', entryStatusFail: 'Fetch failed', entryStatusPending: 'Untested',
      entryFetchNow: 'Check all', entryFetched: 'Fetch result', entryChars: 'chars', entryNoFetch: 'No fetch result yet',
      entryRealProbe: 'A check requests every entry page for real; only a page that returns text passes. A Vue single-page app has no text in its HTML and is reported as "No text".',
      entryColSite: 'Site', entryColUrl: 'Address', entryColState: 'Fetch state', entryColAt: 'Last checked',
      entryExists: 'That address is already in the list.', entryLimitHit: 'At most 20 entry pages.',
      probeDone: 'Check finished', probeRunning: 'Checking', probeAttempts: 'attempts', probeErrCode: 'Error code',
      entryModeRender: 'rendered', entryModeRenderTip: 'Single-page app: HTTP returned no text, so a headless browser rendered it',
      entryTimeoutHint: 'Each page waits up to 30s; network failures retry automatically, up to 4 attempts.',
      entryHow: 'How it is checked: a local list check (URL validity, no network request). An empty list fails; an invalid address degrades it.',
      entrySavedCount: 'unsaved', entryTip: 'The entry pages are the whole channel: adding a portal is one address here, not a code change.',
      noCreds: 'This source needs no credentials.', creds: 'Credentials', configured: 'Configured', notConfigured: 'Not configured',
      save: 'Save', clear: 'Clear', roleTitle: 'Available agents',
      roleHint: 'Selectable roles = grantableRoles ∩ tool allowlist. Only checked roles may use the source; variations take effect on the next call.',
      probeTitle: 'Probe', probe: 'Probe now', recover: 'Recover', probeLog: 'Probe log', records: 'Usage (source_health)',
      desc: 'Description', channel: 'Channel', need: 'Need', aliases: 'Aliases', successRate: 'Success rate',
      howTitle: 'How is state decided?', how: 'Disabled: switch off. Failed: <50% or last probe failed. Degraded: 50–80% or latest failure. OK: ≥80% and latest success. skip is excluded. A web_fetch-only channel is judged by its entry list: empty fails, invalid addresses degrade, all valid is OK.',
      credHint: 'Secrets live in the encrypted DSH credential store (write-only); configure search tokens here before removing dsh-free-search.',
      saving: 'Saving…', saved: 'Saved', clickProbe: 'Probe finished', opFailed: 'Operation failed',
      groupLabel: 'Purpose', groupAll: 'All purposes', groupNews: 'News', groupTender: 'Tenders', groupPatent: 'Patents',
      stateLabel: 'State',
      recordsTime: 'Time', recordsResult: 'Result', recordsCount: 'Count', recordsNote: 'Note',
      sourceEnabled: 'enabled', sourceDisabled: 'disabled; settings kept',
      probeAllSummary: 'Checked {total} probeable sources · {ok} ok · {fail} failed', probeAllSkipped: ' · {skipped} more untested (no direct probe)',
      recoveredNotice: 'Recovered and re-checked',
      roleGranted: 'Granted {role} (takes effect on the next call)', roleRevoked: 'Revoked {role} (takes effect on the next call)',
      disableSource: 'Disable {name}', enableSource: 'Enable {name}',
      closeLabel: 'Close', newCredential: 'New {ref}', listSep: ', '
    }
  };
  const SOURCE_TONE_COPY = { ok: 'ok', degraded: 'degradedTone', fail: 'fail', off: 'offTone', unknown: 'unknown' };
  const SOURCE_KIND_COPY = { search: '搜索', news: '新闻', code: '代码', paper: '论文', social: '社媒', feed: '订阅', data: '数据', tender: '招投标', patent: '专利' };
  // Error codes are precise but not readable, so the row shows a short label and
  // keeps the raw code in the tooltip.
  const SOURCE_ERR_COPY = {
    empty: ['无正文', 'empty'],
    network: ['网络', 'network'],
    timeout: ['超时', 'timeout'],
    blocked: ['被拦截', 'blocked'],
    auth: ['需授权', 'auth'],
    rate_limited: ['限流', 'rate_limited'],
    not_found: ['地址不存在', 'not_found'],
    bad_response: ['响应异常', 'bad_response'],
    config: ['地址无效', 'config'],
    unknown: ['未知', 'unknown']
  };
  function sourceErrLabel(code) {
    const x = SOURCE_ERR_COPY[code];
    return x === undefined ? String(code) : x[0];
  }
  const SOURCE_ROLE_NAMES = {
    'dti-collector-cn': ['中文采集', 'CN'], 'dti-collector-en': ['英文采集', 'EN'], 'dti-verifier': ['验收', 'V']
  };
  function sct(key, vars) {
    const t = SOURCE_COPY[currentLocale] || SOURCE_COPY.zh;
    const text = Object.prototype.hasOwnProperty.call(t, key) ? t[key] : SOURCE_COPY.zh[key];
    if (!vars || typeof text !== 'string') return text;
    return text.replace(/\{(\w+)\}/g, function (whole, name) {
      return vars[name] === undefined || vars[name] === null ? whole : String(vars[name]);
    });
  }
  function sourceRoleName(role) { const x = SOURCE_ROLE_NAMES[role]; return x === undefined ? role : x[0]; }
  function sourceRoleShort(role) { const x = SOURCE_ROLE_NAMES[role]; return x === undefined ? '?' : x[1]; }
  function sourceToneLabel(tone) { return sct(SOURCE_TONE_COPY[tone] || 'unknown'); }

  function ensureSourceConsoleStyle() {
    if (typeof document === 'undefined' || document.getElementById('dti-source-console-style')) return;
    const style = document.createElement('style');
    style.id = 'dti-source-console-style';
    style.textContent = [
      '.dti-src-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:9px 11px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-bg-module-platform);margin-bottom:10px}',
      '.dti-src-toolbar-right{display:inline-flex;align-items:center;gap:10px;flex-wrap:wrap}',
      '.dti-src-filters{display:flex;gap:4px;flex-wrap:wrap;align-items:center}',
      // Segmented control: the selected item is the only one with weight, colour
      // and a shadow, so "what am I filtering by" reads at a glance. Unselected
      // items stay quiet rather than looking equally chosen.
      '.dti-src-seg{display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:8px;background:var(--dsw-alias-bg-module-platform);border:0.5px solid var(--dsw-alias-border-l2)}',
      '.dti-src-seg .dti-btn{height:24px;padding:0 9px;border:0;background:transparent;color:var(--dsw-alias-label-secondary);opacity:.72;font-size:11.5px;border-radius:6px;transition:background .12s,color .12s,opacity .12s}',
      '.dti-src-seg .dti-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}',
      '.dti-src-seg .dti-btn.is-on{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);opacity:1;font-weight:600;box-shadow:0 1px 3px rgba(20,30,50,.12)}',
      '.dti-src-seg .dti-btn.is-on:hover{background:var(--dsw-alias-bg-base)}',
      '.dti-src-seg-count{display:inline-block;margin-left:5px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);font-size:10.5px;line-height:15px;font-variant-numeric:tabular-nums}',
      '.dti-src-seg .dti-btn.is-on .dti-src-seg-count{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 14%,transparent);color:var(--dsw-alias-state-business-primary)}',
      '.dti-src-seg-label{font-size:11px;color:var(--dsw-alias-label-tertiary);margin-right:2px}',
      '.dti-src-list{border-top:0.5px solid var(--dsw-alias-border-l2);padding:2px 0}',
      '.dti-src-row{display:grid;grid-template-columns:8px minmax(0,1fr) auto auto;align-items:center;column-gap:10px;padding:9px 8px;margin:1px 0;border-radius:7px;border-bottom:0.5px solid var(--dsw-alias-border-l2);cursor:pointer;transition:background .12s}',
      '.dti-src-row:last-child{border-bottom:0}',
      '.dti-src-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.dti-src-row:active{background:var(--dsw-alias-interactive-bg-active)}',
      '.dti-src-row:focus-visible{outline:2px solid var(--dsw-alias-border-focus);outline-offset:2px}',
      '.dti-src-main{min-width:0}',
      '.dti-src-name{font-size:13px;font-weight:600;line-height:19px;letter-spacing:.1px}',
      '.dti-src-name .dti-cat,.dti-src-name .dti-src-kind{margin-left:6px}',
      '.dti-src-kind{font-size:10.5px;color:var(--dsw-alias-label-tertiary);border:0.5px solid var(--dsw-alias-border-l2);border-radius:4px;padding:0 4px;line-height:16px}',
      '.dti-src-sub{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.dti-src-empty{padding:24px 0;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:12px}',
      '.dti-role-pills{display:inline-flex;align-items:center;gap:0}',
      '.dti-role-pill{display:inline-flex;align-items:center;height:17px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;background:var(--dsw-alias-bg-module-platform);margin-left:-4px;position:relative}',
      '.dti-role-pill:first-child{margin-left:0}',
      '.dti-role-pill[data-tip]::after{content:attr(data-tip);position:absolute;left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);background:var(--dsw-alias-tooltip-bg);color:var(--dsw-alias-tooltip-label);font-size:11.5px;line-height:1.4;padding:3px 8px;border-radius:6px;white-space:nowrap;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .12s;z-index:30}',
      '.dti-role-pill[data-tip]:hover::after{opacity:1;visibility:visible}',
      '.dti-role-pill-more{background:var(--dsw-alias-bg-module-platform)}',
      '.dti-role-pill-none{opacity:.5}',
      '.dti-src-row.is-off .dti-src-name,.dti-src-row.is-off .dti-src-sub{opacity:.55}',
      '.dti-cat{display:inline-flex;align-items:center;height:17px;padding:0 6px;border-radius:999px;font-size:10.5px;font-weight:500;background:color-mix(in srgb,var(--cat-text,#2f6fd0) 12%,transparent);color:var(--cat-text,#2f6fd0)}',
      '.dti-cat-st-ok{--cat-text:var(--dsw-alias-state-success-primary)}',
      '.dti-cat-st-degraded{--cat-text:var(--dsw-alias-state-warn-label)}',
      '.dti-cat-st-fail{--cat-text:var(--dsw-alias-state-error-primary)}',
      '.dti-cat-st-off,.dti-cat-st-unknown{--cat-text:var(--dsw-alias-label-tertiary)}',
      '.dti-src-switch{width:32px;height:18px;border-radius:99px;border:0;background:var(--dsw-alias-border-l3);position:relative;cursor:pointer;padding:0;flex:none}',
      '.dti-src-switch span{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground);box-shadow:0 1px 2px rgba(0,0,0,.18);transition:left .12s}',
      '.dti-src-switch[aria-checked=\"true\"]{background:var(--dsw-alias-state-success-primary)}',
      '.dti-src-switch[aria-checked=\"true\"] span{left:16px}',
      '.dti-src-legend{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}',
      '.dti-src-legend summary{cursor:pointer}',
      '.dti-src-legend ul{margin:6px 0 0;padding-left:18px}',
      '.dti-src-scrim{position:fixed;inset:0;background:var(--dsw-alias-bg-mask-1);z-index:90}',
      '.dti-src-drawer{position:fixed;top:0;right:0;bottom:0;width:min(560px,100vw);background:var(--dsw-alias-bg-base);z-index:100;box-shadow:-8px 0 30px rgba(20,30,50,.12);overflow:auto}',
      '.dti-src-drawer-head{position:sticky;top:0;background:var(--dsw-alias-bg-base);border-bottom:1px solid var(--dsw-alias-border-l2);padding:16px 22px 13px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;z-index:2}',
      '.dti-src-drawer-head h2{font-size:16px;margin:0;line-height:1.3}',
      '.dti-src-drawer-close{border:0;background:var(--dsw-alias-bg-module-platform);border-radius:6px;width:28px;height:28px;cursor:pointer;font-size:18px;line-height:1;color:var(--dsw-alias-label-secondary)}',
      '.dti-src-drawer-body{padding:14px 22px 40px}',
      '.dti-src-meta{display:grid;grid-template-columns:76px 1fr;gap:4px 12px;margin:0 0 14px;font-size:12px}',
      '.dti-src-meta dt{color:var(--dsw-alias-label-tertiary)}',
      '.dti-src-meta dd{margin:0;word-break:break-word}',
      '.dti-src-drawer h3{font-size:13px;font-weight:600;margin:20px 0 8px}',
      '.dti-src-role-checks{display:flex;flex-wrap:wrap;gap:6px}',
      '.dti-src-role-check{display:inline-flex;align-items:center;gap:5px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;padding:3px 8px;cursor:pointer;font-size:12px}',
      '.dti-src-role-check input{accent-color:var(--dsw-alias-state-business-primary);margin:0}',
      '.dti-src-role-check:has(input:checked){border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary)}',
      '.dti-src-probe-line{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--dsw-alias-bg-module-platform);border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;padding:7px 9px;font-size:12px}',
      '.dti-src-probe-log{list-style:none;margin:0;padding:0}',
      '.dti-src-probe-log li{display:flex;gap:8px;flex-wrap:wrap;padding:4px 0;border-bottom:0.5px solid var(--dsw-alias-border-l2);font-size:11.5px}',
      '.dti-src-table{width:100%;border-collapse:collapse;font-size:11.5px}',
      '.dti-src-table th{text-align:left;color:var(--dsw-alias-label-tertiary);font-weight:500;padding:4px 6px;border-bottom:0.5px solid var(--dsw-alias-border-l2);white-space:nowrap}',
      '.dti-src-table td{padding:4px 6px;border-bottom:0.5px solid var(--dsw-alias-border-l2);vertical-align:top}',
      '.dti-src-cred{border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;padding:8px 10px;background:var(--dsw-alias-bg-module-platform);margin-bottom:6px}',
      '.dti-src-cred-row{display:flex;gap:6px;align-items:center;margin-top:6px}',
      '.dti-src-cred input{flex:1;min-width:0;height:28px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;padding:0 8px;font-size:12px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}',
      '.dti-src-pill{font-size:10.5px;border-radius:4px;padding:0 5px;line-height:17px;white-space:nowrap}',
      '.dti-src-pill.ok{color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-tertiary)}',
      '.dti-src-pill.fail{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent)}',
      '.dti-src-pill.skip{color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-bg-module-platform)}',
      // Entry pages: a coverage list the operator edits, so it gets a summary
      // bar, numbered rows and a real editor instead of a bare ul.
      '.dti-src-entries{margin-top:4px}',
      '.dti-src-entry-card{border:0.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-base);overflow:hidden}',
      '.dti-src-entry-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;background:var(--dsw-alias-bg-module-platform);border-bottom:0.5px solid var(--dsw-alias-border-l2)}',
      '.dti-src-entry-count{font-size:12.5px;font-weight:600;line-height:18px}',
      '.dti-src-entry-note{font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-tertiary);margin-left:auto}',
      '.dti-src-entry-list{list-style:none;margin:0;padding:0;max-height:288px;overflow:auto}',
      '.dti-src-entry-row{display:grid;grid-template-columns:22px minmax(0,1fr) auto auto auto;align-items:center;column-gap:8px;padding:7px 12px;border-bottom:0.5px solid var(--dsw-alias-border-l2);font-size:11.5px}',
      '.dti-src-entry-meta{font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.dti-src-entry-row:last-child{border-bottom:0}',
      '.dti-src-entry-row:hover{background:var(--dsw-alias-interactive-bg-hover)}',
      '.dti-src-entry-idx{color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;text-align:right;font-size:10.5px}',
      '.dti-src-entry-body{min-width:0;display:flex;flex-direction:column;gap:1px}',
      '.dti-src-entry-host{font-size:12px;font-weight:500;line-height:16px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dti-src-entry-link{font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary);text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dti-src-entry-link:hover{color:var(--dsw-alias-state-business-primary);text-decoration:underline}',
      '.dti-src-entry-del{border:0;background:transparent;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:22px;padding:0 6px;border-radius:4px;cursor:pointer;flex:none}',
      '.dti-src-entry-del:hover{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent);color:var(--dsw-alias-state-error-primary)}',
      '.dti-src-entry-empty{padding:18px 12px;text-align:center;font-size:11.5px;color:var(--dsw-alias-label-tertiary)}',
      '.dti-src-entry-add{display:flex;gap:6px;align-items:center;padding:9px 12px;border-top:0.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-module-platform);flex-wrap:wrap}',
      '.dti-src-entry-add input{flex:1;min-width:180px;height:28px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:6px;padding:0 8px;font-size:12px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}',
      '.dti-src-entry-actions{display:flex;gap:6px;align-items:center;margin-left:auto}',
      '.dti-src-entry-tip{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);padding:0 12px 9px;background:var(--dsw-alias-bg-module-platform)}'
      + '\n' + '.dti-src-entry-progress{position:relative;height:22px;background:var(--dsw-alias-bg-module-platform);border-bottom:0.5px solid var(--dsw-alias-border-l2);overflow:hidden}'
      + '\n' + '.dti-src-entry-progress-bar{height:100%;background:linear-gradient(90deg,color-mix(in srgb,var(--dsw-alias-state-business-primary) 40%,transparent),var(--dsw-alias-state-business-primary));transition:width .3s}'
      + '\n' + '.dti-src-entry-progress-text{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:10.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}'
      + '\n' + '.dti-src-entry-notice{font-size:11.5px;line-height:17px;padding:6px 12px;background:var(--dsw-alias-state-success-tertiary);color:var(--dsw-alias-state-success-primary);border-top:0.5px solid var(--dsw-alias-border-l2)}'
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
    const [group, setGroup] = React.useState('all');
    const [openId, setOpenId] = React.useState(null);
    const [detail, setDetail] = React.useState(null);
    const [detailError, setDetailError] = React.useState('');
    const [busy, setBusy] = React.useState({});
    const [probeAllBusy, setProbeAllBusy] = React.useState(false);
    const [notice, setNotice] = React.useState('');
    const [credDraft, setCredDraft] = React.useState({});
    const [entryDraft, setEntryDraft] = React.useState([]);
    const [entryInput, setEntryInput] = React.useState('');
    // Outcome of the last entry-list write, shown inside the drawer.
    const [entryNotice, setEntryNotice] = React.useState('');

    const refresh = async function () {
      try { setSnap(await sourceApi('/sources')); setError(''); }
      catch (e) { setError(String((e && e.message) || e)); }
    };
    const loadDetail = async function (id) {
      try {
        const body = await sourceApi('/sources/detail?id=' + encodeURIComponent(id));
        setDetail(body);
        // The editor starts from what is stored, so reopening a channel never
        // shows another channel's list.
        const stored = body && body.settings && Array.isArray(body.settings.entryUrls) ? body.settings.entryUrls : [];
        setEntryDraft(stored.slice());
        setEntryInput('');
        setDetailError('');
      } catch (e) { setDetailError(String((e && e.message) || e)); }
    };
    /**
     * Write one entry list and show the outcome where the user is looking.
     *
     * Removing an address has to reach the server immediately: as a local draft
     * it only survived until the drawer closed, which read as "delete does
     * nothing". Feedback goes into the drawer through `entryNotice`, because the
     * console-level notice renders behind it and was never visible.
     */
    const commitEntries = async function (id, next) {
      setEntryDraft(next);
      setBusy(function (b) { return Object.assign({}, b, { [id]: true }); });
      try {
        await sourceApi('/sources/set', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, entryUrls: next }) });
        setEntryNotice(sct('entrySaved'));
        await refresh();
        await loadDetail(id);
      } catch (e) {
        setEntryNotice(sct('opFailed') + ': ' + String((e && e.message) || e));
      } finally {
        setBusy(function (b) { const n = Object.assign({}, b); delete n[id]; return n; });
      }
    };
    const addEntry = function (id) {
      const url = String(entryInput || '').trim();
      if (!/^https?:\/\/[^\s]+$/.test(url)) { setEntryNotice(sct('entryInvalid')); return; }
      if (entryDraft.indexOf(url) >= 0) { setEntryInput(''); setEntryNotice(sct('entryExists')); return; }
      if (entryDraft.length >= 20) { setEntryNotice(sct('entryLimitHit')); return; }
      setEntryInput('');
      void commitEntries(id, entryDraft.concat([url]));
    };
    const removeEntry = function (id, url) {
      void commitEntries(id, entryDraft.filter(function (x) { return x !== url; }));
    };
    const openDetail = function (id) {
      setOpenId(id); setDetail(null); setDetailError(''); setCredDraft({}); setNotice(''); setEntryNotice('');
      void loadDetail(id);
    };
    const closeDetail = function () { setOpenId(null); setDetail(null); setEntryNotice(''); };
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
        setNotice(row.name + ' ' + (enabled ? sct('sourceEnabled') : sct('sourceDisabled')));
        await refresh();
        if (openId === row.id) await loadDetail(row.id);
      } catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
      finally { setBusy(function (b) { const n = Object.assign({}, b); delete n[row.id]; return n; }); }
    };
    /**
     * Start a check and follow it by polling.
     *
     * A manual channel may spend thirty seconds per page with retries, so the
     * probe route answers immediately and the drawer polls the detail for
     * "done / total". Polling stops when the run reports it is no longer running
     * (or after a generous deadline) so a lost run cannot spin forever.
     */
    const probe = async function (id) {
      setBusy(function (b) { return Object.assign({}, b, { [id]: true }); });
      setEntryNotice('');
      try {
        const r = await sourceApi('/sources/probe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) });
        if (r.started === true) {
          const deadline = Date.now() + 6 * 60 * 1000;
          while (Date.now() < deadline) {
            await new Promise(function (resolve) { setTimeout(resolve, 700); });
            let body = null;
            try { body = await sourceApi('/sources/detail?id=' + encodeURIComponent(id)); } catch (_) { continue; }
            if (openId === id) setDetail(body);
            const run = body && body.entryRun ? body.entryRun : null;
            if (run === null || run.running !== true) {
              if (run !== null && run.error) setEntryNotice(sct('opFailed') + ': ' + run.error);
              else setEntryNotice(sct('probeDone'));
              break;
            }
          }
          await refresh();
          if (openId === id) await loadDetail(id);
        } else {
          setNotice(sct('clickProbe') + ': ' + (r.probe && r.probe.ok ? 'ok' : ((r.probe && r.probe.kind) || 'fail')));
          await refresh();
          if (openId === id) await loadDetail(id);
        }
      } catch (e) { setEntryNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
      finally { setBusy(function (b) { const n = Object.assign({}, b); delete n[id]; return n; }); }
    };
    const probeAll = async function () {
      setProbeAllBusy(true); setNotice('');
      try { const r = await sourceApi('/sources/probe-all', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); setNotice(sct('probeAllSummary', { total: r.summary.total, ok: r.summary.ok, fail: r.summary.fail }) + (r.summary.skipped ? sct('probeAllSkipped', { skipped: r.summary.skipped }) : '')); await refresh(); if (openId) await loadDetail(openId); }
      catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
      finally { setProbeAllBusy(false); }
    };
    const recover = async function (id) {
      setBusy(function (b) { return Object.assign({}, b, { [id]: true }); });
      try { await sourceApi('/sources/recover', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }); setNotice(sct('recoveredNotice')); await refresh(); if (openId === id) await loadDetail(id); }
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
      try { await sourceApi('/sources/roles', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, roles }) }); await refresh(); await loadDetail(id); setNotice(sct(checked ? 'roleGranted' : 'roleRevoked', { role: sourceRoleName(role) })); }
      catch (e) { setNotice(sct('opFailed') + ': ' + String((e && e.message) || e)); }
    };

    if (snap === null) return h('div', { className: 'dti-block' }, h('p', { className: 'dti-field-hint' }, error ? sct('loadFailed') + ': ' + error : sct('loading')));
    const rows = Array.isArray(snap.rows) ? snap.rows : [];
    const counts = snap.counts || { all: rows.length, bad: 0, degraded: 0, off: 0, news: 0, tender: 0, patent: 0 };
    // Two independent axes: what the source is for, and how healthy it is.
    // Composing them keeps either one usable without the other.
    const shown = rows.filter(function (r) {
      if (group !== 'all' && String(r.group || '') !== group) return false;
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
      if (list.length > 3) nodes.push(h('span', { key: 'more', className: 'dti-role-pill dti-role-pill-more', title: list.slice(3).map(sourceRoleName).join(sct('listSep')) }, '+' + (list.length - 3)));
      return h('span', { className: 'dti-role-pills', title: list.map(sourceRoleName).join(sct('listSep')) }, nodes);
    }

    function lastText(r) {
      if (!r.last) return sct('noRecord');
      const st = r.last.status === 'ok' ? sct('success') : (r.last.status === 'skip' ? sct('skip') : sct('failed'));
      return st + ' ' + r.last.at + ' · ' + (r.last.note || '—');
    }

    const rowViews = shown.map(function (r) {
      // A manual channel has no calls to average, so a "0 success / 0 failed"
      // line says nothing. Its state comes from the entry list it lives on.
      const sub = r.access === 'manual'
        ? (function () {
            const list = Array.isArray(r.entries) ? r.entries : [];
            if (list.length === 0) return sct('entryNoFetch');
            const ok = list.filter(function (x) { return x.status === 'ok'; }).length;
            const empty = list.filter(function (x) { return x.status === 'empty'; }).length;
            const fail = list.filter(function (x) { return x.status === 'fail'; }).length;
            const pending = list.filter(function (x) { return x.status === 'pending'; }).length;
            const parts = [ok + '/' + list.length + ' ' + sct('entryStatusOk')];
            if (empty > 0) parts.push(empty + ' ' + sct('entryStatusEmpty'));
            if (fail > 0) parts.push(fail + ' ' + sct('entryStatusFail'));
            if (pending > 0) parts.push(pending + ' ' + sct('entryStatusPending'));
            return sct('entryTitle') + ' · ' + parts.join(' · ');
          })()
        : sct('window') + ' · ' + (r.rate === null ? '—' : r.rate + '%') + ' · ' + (r.stats ? r.stats.ok : 0) + ' ' + sct('success') + ' · ' + (r.stats ? r.stats.fail : 0) + ' ' + sct('failed') + ' · ' + (r.stats ? r.stats.skip : 0) + ' ' + sct('skip') + ' · ' + lastText(r);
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
            h('span', { className: 'dti-src-kind' }, SOURCE_KIND_COPY[r.kind] || r.kind),
            // Say how this row is read: a manual channel takes the same switch
            // and role grants, but its notices arrive through web_fetch.
            r.access === 'manual' ? h('span', { className: 'dti-src-kind', title: sct('probeNone') }, sct('accessManual')) : null),
          h('div', { className: 'dti-src-sub', title: sub }, sub)),
        rowPills(r),
        h('button', {
          type: 'button', className: 'dti-src-switch', role: 'switch', 'aria-checked': r.enabled ? 'true' : 'false',
          'aria-label': sct(r.enabled ? 'disableSource' : 'enableSource', { name: r.name }), disabled: busy[r.id] === true,
          onClick: function (e) { e.stopPropagation(); void toggle(r, !r.enabled); }
        }, h('span', { 'aria-hidden': 'true' }))
      );
    });

    // The count rides in its own badge so the label stays scannable and the
    // selected item can tint both together.
    function segButton(active, key, label, count, onPick) {
      return h('button', {
        key, type: 'button', className: 'dti-btn' + (active ? ' is-on' : ''),
        'aria-pressed': active ? 'true' : 'false', 'data-key': key,
        onClick: function () { onPick(key); }
      }, label, h('span', { className: 'dti-src-seg-count' }, String(count)));
    }
    function filterButton(key, label, count) {
      return segButton(filter === key, key, label, count, setFilter);
    }
    function groupButton(key, label, count) {
      return segButton(group === key, key, label, count, setGroup);
    }

    const detailNode = (function () {
      if (openId === null) return null;
      if (detail === null) return h('aside', { className: 'dti-src-drawer' }, h('div', { className: 'dti-src-drawer-body' }, h('p', { className: 'dti-field-hint' }, detailError || sct('loading'))), h('button', { type: 'button', className: 'dti-src-drawer-close', onClick: closeDetail, 'aria-label': sct('closeLabel') }, '×'));
      const s = detail.source; const st = detail.state; const lastProbe = detail.probe;
      const tread = current ? current.tone : 'unknown';
      const credentialRows = Array.isArray(detail.credentials) ? detail.credentials : [];
      const roleList = Array.isArray(s.grantableRoles) ? s.grantableRoles : [];
      const roles = Array.isArray(detail.settings.roles) ? detail.settings.roles : [];
      return h('aside', { className: 'dti-src-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': s.name },
        h('div', { className: 'dti-src-drawer-head' },
          h('div', null,
            h('div', { className: 'dti-cat dti-cat-st-' + tread }, sourceToneLabel(tread)),
            h('h2', null, s.name)),
          h('button', { type: 'button', className: 'dti-src-drawer-close', onClick: closeDetail, 'aria-label': sct('closeLabel') }, '×')),
        h('div', { className: 'dti-src-drawer-body' },
          h('p', { className: 'dti-field-hint' }, s.description),
          h('dl', { className: 'dti-src-meta' },
            h('dt', null, sct('channel')), h('dd', null, s.adapter ? s.adapter.ref : '—'),
            h('dt', null, sct('need')), h('dd', null, s.need),
            h('dt', null, sct('aliases')), h('dd', null, (s.aliases || []).join(sct('listSep'))),
            // A manual channel is never called, so a success rate would always
            // read "— · 0 success": show the list it is judged by instead.
            s.access === 'manual'
              ? [h('dt', { key: 'et' }, sct('entryStatLabel')),
                 h('dd', { key: 'ed' }, (function () {
                   const list = Array.isArray(detail.entries) ? detail.entries : [];
                   if (list.length === 0) return sct('entryNoFetch');
                   const ok = list.filter(function (x) { return x.status === 'ok'; }).length;
                   return ok + '/' + list.length + ' ' + sct('entryStatusOk') + (detail.entriesAt ? ' · ' + detail.entriesAt : '');
                 })())]
              : [h('dt', { key: 'rt' }, sct('successRate')),
                 h('dd', { key: 'rd' }, (detail.stats.rate === null ? '—' : detail.stats.rate + '%') + ' · ' + detail.stats.ok + ' ' + sct('success') + ' / ' + detail.stats.fail + ' ' + sct('failed') + ' / ' + detail.stats.skip + ' ' + sct('skip'))]),
          h('h3', null, sct('creds')), credentialRows.length === 0 ? h('p', { className: 'dti-field-hint' }, sct('noCreds')) : credentialRows.map(function (c) {
            return h('div', { key: c.ref, className: 'dti-src-cred' },
              h('div', null, h('code', null, c.ref), ' ', h('span', { className: 'dti-src-pill ' + (c.configured ? 'ok' : 'skip') }, c.configured ? sct('configured') : sct('notConfigured')), c.mask ? h('span', { className: 'dti-field-hint' }, ' ' + c.mask) : null),
              h('div', { className: 'dti-src-cred-row' },
                h('input', { type: 'password', 'aria-label': sct('newCredential', { ref: c.ref }), placeholder: sct('newCredential', { ref: c.ref }), value: credDraft[c.ref] || '', onChange: function (e) { const v = e.target.value; setCredDraft(function (d) { const n = Object.assign({}, d); n[c.ref] = v; return n; }); } }),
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
          // Only channels without an adapter carry entry pages: they are the
          // list the collector hands to web_fetch instead of calling the source.
          s.access === 'manual' ? h('div', { className: 'dti-src-entries' },
            h('h3', null, sct('entryTitle')),
            h('p', { className: 'dti-field-hint' }, sct('entryHint')),
            h('div', { className: 'dti-src-entry-card' },
              (function () {
                const list = Array.isArray(detail.entries) ? detail.entries : [];
                const fetched = list.filter(function (x) { return x.status !== 'pending'; });
                const ok = list.filter(function (x) { return x.status === 'ok'; }).length;
                const empty = list.filter(function (x) { return x.status === 'empty'; }).length;
                const fail = list.filter(function (x) { return x.status === 'fail'; }).length;
                const pending = list.filter(function (x) { return x.status === 'pending'; }).length;
                const tone = ok === 0 ? (fetched.length === 0 ? 'unknown' : 'fail') : (ok === list.length ? 'ok' : 'degraded');
                const dirty = list.length !== entryDraft.length;
                // A long check reports itself in two places: a progress bar for
                // the whole run and a per-row code, so a failure names its cause
                // instead of only turning the row red.
                const run = detail.entryRun || null;
                const running = run !== null && run.running === true;
                const runTotal = run === null ? list.length : run.total;
                const runDone = run === null ? list.length : run.done;
                const pct = runTotal === 0 ? 0 : Math.round((runDone * 100) / runTotal);
                // While a check runs, the counts describe THAT run. Showing the
                // previous verdict next to a live 2/13 bar read as a contradiction.
                const liveOk = running ? run.ok : ok;
                const liveEmpty = running ? run.empty : empty;
                const liveFail = running ? run.fail : fail;
                return h('div', null,
                  h('div', { className: 'dti-src-entry-top' },
                    h('span', { className: 'dti-cat dti-cat-st-' + (running ? 'unknown' : tone) }, running ? sct('probeRunning') : sourceToneLabel(tone)),
                    h('span', { className: 'dti-src-entry-count' }, liveOk + '/' + list.length + ' ' + sct('entryStatusOk')),
                    h('span', { className: 'dti-field-hint' },
                      [liveEmpty > 0 ? liveEmpty + ' ' + sct('entryStatusEmpty') : '', liveFail > 0 ? liveFail + ' ' + sct('entryStatusFail') : '', (!running && pending > 0) ? pending + ' ' + sct('entryStatusPending') : ''].filter(function (x) { return x.length > 0; }).join(' · ')),
                    h('span', { className: 'dti-src-entry-note' },
                      sct('entryLimit') + (dirty ? ' · ' + sct('entrySavedCount') : '') + (detail.entriesAt ? ' · ' + detail.entriesAt : '')),
                    h('button', { type: 'button', className: 'dti-btn', disabled: busy[s.id] === true, onClick: function () { void probe(s.id); } }, busy[s.id] ? sct('probing') : sct('entryFetchNow'))),
                  running ? h('div', { className: 'dti-src-entry-progress', role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' },
                    h('div', { className: 'dti-src-entry-progress-bar', style: { width: pct + '%' } }),
                    h('span', { className: 'dti-src-entry-progress-text' }, sct('probeRunning') + ' ' + runDone + '/' + runTotal + ' · ' + pct + '%')) : null);
              })(),
              h('ul', { className: 'dti-src-entry-list', role: 'list' },
                entryDraft.length === 0
                  ? h('li', { className: 'dti-src-entry-empty' }, sct('entryEmpty'))
                  : entryDraft.map(function (url, idx) {
                      // During a run the live map holds freshly fetched rows; the
                      // stored list only catches up when the whole check ends.
                      const liveRun = detail.entryRun || null;
                      const liveMap = liveRun !== null && liveRun.running === true && liveRun.live ? liveRun.live : null;
                      const rowFromLive = liveMap !== null && liveMap[url] ? liveMap[url] : null;
                      const row = rowFromLive !== null
                        ? rowFromLive
                        : (Array.isArray(detail.entries) ? detail.entries : []).filter(function (x) { return x.url === url; })[0];
                      let host = url;
                      try { host = new URL(url).host; } catch (_) { host = url; }
                      const site = row && row.name ? row.name : host;
                      const status = row ? row.status : (liveMap !== null ? 'pending' : 'pending');
                      const tone = status === 'ok' ? 'ok' : (status === 'empty' ? 'degraded' : (status === 'fail' ? 'fail' : 'unknown'));
                      const label = status === 'ok' ? sct('entryStatusOk') : (status === 'empty' ? sct('entryStatusEmpty') : (status === 'fail' ? sct('entryStatusFail') : sct('entryStatusPending')));
                      return h('li', { key: url, className: 'dti-src-entry-row' },
                        h('span', { className: 'dti-src-entry-idx' }, String(idx + 1)),
                        h('div', { className: 'dti-src-entry-body' },
                          h('span', { className: 'dti-src-entry-host', title: url }, site),
                          h('a', { className: 'dti-src-entry-link', href: url, target: '_blank', rel: 'noreferrer', title: url }, url)),
                        h('span', { className: 'dti-cat dti-cat-st-' + tone, title: row ? (row.kind ? sct('probeErrCode') + ': ' + row.kind + ' · ' : '') + row.detail : sct('entryNoFetch') }, label),
                        h('span', { className: 'dti-src-entry-meta' },
                          row && row.status === 'ok' ? row.chars + ' ' + sct('entryChars') : '',
                          row && row.mode === 'render' ? ' · ' + sct('entryModeRender') : '',
                          row && row.status !== 'ok' && row.kind ? ' ' + sourceErrLabel(row.kind) : '',
                          row && row.attempts > 1 ? ' · ' + row.attempts + ' ' + sct('probeAttempts') : '',
                          row && row.at ? ' · ' + row.at.slice(5, 16).replace('T', ' ') : ''),
                        h('button', { type: 'button', className: 'dti-src-entry-del', title: sct('entryRemove'), 'aria-label': sct('entryRemove') + ' ' + site, disabled: busy[s.id] === true, onClick: function () { removeEntry(s.id, url); } }, sct('entryRemove')));
                    })),
              h('div', { className: 'dti-src-entry-add' },
                h('input', { type: 'url', className: 'dti-input', placeholder: sct('entryPlaceholder'), value: entryInput, onChange: function (e) { setEntryInput(e.target.value); }, onKeyDown: function (e) { if (e.key === 'Enter') { e.preventDefault(); addEntry(); } } }),
                h('div', { className: 'dti-src-entry-actions' },
                  h('button', { type: 'button', className: 'dti-btn', disabled: busy[s.id] === true, onClick: function () { addEntry(s.id); } }, sct('entryAdd')),
                  h('button', { type: 'button', className: 'dti-btn dti-btn-primary', disabled: busy[s.id] === true, onClick: function () { void commitEntries(s.id, entryDraft); } }, sct('entrySave')))),
              entryNotice ? h('p', { className: 'dti-src-entry-notice', role: 'status' }, entryNotice) : null,
              h('p', { className: 'dti-src-entry-tip' }, sct('entryTip'))),
            h('p', { className: 'dti-field-hint' }, sct('entryRealProbe'))) : null,
          h('h3', null, sct('probeTitle')),
          s.probe === null ? h('p', { className: 'dti-field-hint' }, sct('probeNone')) : h('div', null,
            // A manual channel's probe is the local entry-list check, so say
            // what it does rather than repeating "no automated channel".
            s.access === 'manual' ? h('p', { className: 'dti-field-hint' }, sct('probeEntryOnly')) : null,
            lastProbe ? h('div', { className: 'dti-src-probe-line' }, h('span', { className: 'dti-src-pill ' + (lastProbe.ok ? 'ok' : 'fail') }, lastProbe.ok ? sct('success') : sct('failed')), h('span', null, lastProbe.at + ' · ' + lastProbe.ms + 'ms'), h('span', null, lastProbe.detail)) : null,
            h('div', { className: 'dti-src-cred-row' },
              h('button', { type: 'button', className: 'dti-btn', disabled: busy[s.id] === true, onClick: function () { void probe(s.id); } }, busy[s.id] ? sct('probing') : sct('probe')),
              (tread === 'fail' || tread === 'degraded') ? h('button', { type: 'button', className: 'dti-btn', disabled: busy[s.id] === true, onClick: function () { void recover(s.id); } }, sct('recover')) : null)),
          h('h3', null, sct('probeLog')),
          (detail.probeLog || []).length === 0 && s.access === 'manual' ? h('p', { className: 'dti-field-hint' }, sct('probeLogEmptyManual')) : null,
          h('ul', { className: 'dti-src-probe-log' }, (detail.probeLog || []).length === 0 ? h('li', { className: 'dti-field-hint' }, sct('noRecord')) : detail.probeLog.map(function (p, i) { return h('li', { key: i }, h('span', { className: 'dti-src-pill ' + (p.ok ? 'ok' : 'fail') }, p.ok ? sct('success') : sct('failed')), h('span', null, p.at), h('span', null, p.ms + 'ms'), h('span', null, p.detail)); })),
          h('h3', null, sct('records')),
          (detail.records || []).length === 0 && s.access === 'manual' ? h('p', { className: 'dti-field-hint' }, sct('recordsEmptyManual')) : null,
          h('table', { className: 'dti-src-table' }, h('thead', null, h('tr', null, h('th', null, sct('recordsTime')), h('th', null, sct('recordsResult')), h('th', null, sct('recordsCount')), h('th', null, sct('recordsNote')))), h('tbody', null, (detail.records || []).length === 0 ? h('tr', null, h('td', { colSpan: 4, className: 'dti-field-hint' }, sct('noRecord'))) : detail.records.map(function (rec, i) { return h('tr', { key: i }, h('td', null, rec.at), h('td', null, rec.status === 'ok' ? sct('success') : (rec.status === 'skip' ? sct('skip') : sct('failed'))), h('td', null, String(rec.count || 0)), h('td', null, rec.note || '—')); })))
        ));
    })();

    return h('div', null,
      h('div', { className: 'dti-block' },
        h('div', { className: 'dti-section-head' }, sct('title')),
        h('p', { className: 'dti-field-hint' }, sct('hint')),
        h('div', { className: 'dti-src-toolbar' },
          h('div', { className: 'dti-src-filters', role: 'group', 'aria-label': sct('groupLabel') },
            h('span', { className: 'dti-src-seg-label' }, sct('groupLabel')),
            h('div', { className: 'dti-src-seg' },
              groupButton('all', sct('groupAll'), counts.all),
              groupButton('news', sct('groupNews'), counts.news || 0),
              groupButton('tender', sct('groupTender'), counts.tender || 0),
              groupButton('patent', sct('groupPatent'), counts.patent || 0))),
          h('div', { className: 'dti-src-filters', role: 'group', 'aria-label': sct('stateLabel') },
            h('span', { className: 'dti-src-seg-label' }, sct('stateLabel')),
            h('div', { className: 'dti-src-seg' },
              filterButton('all', sct('all'), counts.all), filterButton('bad', sct('bad'), counts.bad), filterButton('degraded', sct('degraded'), counts.degraded), filterButton('off', sct('off'), counts.off))),
          h('span', { className: 'dti-src-toolbar-right' }, h('span', { className: 'dti-field-hint' }, sct('window')), h('button', { type: 'button', className: 'dti-btn', disabled: probeAllBusy, title: sct('probeAllHint'), onClick: function () { void probeAll(); } }, probeAllBusy ? sct('probing') : sct('probeAll')))),
        notice ? h('p', { className: 'dti-field-hint', role: 'status' }, notice) : null,
        h('div', { className: 'dti-src-list', role: 'list' }, shown.length === 0 ? h('div', { className: 'dti-src-empty' }, sct('empty')) : rowViews),
        h('details', { className: 'dti-src-legend' }, h('summary', null, sct('howTitle')), h('p', null, sct('how')))
      ),
      detailNode === null ? null : h('div', { className: 'dti-src-scrim', onClick: closeDetail }),
      detailNode
    );
  }
