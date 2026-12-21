/**
 * Monitor report HTML renderer — the v4 "DTi 画报 · 监控报告" series layout.
 *
 * This module owns presentation only: the parser and derived values live in
 * report-monitor-parse.ts. See that file for the Markdown contract.
 */
import { isoWeekToken } from '../../automation/reports/report-contract.js';
import { MONITOR_HTML_STYLE } from './report-monitor-style.js';
import { GROUP_META, amountOf, dateOnly, dateToken, deadlinesOf, escapeHtml, findLinks, groupsOf, inline, parseMonitorReport, patentCategory, plainText, qualityOf, shortDate, sourcePanelsOf, } from './report-monitor-parse.js';
function linkOf(entry) {
    const raw = entry.fields.link;
    if (raw !== undefined) {
        const found = findLinks(raw);
        if (found.length > 0)
            return found[0];
    }
    return entry.links[0];
}
function linkMarkup(entry) {
    const link = linkOf(entry);
    if (link === undefined)
        return '未载明';
    return '<a href="' + escapeHtml(link.href) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(link.label) + '</a>';
}
function amountMarkup(entry, groupKey) {
    const info = amountOf(entry);
    if (info === undefined)
        return '未载明';
    if (info.value === null)
        return '<strong>' + inline(info.raw) + '</strong>';
    const winner = groupKey === 'award' && entry.fields.winner !== undefined ? entry.fields.winner : '';
    const noteParts = [info.note, winner].filter(part => part.trim().length > 0);
    const note = noteParts.length > 0 ? '<em>' + inline(noteParts.join(' · ')) + '</em>' : '';
    return '<strong>' + escapeHtml(info.num) + '<small>' + escapeHtml(info.unit) + '</small></strong>' + note;
}
function dateCell(entry, groupKey, doc) {
    if (doc.isPatent) {
        const filing = shortDate(entry.fields.filing) || dateOnly(entry.fields.filing) || '未载明';
        const pub = shortDate(entry.fields.pubdate) || dateOnly(entry.fields.pubdate) || '未载明';
        return '<span><i>申请</i>' + escapeHtml(filing) + '</span><span><i>公开</i>' + escapeHtml(pub) + '</span>';
    }
    if (groupKey === 'award' || groupKey === 'mixed') {
        return '<span>' + escapeHtml(dateOnly(entry.fields.published) || '未载明') + '</span>';
    }
    if (groupKey === 'correction') {
        return '<span>' + escapeHtml(dateOnly(entry.fields.published) || '未载明') + '</span>';
    }
    const pub = dateOnly(entry.fields.published) || '未载明';
    const deadline = entry.fields.deadline !== undefined ? plainText(entry.fields.deadline) : '未载明';
    return '<span><i>发布</i>' + escapeHtml(pub) + '</span><span><i>截止</i>' + escapeHtml(deadline) + '</span>';
}
function sellerCell(entry) {
    const who = entry.fields.buyer ?? '';
    const where = entry.region || '';
    return '<span class="who">' + (who ? inline(who) : '未载明') + '</span><span class="where">' + (where ? inline(where) : '未载明') + '</span>';
}
function summaryOf(entry) {
    return entry.fields.summary !== undefined ? entry.fields.summary : entry.body;
}
function tableMarkup(group, doc) {
    const isPatent = doc.isPatent || group.key === 'patent';
    const isCorrection = group.key === 'correction';
    const headers = isPatent
        ? ['#', '公开号 / 专利名称', '申请人 / 发明人', '申请日', '公开日', '技术要点', '原文']
        : isCorrection
            ? ['#', '项目名称', '采购人 / 所在地', '更正 / 延期内容', '更正日期', '原文']
            : group.key === 'tender'
                ? ['#', '项目名称', '采购人 / 所在地', '预算 / 控制价', '发布 / 截止', '数字孪生相关建设内容', '原文']
                : ['#', '项目名称', '招标人 / 所在地', '中标金额', '公告日期', '数字孪生相关建设内容', '原文'];
    const widths = isPatent
        ? ['3%', '23%', '14%', '10%', '10%', '31%', '9%']
        : isCorrection
            ? ['3%', '29%', '14%', '34%', '11%', '9%']
            : ['3%', '24%', '13%', '13%', '11%', '27%', '9%'];
    const rows = [];
    for (let i = 0; i < group.entries.length; i += 1) {
        const entry = group.entries[i];
        const summary = summaryOf(entry);
        if (isPatent) {
            const filing = dateOnly(entry.fields.filing) || '未载明';
            const pubdate = dateOnly(entry.fields.pubdate) || '未载明';
            rows.push('<tr>' +
                '<td class="num" data-label="#">' + String(i + 1) + '</td>' +
                '<td class="cell-title" data-label="公开号 / 专利名称"><span class="proj-title">' + inline(entry.title) + '</span>' +
                (entry.code ? '<span class="proj-code">' + escapeHtml(entry.code) + '</span>' : '') + '</td>' +
                '<td data-label="申请人 / 发明人"><span class="who">' + (entry.fields.applicant !== undefined ? inline(entry.fields.applicant) : '未载明') + '</span>' +
                (entry.fields.inventor !== undefined ? '<span class="where">发明人 ' + inline(entry.fields.inventor) + '</span>' : '') + '</td>' +
                '<td class="dates" data-label="申请日"><span>' + escapeHtml(filing) + '</span></td>' +
                '<td class="dates" data-label="公开日"><span>' + escapeHtml(pubdate) + '</span></td>' +
                '<td class="summary" data-label="技术要点">' + (summary ? inline(summary) : '未载明') + '</td>' +
                '<td class="source" data-label="原文">' + linkMarkup(entry) + '</td>' +
                '</tr>');
            continue;
        }
        if (isCorrection) {
            rows.push('<tr>' +
                '<td class="num" data-label="#">' + String(i + 1) + '</td>' +
                '<td class="cell-title" data-label="项目名称"><span class="proj-title">' + inline(entry.title) + '</span>' +
                (entry.code ? '<span class="proj-code">' + escapeHtml(entry.code) + '</span>' : '') + '</td>' +
                '<td data-label="采购人 / 所在地">' + sellerCell(entry) + '</td>' +
                '<td class="summary" data-label="更正 / 延期内容">' + (summary ? inline(summary) : '未载明') + '</td>' +
                '<td class="dates" data-label="更正日期">' + dateCell(entry, group.key, doc) + '</td>' +
                '<td class="source" data-label="原文">' + linkMarkup(entry) + '</td>' +
                '</tr>');
            continue;
        }
        rows.push('<tr>' +
            '<td class="num" data-label="#">' + String(i + 1) + '</td>' +
            '<td class="cell-title" data-label="项目名称"><span class="proj-title">' + inline(entry.title) + '</span>' +
            (entry.code ? '<span class="proj-code">' + escapeHtml(entry.code) + '</span>' : '') + '</td>' +
            '<td data-label="' + (group.key === 'tender' ? '采购人 / 所在地' : '招标人 / 所在地') + '">' + sellerCell(entry) + '</td>' +
            '<td class="amt right" data-label="' + (group.key === 'tender' ? '预算 / 控制价' : '中标金额') + '">' + amountMarkup(entry, group.key) + '</td>' +
            '<td class="dates" data-label="' + (group.key === 'tender' ? '发布 / 截止' : '公告日期') + '">' + dateCell(entry, group.key, doc) + '</td>' +
            '<td class="summary" data-label="数字孪生相关建设内容">' + (summary ? inline(summary) : '未载明') + '</td>' +
            '<td class="source" data-label="原文">' + linkMarkup(entry) + '</td>' +
            '</tr>');
    }
    const colgroup = widths.map(w => '<col style="width:' + w + '">').join('');
    const head = headers.map(h => '<th>' + h + '</th>').join('');
    return '<div class="table-wrap"><table class="mr-table"><caption hidden>' + escapeHtml(group.heading) + '</caption>' +
        '<colgroup>' + colgroup + '</colgroup><thead><tr>' + head + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>';
}
const ICON = {
    chart: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="12.5" width="3.8" height="7.5" rx="1.6"/><rect x="10.1" y="7" width="3.8" height="13" rx="1.6"/><rect x="16.2" y="10" width="3.8" height="10" rx="1.6"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5.2" cy="7" r="1.8"/><rect x="9" y="5.3" width="11" height="3.4" rx="1.7"/><circle cx="5.2" cy="12" r="1.8"/><rect x="9" y="10.3" width="11" height="3.4" rx="1.7"/><circle cx="5.2" cy="17" r="1.8"/><rect x="9" y="15.3" width="11" height="3.4" rx="1.7"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3.2 1.9"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="10.6" cy="10.6" r="6.4"/><path d="M15.4 15.4L20 20"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5.6c0 4.4-2.9 7.8-7 9.4-4.1-1.6-7-5-7-9.4V6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/></svg>',
    emblem: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="7" cy="17" r="2.1" fill="currentColor" stroke="none"/><path d="M7 11.5a5.5 5.5 0 0 1 5.5 5.5M7 6a11 11 0 0 1 11 11"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6.2 6.8.7-5.1 4.6 1.4 6.7L12 17.3l-6 3.4 1.4-6.7L2.3 9.4l6.8-.7z"/></svg>',
};
const FOOT_DECOR = '<svg class="foot-decor" viewBox="0 0 720 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    '<defs><radialGradient id="footGlowT" cx=".78" cy=".16" r=".62"><stop offset="0" stop-color="#fff3c9" stop-opacity=".22"/><stop offset="1" stop-color="#fff3c9" stop-opacity="0"/></radialGradient></defs>' +
    '<rect width="720" height="320" fill="url(#footGlowT)"/>' +
    '<circle cx="588" cy="96" r="28" fill="#f6dc8a"/><circle cx="578" cy="90" r="24" fill="#2c3f73" opacity=".55"/>' +
    '<circle cx="588" cy="96" r="44" fill="none" stroke="rgba(246,220,138,.32)" stroke-width="1.2" stroke-dasharray="2 7"/>' +
    '<path d="M120 76l5 12 12 5 -12 5 -5 12 -5-12 -12-5 12-5z" fill="#f6dc8a" opacity=".9"/>' +
    '<path d="M500 150l4 10 10 4 -10 4 -4 10 -4-10 -10-4 10-4z" fill="#f6dc8a" opacity=".8"/>' +
    '<path d="M648 196l3.5 9 9 3.5 -9 3.5 -3.5 9 -3.5-9 -9-3.5 9-3.5z" fill="#f6dc8a" opacity=".75"/>' +
    '<circle cx="96" cy="172" r="12" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>' +
    '<circle cx="638" cy="150" r="8" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.3)" stroke-width="1.3"/>' +
    '<circle cx="540" cy="220" r="5" fill="rgba(255,255,255,.1)"/>' +
    '<path d="M0 262 Q120 236 240 260 T480 258 T720 262 L720 320 L0 320 Z" fill="#1c2750" opacity=".5"/>' +
    '<path d="M0 284 Q140 262 280 282 T560 280 T720 284 L720 320 L0 320 Z" fill="#182244" opacity=".55"/></svg>';
