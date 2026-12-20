import { fetchText } from './http.js';
import { parseAtomEntries, parseRssItems } from './feed.js';
/** Read ctx.web.search from a plugin context; undefined on a host without dsh-web. */
export function hostWebSearchOf(ctx) {
    try {
        const web = ctx?.get?.('web');
        if (web === null || typeof web !== 'object')
            return undefined;
        const search = web.search;
        if (typeof search !== 'function')
            return undefined;
        return (request, signal) => search.call(web, request, signal);
    }
    catch {
        return undefined;
    }
}
function fail(kind, message) {
    return { ok: false, error: { kind, message: message ?? '' } };
}
function withinWindow(items, since, until) {
    const lo = since === undefined ? Number.NEGATIVE_INFINITY : Date.parse(since);
    const hi = until === undefined ? Number.POSITIVE_INFINITY : Date.parse(until);
    if (!Number.isFinite(lo) && !Number.isFinite(hi))
        return items;
    return items.filter(item => {
        if (item.publishedAt === undefined || item.publishedAt === null)
            return true;
        const t = Date.parse(item.publishedAt);
        if (!Number.isFinite(t))
            return true;
        return t >= (Number.isFinite(lo) ? lo : Number.NEGATIVE_INFINITY) && t <= (Number.isFinite(hi) ? hi : Number.POSITIVE_INFINITY);
    });
}
function feedToItems(rows, source, lang) {
    return rows.map(row => ({
        title: row.title,
        url: row.link,
        source,
        ...(row.publishedAt === undefined ? {} : { publishedAt: row.publishedAt }),
        ...(row.summary === undefined ? {} : { summary: row.summary }),
        ...(lang === undefined ? {} : { lang }),
    }));
}
function googleNewsUrl(q) {
    const zh = /[\u4e00-\u9fff]/.test(q);
    return 'https://news.google.com/rss/search?q=' + encodeURIComponent(q)
        + (zh ? '&hl=zh-CN&gl=CN&ceid=CN:zh-Hans' : '&hl=en-US&gl=US&ceid=US:en');
}
function jsonSafe(text) {
    try {
        return JSON.parse(text);
    }
    catch {
        return undefined;
    }
}
function objectOf(v) {
    return typeof v === 'object' && v !== null && !Array.isArray(v) ? v : undefined;
}
const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
function decodeHtmlEntities(s) {
    return s
        .replace(/&nbsp;/gi, ' ')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&amp;/gi, '&');
}
/** Strip script/style/tags and collapse whitespace: a compact text view of an HTML page. */
function htmlToText(html) {
    return decodeHtmlEntities(html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' '))
        .replace(/\s+/g, ' ')
        .trim();
}
async function fetchRss(def, url, input, deps, source, lang) {
    const got = await fetchText(url, { allowedHosts: def.allowedHosts, signal: undefined }, {
        ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
        ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
        ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
        ...(deps.maxChars === undefined ? {} : { maxChars: deps.maxChars }),
    });
    if (!got.ok)
        return { ok: false, error: { kind: got.kind, message: got.message } };
    let items = feedToItems(parseRssItems(got.text), source, lang);
    items = withinWindow(items, input.since, input.until);
    const limit = input.limit ?? 5;
    return { ok: true, items: items.slice(0, limit), ms: 0 };
}
export function createSourceAdapters(deps = {}) {
    const startedAt = () => Date.now();
    return async (def, input, _context) => {
        const t0 = startedAt();
        const limit = input.limit ?? 5;
        const finish = (result) => ({ ...result, ms: Math.max(0, Date.now() - t0) });
        try {
            if (def.id === 'googlenews') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'googlenews requires query');
                return finish(await fetchRss(def, googleNewsUrl(q), input, deps, 'googlenews', /[\u4e00-\u9fff]/.test(q) ? 'zh' : 'en'));
            }
            if (def.id === 'wechat') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'wechat requires query');
                return finish(await fetchRss(def, googleNewsUrl('site:mp.weixin.qq.com ' + q), input, deps, 'wechat', 'zh'));
            }
            if (def.id === 'bingnews') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'bingnews requires query');
                const url = 'https://www.bing.com/news/search?q=' + encodeURIComponent(q) + '&format=rss&setlang=en-us&cc=US';
                return finish(await fetchRss(def, url, input, deps, 'bingnews', 'en'));
            }
            if (def.id === 'hackernews') {
                const q = String(input.query ?? '').trim();
                const url = 'https://hn.algolia.com/api/v1/search_by_date?query=' + encodeURIComponent(q)
                    + '&tags=story&hitsPerPage=' + String(limit);
                const got = await fetchText(url, { allowedHosts: def.allowedHosts }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
                });
                if (!got.ok)
                    return finish({ ok: false, error: { kind: got.kind, message: got.message } });
                const parsed = jsonSafe(got.text);
                if (parsed === undefined || !Array.isArray(parsed.hits))
                    return fail('bad_response', 'Hacker News response is not JSON');
                const items = [];
                for (const raw of parsed.hits) {
                    const hit = objectOf(raw);
                    if (hit === undefined || typeof hit.title !== 'string')
                        continue;
                    const objectID = hit.objectID === undefined ? '' : String(hit.objectID);
                    const url = typeof hit.url === 'string' && hit.url.length > 0 ? hit.url : 'https://news.ycombinator.com/item?id=' + objectID;
                    items.push({
                        title: hit.title, url, source: 'hackernews',
                        ...(typeof hit.created_at === 'string' ? { publishedAt: hit.created_at } : {}),
                        ...(typeof hit.author === 'string' ? { author: hit.author } : {}),
                        summary: 'HN ' + String(hit.points ?? 0) + ' points · ' + String(hit.num_comments ?? 0) + ' comments',
                        lang: 'en', tier: 'community',
                    });
                }
                const filtered = withinWindow(items, input.since, input.until).slice(0, limit);
                return finish({ ok: true, items: filtered, ms: 0 });
            }
            if (def.id === 'arxiv') {
                const q = String(input.query ?? '').trim();
                const search = q.length === 0 ? 'all:*' : 'all:' + q;
                const url = 'https://export.arxiv.org/api/query?search_query=' + encodeURIComponent(search)
                    + '&start=0&max_results=' + String(limit) + '&sortBy=submittedDate&sortOrder=descending';
                const got = await fetchText(url, { allowedHosts: def.allowedHosts }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
                });
                if (!got.ok)
                    return finish({ ok: false, error: { kind: got.kind, message: got.message } });
                let items = feedToItems(parseAtomEntries(got.text), 'arxiv', 'en')
                    .map(item => ({ ...item, url: item.url.replace(/^http:/, 'https:') }));
                items = withinWindow(items, input.since, input.until).slice(0, limit);
                return finish({ ok: true, items, ms: 0 });
            }
            if (def.id === 'github') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'github requires query');
                const url = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q)
                    + '&sort=updated&order=desc&per_page=' + String(limit);
                let token = '';
                try {
                    token = String((await deps.getSecret?.('GITHUB_TOKEN')) ?? '');
                }
                catch {
                    token = '';
                }
                const headers = {
                    accept: 'application/vnd.github+json',
                    'x-github-api-version': '2022-11-28',
                    'user-agent': 'dti-intel-source-gateway',
                    ...(token.length > 0 ? { authorization: 'Bearer ' + token } : {}),
                };
                const got = await fetchText(url, { allowedHosts: def.allowedHosts, headers }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                });
                if (!got.ok)
                    return finish({ ok: false, error: { kind: got.kind, message: got.message } });
                const parsed = jsonSafe(got.text);
                if (parsed === undefined || !Array.isArray(parsed.items))
                    return fail('bad_response', 'GitHub response is not JSON');
                const items = [];
                for (const raw of parsed.items) {
                    const repo = objectOf(raw);
                    if (repo === undefined || typeof repo.full_name !== 'string')
                        continue;
                    items.push({
                        title: repo.full_name, url: typeof repo.html_url === 'string' ? repo.html_url : 'https://github.com/' + repo.full_name,
                        source: 'github',
                        ...(typeof repo.updated_at === 'string' ? { publishedAt: repo.updated_at } : {}),
                        ...(typeof repo.description === 'string' ? { summary: repo.description } : {}),
                        ...(typeof (objectOf(repo.owner)?.login) === 'string' ? { author: String(objectOf(repo.owner)?.login) } : {}),
                        tier: 'community', lang: 'en',
                    });
                }
                return finish({ ok: true, items: withinWindow(items, input.since, input.until).slice(0, limit), ms: 0 });
            }
            if (def.id === 'reddit') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'reddit requires query');
                const subs = ['MachineLearning', 'LocalLLaMA', 'robotics', 'artificial'];
                const merged = [];
                const seen = new Set();
                let lastError;
                for (const sub of subs) {
                    const url = 'https://arctic-shift.photon-reddit.com/api/posts/search?subreddit=' + encodeURIComponent(sub)
                        + '&query=' + encodeURIComponent(q) + '&limit=' + String(limit) + '&sort=desc';
                    const got = await fetchText(url, { allowedHosts: def.allowedHosts }, {
                        ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                        ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                        ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
                    });
                    if (!got.ok) {
                        lastError = { kind: got.kind, message: got.message };
                        continue;
                    }
                    const parsed = jsonSafe(got.text);
                    if (parsed === undefined || !Array.isArray(parsed.data)) {
                        lastError = { kind: 'bad_response', message: 'Reddit response is not JSON' };
                        continue;
                    }
                    for (const raw of parsed.data) {
                        const rec = objectOf(raw);
                        if (rec === undefined || typeof rec.title !== 'string')
                            continue;
                        const id = rec.id === undefined ? rec.title : String(rec.id);
                        if (seen.has(id))
                            continue;
                        const permalink = typeof rec.permalink === 'string' ? rec.permalink : '';
                        const url = permalink.startsWith('http')
                            ? permalink
                            : (permalink.length > 0 ? 'https://www.reddit.com' + permalink : (typeof rec.url === 'string' ? rec.url : ''));
                        if (url.length === 0)
                            continue;
                        seen.add(id);
                        const created = Number(rec.created_utc);
                        const summary = typeof rec.selftext === 'string' && rec.selftext.trim().length > 0
                            ? rec.selftext.trim().slice(0, 300)
                            : 'r/' + String(rec.subreddit ?? sub) + ' · ' + String(rec.score ?? 0) + ' pts';
                        merged.push({
                            title: rec.title, url, source: 'reddit',
                            ...(Number.isFinite(created) ? { publishedAt: new Date(created * 1000).toISOString() } : {}),
                            ...(typeof rec.author === 'string' ? { author: rec.author } : {}),
                            summary, lang: 'en', tier: 'community',
                        });
                    }
                }
                if (merged.length === 0 && lastError !== undefined)
                    return finish({ ok: false, error: lastError });
                merged.sort((a, b) => Date.parse(b.publishedAt ?? '') - Date.parse(a.publishedAt ?? ''));
                return finish({ ok: true, items: withinWindow(merged, input.since, input.until).slice(0, limit), ms: 0 });
            }
            if (def.id === 'bilibili') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'bilibili requires query');
                const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
                const home = await fetchText('https://www.bilibili.com/', { allowedHosts: def.allowedHosts, headers: { 'user-agent': UA } }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
                });
                if (!home.ok)
                    return finish({ ok: false, error: { kind: home.kind, message: home.message } });
                const cookie = (home.setCookie ?? []).map(c => c.split(';')[0]).join('; ');
                const url = 'https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword='
                    + encodeURIComponent(q) + '&page=1&page_size=' + String(limit);
                const got = await fetchText(url, {
                    allowedHosts: def.allowedHosts,
                    headers: { 'user-agent': UA, referer: 'https://search.bilibili.com/', ...(cookie.length > 0 ? { cookie } : {}) },
                }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
                });
                if (!got.ok)
                    return finish({ ok: false, error: { kind: got.kind, message: got.message } });
                const parsed = jsonSafe(got.text);
                if (parsed === undefined || typeof parsed.code !== 'number')
                    return fail('bad_response', 'bilibili response is not JSON');
                if (parsed.code !== 0) {
                    const kind = parsed.code === -412 || parsed.code === -352 ? 'blocked' : 'bad_response';
                    return finish({ ok: false, error: { kind, message: 'bilibili code ' + String(parsed.code) + ': ' + String(parsed.message ?? '') } });
                }
                const strip = (v) => v.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
                const items = [];
                const list = parsed.data !== undefined && Array.isArray(parsed.data.result) ? parsed.data.result : [];
                for (const raw of list) {
                    const rec = objectOf(raw);
                    if (rec === undefined || typeof rec.title !== 'string')
                        continue;
                    const bvid = typeof rec.bvid === 'string' ? rec.bvid : '';
                    const url = bvid.length > 0 ? 'https://www.bilibili.com/video/' + bvid
                        : (typeof rec.arcurl === 'string' ? rec.arcurl.replace(/^http:/, 'https:') : '');
                    if (url.length === 0)
                        continue;
                    const pub = Number(rec.pubdate);
                    items.push({
                        title: strip(rec.title), url, source: 'bilibili',
                        ...(Number.isFinite(pub) && pub > 0 ? { publishedAt: new Date(pub * 1000).toISOString() } : {}),
                        ...(typeof rec.author === 'string' ? { author: rec.author } : {}),
                        ...(typeof rec.description === 'string' ? { summary: strip(rec.description).slice(0, 300) } : {}),
                        lang: 'zh', tier: 'community',
                    });
                }
                return finish({ ok: true, items: withinWindow(items, input.since, input.until).slice(0, limit), ms: 0 });
            }
            if (def.id === 'sogou') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'sogou requires query');
                const url = 'https://www.sogou.com/web?query=' + encodeURIComponent(q);
                const got = await fetchText(url, { allowedHosts: def.allowedHosts, headers: { 'user-agent': BROWSER_UA } }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
                });
                if (!got.ok)
                    return finish({ ok: false, error: { kind: got.kind, message: got.message } });
                if (/验证码|antispider|访问过于频繁/.test(got.text.slice(0, 4000)))
                    return fail('blocked', 'sogou returned a captcha page');
                const chunks = got.text.split(/(?=<div[^>]*class="[^"]*vrwrap)/i).slice(1);
                const items = [];
                const seen = new Set();
                for (const chunk of chunks) {
                    const blockHead = chunk.slice(0, chunk.indexOf('>') + 1);
                    if (/ad_result|广告/.test(blockHead))
                        continue;
                    const h3 = /<h3[^>]*>([\s\S]*?)<\/h3>/i.exec(chunk);
                    const holder = h3 === null ? chunk : h3[1];
                    const anchor = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i.exec(holder);
                    if (anchor === null)
                        continue;
                    const title = htmlToText(anchor[2]);
                    if (title.length === 0)
                        continue;
                    let link;
                    try {
                        link = new URL(anchor[1].replace(/&amp;/g, '&'), 'https://www.sogou.com/').toString();
                    }
                    catch {
                        continue;
                    }
                    if (seen.has(link))
                        continue;
                    seen.add(link);
                    items.push({ title, url: link, source: 'sogou', lang: 'zh' });
                    if (items.length >= limit)
                        break;
                }
                if (items.length === 0)
                    return fail('bad_response', 'sogou returned no parseable results');
                return finish({ ok: true, items, ms: 0 });
            }
            if (def.id === 'toutiao') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'toutiao requires query');
                const url = 'https://so.toutiao.com/search?keyword=' + encodeURIComponent(q);
                const got = await fetchText(url, { allowedHosts: def.allowedHosts, headers: { 'user-agent': BROWSER_UA }, maxChars: 4_000_000 }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
                });
                if (!got.ok)
                    return finish({ ok: false, error: { kind: got.kind, message: got.message } });
                const items = [];
                const seen = new Set();
                const re = /cr-params="([^"]*)"/g;
                let m;
                while ((m = re.exec(got.text)) !== null) {
                    let parsed;
                    try {
                        parsed = JSON.parse(decodeHtmlEntities(m[1]));
                    }
                    catch {
                        continue;
                    }
                    const obj = objectOf(parsed);
                    if (obj === undefined)
                        continue;
                    if (String(obj.cell_type) === '26' || Number(obj.vendor) === 1)
                        continue; // video card: article URL would not resolve
                    const gid = typeof obj.gid === 'string' ? obj.gid : String(obj.gid ?? '');
                    const title = htmlToText(typeof obj.title === 'string' ? obj.title : '');
                    if (gid.length === 0 || title.length === 0 || seen.has(gid))
                        continue;
                    seen.add(gid);
                    items.push({ title, url: 'https://www.toutiao.com/article/' + encodeURIComponent(gid) + '/', source: 'toutiao', lang: 'zh' });
                    if (items.length >= limit)
                        break;
                }
                if (items.length === 0)
                    return fail('bad_response', 'toutiao returned no parseable results');
                return finish({ ok: true, items, ms: 0 });
            }
            if (def.id === 'websearch') {
                const q = String(input.query ?? '').trim();
                if (q.length === 0)
                    return fail('invalid_args', 'websearch requires query');
                const notes = [];
                const callJson = async (url, headers, body) => fetchText(url, {
                    allowedHosts: def.allowedHosts, method: 'POST', headers, body: JSON.stringify(body), timeoutMs: deps.timeoutMs,
                }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                });
                if (deps.hostSearch !== undefined) {
                    try {
                        const got = await deps.hostSearch({ query: q, maxResults: limit });
                        const sources = Array.isArray(got.sources) ? got.sources : [];
                        const items = [];
                        for (const s of sources) {
                            const u = typeof s.url === 'string' ? s.url : '';
                            if (u.length === 0)
                                continue;
                            const snippet = typeof s.snippet === 'string' && s.snippet.length > 0 ? s.snippet : s.summary;
                            items.push({
                                title: typeof s.title === 'string' && s.title.length > 0 ? s.title : u,
                                url: u, source: 'websearch',
                                ...(typeof snippet === 'string' && snippet.length > 0 ? { summary: snippet.slice(0, 300) } : {}),
                                ...(typeof s.publishedAt === 'string' && s.publishedAt.length > 0 ? { publishedAt: s.publishedAt } : {}),
                            });
                        }
                        if (items.length > 0)
                            return finish({ ok: true, items: items.slice(0, limit), ms: 0 });
                        notes.push('host web_search: no sources');
                    }
                    catch (error) {
                        notes.push('host web_search: ' + (error instanceof Error ? error.message.slice(0, 200) : String(error)));
                    }
                }
                try {
                    const key = deps.getSecret === undefined ? '' : String(await deps.getSecret('ANYSEARCH_API_KEY') ?? '').trim();
                    const got = await callJson('https://api.anysearch.com/v1/search', {
                        'content-type': 'application/json',
                        ...(key.length > 0 ? { authorization: 'Bearer ' + key } : {}),
                    }, { query: q, max_results: limit });
                    if (got.ok) {
                        const parsed = jsonSafe(got.text);
                        const results = parsed !== undefined && parsed.code === 0 && Array.isArray(parsed.data?.results) ? parsed.data.results : null;
                        if (results === null)
                            notes.push('anysearch: code ' + String(parsed?.code));
                        else {
                            const items = [];
                            for (const raw of results) {
                                const rec = objectOf(raw);
                                if (rec === undefined || typeof rec.url !== 'string' || rec.url.length === 0)
                                    continue;
                                items.push({
                                    title: typeof rec.title === 'string' && rec.title.length > 0 ? rec.title : rec.url,
                                    url: rec.url, source: 'websearch',
                                    ...(typeof rec.snippet === 'string' && rec.snippet.length > 0 ? { summary: rec.snippet.slice(0, 300) } : {}),
                                });
                            }
                            if (items.length > 0)
                                return finish({ ok: true, items: items.slice(0, limit), ms: 0 });
                            notes.push('anysearch: no sources');
                        }
                    }
                    else
                        notes.push('anysearch: ' + got.kind + ' ' + got.message);
                }
                catch (error) {
                    notes.push('anysearch: ' + (error instanceof Error ? error.message : String(error)));
                }
                try {
                    const key = deps.getSecret === undefined ? '' : String(await deps.getSecret('TAVILY_API_KEY') ?? '').trim();
                    if (key.length === 0)
                        notes.push('tavily: no key');
                    else {
                        const got = await callJson('https://api.tavily.com/search', {
                            'content-type': 'application/json', authorization: 'Bearer ' + key,
                        }, { query: q, max_results: limit, search_depth: 'basic' });
                        if (got.ok) {
                            const parsed = jsonSafe(got.text);
                            const results = Array.isArray(parsed?.results) ? parsed.results : [];
                            const items = [];
                            for (const raw of results) {
                                const rec = objectOf(raw);
                                if (rec === undefined || typeof rec.url !== 'string' || rec.url.length === 0)
                                    continue;
                                items.push({
                                    title: typeof rec.title === 'string' && rec.title.length > 0 ? rec.title : rec.url,
                                    url: rec.url, source: 'websearch',
                                    ...(typeof rec.content === 'string' && rec.content.length > 0 ? { summary: rec.content.slice(0, 300) } : {}),
                                });
                            }
                            if (items.length > 0)
                                return finish({ ok: true, items: items.slice(0, limit), ms: 0 });
                            notes.push('tavily: no sources');
                        }
                        else
                            notes.push('tavily: ' + got.kind + ' ' + got.message);
                    }
                }
                catch (error) {
                    notes.push('tavily: ' + (error instanceof Error ? error.message : String(error)));
                }
                return fail('unknown', 'websearch failed: ' + notes.join(' | '));
            }
            if (def.id === 'webfetch') {
                const target = String(input.url ?? '').trim();
                if (target.length === 0)
                    return fail('invalid_args', 'webfetch requires url');
                const got = await fetchText(target, { allowedHosts: def.allowedHosts }, {
                    ...(deps.fetchImpl === undefined ? {} : { fetchImpl: deps.fetchImpl }),
                    ...(deps.lookupHost === undefined ? {} : { lookupHost: deps.lookupHost }),
                    ...(deps.timeoutMs === undefined ? {} : { timeoutMs: deps.timeoutMs }),
                });
                if (!got.ok)
                    return finish({ ok: false, error: { kind: got.kind, message: got.message } });
                const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(got.text);
                const text = htmlToText(got.text);
                const title = titleMatch === null ? '' : htmlToText(titleMatch[1]);
                return finish({
                    ok: true,
                    items: [{
                            title: title.length > 0 ? title.slice(0, 200) : got.url,
                            url: got.url,
                            source: 'webfetch',
                            summary: text.slice(0, 3000),
                            lang: /[\u4e00-\u9fff]/.test(text) ? 'zh' : 'en',
                        }],
                    ms: 0,
                });
            }
            return fail('config', 'adapter not implemented for source: ' + def.id);
        }
        catch (error) {
            return fail('unknown', error instanceof Error ? error.message : String(error));
        }
    };
}