const FOOT_ART = '<svg viewBox="0 0 240 140">' +
    '<defs><radialGradient id="footArtT" cx=".72" cy=".24" r=".78"><stop offset="0" stop-color="#fff3c9" stop-opacity=".34"/><stop offset="1" stop-color="#fff3c9" stop-opacity="0"/></radialGradient></defs>' +
    '<circle cx="168" cy="54" r="58" fill="url(#footArtT)"/>' +
    '<circle cx="168" cy="54" r="44" fill="none" stroke="rgba(246,220,138,.34)" stroke-width="1.2" stroke-dasharray="2 7"/>' +
    '<circle cx="168" cy="54" r="26" fill="#f6dc8a"/><circle cx="158" cy="48" r="22" fill="#2c3f73" opacity=".62"/>' +
    '<path d="M46 30l4.5 11 11 4.5-11 4.5-4.5 11-4.5-11-11-4.5 11-4.5z" fill="#f6dc8a" opacity=".9"/>' +
    '<path d="M206 102l3 7.5 7.5 3-7.5 3-3 7.5-3-7.5-7.5-3 7.5-3z" fill="#f6dc8a" opacity=".75"/>' +
    '<path d="M104 84l2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4z" fill="#f6dc8a" opacity=".7"/>' +
    '<circle cx="72" cy="94" r="9" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.32)" stroke-width="1.3"/>' +
    '<circle cx="136" cy="22" r="3.5" fill="rgba(255,255,255,.28)"/><circle cx="220" cy="42" r="2.5" fill="rgba(255,255,255,.3)"/></svg>';
function secHead(icon, id, title, color, hint) {
    return '<div class="sec-head rv">' +
        '<span class="sec-icon" aria-hidden="true" style="--sec:' + color + '">' + icon + '</span>' +
        '<div class="sec-titles"><h2 id="' + id + '">' + escapeHtml(title) + '</h2></div>' +
        '<span class="sec-rule" aria-hidden="true" style="--sec:' + color + '"></span>' +
        '<span class="sec-hint">' + escapeHtml(hint) + '</span></div>';
}
function kvCell(kpiClass, dotClass, label, num, foot) {
    return '<div class="kpi ' + kpiClass + '"><span class="kpi-label"><i class="dot ' + dotClass + '" aria-hidden="true"></i>' + escapeHtml(label) + '</span>' +
        '<span class="kpi-num">' + escapeHtml(num) + '</span><span class="kpi-foot">' + escapeHtml(foot) + '</span></div>';
}
function pct(count, total) {
    return total > 0 ? String(Math.round(count * 100 / total)) + '%' : '0%';
}
function cleanTitle(raw) {
    return String(raw ?? '')
        .replace(/^\s*#+\s*/, '')
        .replace(/^[📰📊]\s*/u, '')
        .replace(/\s+\d{4}-\d{2}-\d{2}\s*$/, '')
        .trim();
}
/**
 * Render one monitor report. Always returns a complete HTML document.
 */
export function renderMonitorHtml(input = {}) {
    const markdown = String(input.markdown ?? '');
    const parsed = parseMonitorReport(markdown);
    const title = cleanTitle(input.title ?? parsed.rawTitle) || '监控报告';
    const dateFromInput = dateToken(input.date);
    const date = dateFromInput || dateToken(parsed.rawTitle) || dateToken(title);
    const issueRaw = String(input.issue ?? '').trim();
    const issue = /^\d+$/.test(issueRaw) ? issueRaw.padStart(3, '0') : issueRaw;
    const groups = groupsOf(parsed);
    const total = groups.reduce((sum, group) => sum + group.entries.length, 0);
    const isPatent = parsed.isPatent;
    const docTitle = date && !title.includes(date) ? title + ' · ' + date : title;
    let week = '';
    let dateParts;
    const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (dm !== null) {
        const y = Number(dm[1]);
        const m = Number(dm[2]);
        const d = Number(dm[3]);
        dateParts = { y, m, d };
        const weekToken = isoWeekToken(y, m, d);
        week = weekToken.split('-').pop() ?? '';
    }
    const issueFlag = issue.length > 0 ? '第 ' + issue + ' 期 · ' : '';
    const ribbon = issueFlag + title + (week ? ' · ' + week : '');
    // Preamble: scope / notice text travelled in leading blockquotes.
    let scope = '';
    let noticeText = '';
    for (const raw of parsed.preamble) {
        const line = raw.replace(/^>\s?/, '').trim();
        if (!line)
            continue;
        if (!scope && /(?:统计)?口径\s*[：:]/.test(line))
            scope = line.replace(/^.*?(?:统计)?口径\s*[：:]\s*/, '').trim();
        else if (!noticeText && /^(?:本期)?说明\s*[：:]/.test(line))
            noticeText = line.replace(/^(?:本期)?说明\s*[：:]\s*/, '').trim();
    }
    if (!scope) {
        scope = isPatent
            ? '按公开日（公告日）归入本期；同一专利族的多个公开号合并为一条并标注最早来源；法律状态与著录项目以官方公告原文为准。'
            : '以公告发布 / 更正日期判定归期；按「项目编号 + 原文链接」跨渠道去重；投标截止时间仅作参考，不作纳入依据。';
    }
    const overviewId = 'monitor-overview';
    // ---------- KPI band + distribution ----------
    let kpiMarkup = '';
    let distMarkup = '';
    let overviewLabel = '本期概览';
    let overviewHint = '';
    if (isPatent) {
        const counts = { app: 0, grant: 0, pct: 0, other: 0 };
        for (const group of groups)
            for (const entry of group.entries)
                counts[patentCategory(entry)] += 1;
        const types = [
            { key: 'app', label: '发明申请', foot: '申请公布（A 文档）', cls: 'kpi--patent', dot: 'dot--patent', color: '#2b3766' },
            { key: 'grant', label: '授权公告', foot: '授权（B 文档）', cls: 'kpi--award', dot: 'dot--award', color: '#2d7a78' },
            { key: 'pct', label: 'PCT 国际申请', foot: 'WIPO / PCT', cls: 'kpi--mixed', dot: 'dot--mixed', color: '#b8862f' },
        ];
        if (counts.other > 0)
            types.push({ key: 'other', label: '其他专利', foot: '其他公开 / 授权', cls: 'kpi--corr', dot: 'dot--corr', color: '#d8705a' });
        const km = ['<div class="kpi kpi--total"><span class="kpi-label">本期新公开 / 授权</span><span class="kpi-num">' + total + '<small>件</small></span><span class="kpi-foot">' + (groups.reduce((s, g) => s + g.entries.length, 0) ? '来自本期报告条目' : '本期暂无条目') + '</span></div>'];
        for (const type of types)
            km.push(kvCell(type.cls, type.dot, type.label, String(counts[type.key]), type.foot));
        kpiMarkup = '<div class="kpis kpis--four">' + km.join('') + '</div>';
        const dist = types.filter(type => counts[type.key] > 0)
            .map(type => '<i style="flex:' + counts[type.key] + ';--c:' + type.color + '">' + pct(counts[type.key], total) + '</i>').join('');
        const aria = dist
            ? types.filter(type => counts[type.key] > 0).map(type => type.label + ' ' + counts[type.key] + ' 件 ' + pct(counts[type.key], total)).join('，')
            : '暂无条目';
        distMarkup = '<div class="dist" role="img" aria-label="公开类型构成：' + escapeHtml(aria) + '"><span class="dist-label">公开类型构成</span><div class="dist-bar" aria-hidden="true">' + dist + '</div><span class="dist-total">共 ' + total + ' 件</span></div>';
        overviewLabel = '本期概览';
        overviewHint = '按公开类型 · 共 ' + total + ' 件';
    }
    else {
        const present = groups.filter(group => group.entries.length > 0);
        const km = ['<div class="kpi kpi--total"><span class="kpi-label">本期纳入</span><span class="kpi-num">' + total + '<small>条</small></span><span class="kpi-foot">' + present.length + ' 个分组</span></div>'];
        for (const group of present) {
            const meta = GROUP_META[group.key];
            km.push(kvCell(meta.kpiClass, meta.dotClass, meta.label, String(group.entries.length), meta.foot));
        }
        kpiMarkup = '<div class="kpis" style="grid-template-columns:1.35fr repeat(' + Math.max(1, present.length) + ',minmax(0,1fr))">' + km.join('') + '</div>';
        const dist = present.map(group => '<i style="flex:' + group.entries.length + ';--c:' + GROUP_META[group.key].color + '">' + pct(group.entries.length, total) + '</i>').join('');
        const aria = present.length > 0 ? present.map(group => GROUP_META[group.key].label + ' ' + group.entries.length + ' 条 ' + pct(group.entries.length, total)).join('，') : '暂无条目';
        distMarkup = '<div class="dist" role="img" aria-label="类型构成：' + escapeHtml(aria) + '"><span class="dist-label">类型构成</span><div class="dist-bar" aria-hidden="true">' + dist + '</div><span class="dist-total">共 ' + total + ' 条</span></div>';
        overviewLabel = '本周结果概览';
        overviewHint = '按公告类型 · 共 ' + total + ' 条';
    }
    // TOP 3 by parsed CNY amount (only tender flow shows this block).
    let top3Markup = '';
    if (!isPatent) {
        const ranked = groups.flatMap(group => group.entries.map(entry => ({ entry, group })))
            .map(item => ({ ...item, amount: amountOf(item.entry) }))
            .filter(item => item.amount !== undefined && item.amount.value !== null && item.amount.value > 0)
            .sort((a, b) => (b.amount.value - a.amount.value))
            .slice(0, 3);
        if (ranked.length > 0) {
            const max = ranked[0].amount.value ?? 1;
            const rows = ranked.map((item, i) => {
                const amount = item.amount;
                const note = item.entry.fields.winner ?? (amount.note || GROUP_META[item.group.key].label);
                const bar = Math.max(2, Math.round((amount.value ?? 0) / max * 1000) / 10);
                return '<li><div class="t3-top"><span class="t3-rank">' + String(i + 1).padStart(2, '0') + '</span>' +
                    '<span class="t3-amt">' + escapeHtml(amount.num) + '<small>' + escapeHtml(amount.unit) + '</small></span></div>' +
                    '<p class="t3-proj">' + inline(item.entry.title) + '</p>' +
                    '<p class="t3-note">' + inline(note) + '</p>' +
                    '<div class="t3-bar"><i style="width:' + bar + '%"></i></div></li>';
            }).join('');
            top3Markup = '<div class="top3 rv"><div class="t3-head"><span class="t3-label">金额 TOP 3</span><span class="t3-sub">按单项金额排列 · 仅作阅读参考</span></div><ol class="t3-list">' + rows + '</ol></div>';
        }
    }
    // ---------- status strip ----------
    let statusMarkup = '';
    if (dateParts !== undefined) {
        const { y, m, d } = dateParts;
        const end = Date.UTC(y, m - 1, d);
        const ticks = [];
        for (let offset = 6; offset >= 0; offset -= 1) {
            const dayMs = end - offset * 86_400_000;
            const dt = new Date(dayMs);
            ticks.push('<span class="tick"><b>' + '日一二三四五六'[dt.getUTCDay()] + '</b><i></i><em>' + String(dt.getUTCDate()) + '</em></span>');
        }
        const startDate = new Date(end - 6 * 86_400_000).toISOString().slice(0, 10);
        const endDate = new Date(end).toISOString().slice(0, 10);
        const weekday = '日一二三四五六'[new Date(end).getUTCDay()];
        const tickLabel = isPatent ? '公开日窗口' : '监控窗口';
        const sub1 = isPatent ? '连续 7 日 · 按公开日归入' : '最近 7 天 · 含报告日';
        const thirdCap = isPatent ? '类型 / 频率' : '触发 / 汇总';
        const thirdVal = isPatent ? '专利 · 每日监测' : ('周' + weekday + ' ' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0') + ' · 自动汇总');
        const thirdSub = isPatent ? '自动汇总 · Google Patents' : '自动汇总 · 北京时间';
        statusMarkup = '<div class="mast-extra"><div class="status rv">' +
            '<div class="st-cell"><span class="st-cap">' + tickLabel + ' <b>7 / 7 天</b></span><div class="ticks" aria-hidden="true">' + ticks.join('') + '</div></div>' +
            '<div class="st-cell"><span class="st-cap">统计区间</span><span class="st-val">' + startDate + '<em>→</em>' + endDate + '</span><span class="st-sub">' + sub1 + '</span></div>' +
            '<div class="st-cell"><span class="st-cap">' + thirdCap + '</span><span class="st-val">' + escapeHtml(thirdVal) + '</span><span class="st-sub">' + thirdSub + '</span></div>' +
            '</div>' +
            '<div class="notice notice--info rv"><span class="notice-mark" aria-hidden="true">i</span><p><strong>本期说明</strong>' +
            inline(noticeText || (isPatent ? '本期共纳入 ' + total + ' 件专利，按公开日归入统计区间。' : '本期共纳入 ' + total + ' 条公告，按监测分组归类。')) + '</p></div></div>';
    }
    // header meta (uses the same 7-day window as the status strip when a date is available)
    const headerRange = dateParts !== undefined
        ? (() => {
            const endMs = Date.UTC(dateParts.y, dateParts.m - 1, dateParts.d);
            return { from: new Date(endMs - 6 * 86_400_000).toISOString().slice(0, 10), to: new Date(endMs).toISOString().slice(0, 10) };
        })()
        : undefined;
    const headMeta = headerRange !== undefined
        ? (isPatent ? '公开 / 公告日' : '统计区间') + ' <b>' + headerRange.from + '</b> → <b>' + headerRange.to + '</b><i>·</i>自动汇总' + (date ? ' ' + date : '') + '<i>·</i>北京时间'
        : '自动汇总 · ' + escapeHtml(title);
    const header = '<header class="head">' +
        (ribbon ? '<span class="ribbon rv">' + escapeHtml(ribbon) + '</span>' : '') +
        '<h1 class="rv">' + escapeHtml(title) + '</h1>' +
        '<p class="head-meta rv">' + headMeta + '</p>' +
        '<p class="tagline rv"><b>统计口径</b>' + inline(scope) + '</p>' +
        '</header>';
    const bar = '<header class="bar rv">' +
        '<span class="emblem" aria-hidden="true">' + ICON.emblem + '</span>' +
        '<b class="brand">DTi 画报</b><span class="bar-sep">/</span><span class="bar-sub">监控报告</span>' +
        '<span class="bar-meta">' + escapeHtml((date || '') + (week ? ' · ' + week : '')) + '</span>' +
        '</header>';
    // ---------- overview section ----------
    // The patent view carries the v4 "覆盖领域" strip under its overview. Domains
    // are read from the entry field lines (the parenthetical cross-domain note is
    // display context, not a separate coverage label).
    const patentDomains = isPatent
        ? Array.from(new Set(groups.flatMap(group => group.entries
            .map(entry => (entry.fields.domain ?? '').split(/[（(]/)[0].trim()))
            .filter(Boolean)))
        : [];
    const patentNotice = patentDomains.length > 0
        ? '<div class="notice notice--plain rv"><span class="notice-mark" aria-hidden="true">#</span><p><strong>覆盖领域</strong>' + escapeHtml(patentDomains.join(' · ')) + '</p></div>'
        : '';
    const overviewClean = '<section class="sec" style="--sec:#4a5f94" aria-labelledby="' + overviewId + '">' +
        secHead(ICON.chart, overviewId, overviewLabel, '#4a5f94', overviewHint) +
        '<div class="overview rv">' + kpiMarkup + distMarkup + '</div>' + top3Markup + patentNotice + '</section>';
    // ---------- groups ----------
    const toc = !isPatent && groups.length > 1
        ? '<nav class="toc rv" aria-label="分组导航">' + groups.map(group => '<a href="#grp-' + group.key + '"><i class="dot ' + GROUP_META[group.key].dotClass + '" aria-hidden="true"></i>' +
            escapeHtml(GROUP_META[group.key].label) + ' <b>' + group.entries.length + '</b></a>').join('') + '</nav>'
        : '';
    const groupSections = [];
    for (const group of groups) {
        const meta = GROUP_META[group.key];
        groupSections.push('<section class="group ' + meta.groupClass + '" id="grp-' + group.key + '">' +
            '<div class="group-head"><div class="group-title"><span class="group-letter">' + meta.letter + '</span>' +
            '<h3>' + escapeHtml(group.heading) + '</h3></div>' +
            '<span class="group-count">' + group.entries.length + ' 条</span></div>' +
            tableMarkup(group, parsed) + '</section>');
    }
    const listSection = groups.length > 0
        ? '<section class="sec" style="--sec:#b8862f" aria-labelledby="monitor-list">' +
            secHead(ICON.list, 'monitor-list', isPatent ? '新增专利清单' : '汇总清单', '#b8862f', isPatent ? '按公开日排列 · 共 ' + total + ' 件' : '按分组 · 金额降序，未载明金额列末') +
            toc + groupSections.join('') + '</section>'
        : '';
    // ---------- deadlines ----------
    const deadlines = deadlinesOf(parsed, groups, date);
    let deadlineSection = '';
    if (deadlines.length > 0) {
        const rows = deadlines.map(item => {
            const amount = amountOf(item.entry);
            const amountText = amount === undefined ? '未载明' : amount.value !== null ? amount.num + ' ' + amount.unit : amount.raw;
            const urgent = item.days <= 7 ? ' is-urgent' : '';
            const pos = Math.max(2, Math.min(100, Math.round(item.days / 30 * 1000) / 10));
            return '<div class="dl-row' + urgent + '" role="row">' +
                '<span class="dl-date" role="cell"><strong>' + item.label + '</strong><span>周' + item.weekday + ' ' + (item.time || '') + '</span></span>' +
                '<span class="dl-proj" role="cell">' + inline(item.entry.title) + '</span>' +
                '<span class="dl-amt" role="cell">' + inline(amountText) + '</span>' +
                '<span class="dl-region" role="cell">' + escapeHtml(item.entry.region || '未载明') + '</span>' +
                '<span class="dl-track" aria-hidden="true" style="--p:' + pos + '%"><i></i></span>' +
                '<span class="dl-badge" role="cell">' + item.days + ' 天后</span></div>';
        }).join('');
        deadlineSection = '<section class="sec" style="--sec:#c9555e" aria-labelledby="monitor-deadline">' +
            secHead(ICON.clock, 'monitor-deadline', isPatent ? '公开日提醒' : '投标 / 响应截止速览', '#c9555e', '未来 30 天 · 按截止时间升序') +
            '<div class="deadlines">' +
            '<div class="dl-row dl-head" role="row"><span role="columnheader">截止时间</span><span role="columnheader">项目</span><span role="columnheader" style="text-align:right">预算 / 金额</span><span role="columnheader">地区</span><span role="columnheader">30 日尺</span><span role="columnheader" style="text-align:right">倒计时</span></div>' +
            rows + '</div>' +
            '<p class="dl-foot">时间为北京时间；仅列未来 30 天内的截止节点。「—」表示原文未载明；临近 7 天的节点以玫瑰色提示。</p></section>';
    }
    // ---------- sources ----------
    const panel = sourcePanelsOf(parsed);
    let sourcesSection = '';
    if (panel.channels.length > 0 || panel.keywordRows.length > 0 || panel.notes.length > 0) {
        const channelHtml = panel.channels.length > 0
            ? '<div class="chips">' + panel.channels.map(ch => '<span class="chip">' + escapeHtml(ch) + '</span>').join('') + '</div>'
            : '<p class="small-note">采集渠道以报告条目所附原文链接为准。</p>';
        const kwHtml = panel.keywordRows.length > 0
            ? panel.keywordRows.map(row => '<div class="kw-row"><span class="kw-label">' + escapeHtml(row.label) + '</span><div class="chips">' +
                row.values.map((value, i) => '<span class="chip' + (i === 0 && row.label === '核心词' ? ' chip--key' : '') + '">' + escapeHtml(value) + '</span>').join('') + '</div></div>').join('')
            : '<p class="small-note">未记录检索关键词。</p>';
        const noteHtml = panel.notes.length > 0
            ? '<p class="small-note">' + panel.notes.map(note => inline(note)).join('　') + '</p>'
            : '';
        sourcesSection = '<section class="sec" style="--sec:#2d7a78" aria-labelledby="monitor-source">' +
            secHead(ICON.search, 'monitor-source', '采集渠道与检索关键词', '#4a5f94', '方法透明 · 便于复核') +
            '<div class="source-grid rv"><div class="source-panel"><h3 class="mini-h">采集渠道</h3>' + channelHtml + noteHtml + '</div>' +
            '<div class="source-panel"><h3 class="mini-h">检索关键词组</h3>' + kwHtml + '</div></div></section>';
    }
    // ---------- quality ----------
    const quality = qualityOf(parsed);
    let qualitySection = '';
    if (quality.items.length > 0) {
        let alert = '';
        const cards = [];
        for (const item of quality.items) {
            if (alert === '' && /缺报|空窗|失败|异常|无法获取|信息缺口/.test(item)) {
                alert = item;
                continue;
            }
            cards.push(item);
        }
        const alertHtml = alert
            ? '<div class="quality-alert"><span class="alert-ico" aria-hidden="true">!</span><p><strong>缺口提示</strong>' + inline(alert) + '</p></div>'
            : '';
        const cardHtml = cards.length > 0
            ? '<ul class="quality-list">' + cards.map((item, i) => '<li><span class="q-no">' + String(i + 1).padStart(2, '0') + '</span><div class="q-body">' + inline(item) + '</div></li>').join('') + '</ul>'
            : '';
        qualitySection = '<section class="sec" style="--sec:#c9555e" aria-labelledby="monitor-quality">' +
            secHead(ICON.shield, 'monitor-quality', '完整性说明', '#c9555e', '缺口与口径单列 · 便于判断可信度') +
            '<div class="quality">' + alertHtml + cardHtml + '</div></section>';
    }
    // ---------- empty notice ----------
    const emptyNote = total === 0
        ? '<div class="notice notice--info rv" style="margin:18px var(--rp) 0"><span class="notice-mark" aria-hidden="true">i</span><p><strong>本期暂无条目</strong>报告正文未包含可解析的监测条目，可能本期无新增或数据源失败；请查看完整性说明。</p></div>'
        : '';
    // ---------- footer ----------
    const footNight = isPatent ? '专利雷达，明早见' : '监控在线，下期见';
    const footSub = isPatent
        ? '本期专利监测已归档 · 数据来源：Google Patents / CNIPA / USPTO / EPO / WIPO 公开与授权公告'
        : '本期监测已归档 · 数据来源：公开招标采购渠道 · 已按项目编号 + 原文链接去重';
    const footMeta = 'DTi 画报 · 监控报告' + (date ? ' · ' + date : '') + (issue ? ' · 第 ' + issue + ' 期' : '') + ' · ' + (isPatent ? '明早见' : '下期见');
    const footer = '<footer class="foot"><div class="foot-card rv">' + FOOT_DECOR +
        '<div class="foot-inner"><div class="foot-copy"><span class="foot-badge">✦ 本期监控完成</span>' +
        '<p class="foot-night">' + escapeHtml(footNight) + '</p>' +
        '<p class="foot-sub">' + escapeHtml(footSub) + '</p></div>' +
        '<div class="foot-art" aria-hidden="true">' + FOOT_ART + '</div></div></div>' +
        '<p class="foot-meta">' + escapeHtml(footMeta) + '</p></footer>';
    return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<meta name="color-scheme" content="light"><title>' + escapeHtml(docTitle) + '</title>' +
        '<style>' + MONITOR_HTML_STYLE + '</style></head><body>' +
        '<article class="report">' + bar + header + statusMarkup +
        overviewClean + emptyNote + listSection + deadlineSection + sourcesSection + qualitySection +
        footer + '</article></body></html>';
}
export { MONITOR_HTML_STYLE };
