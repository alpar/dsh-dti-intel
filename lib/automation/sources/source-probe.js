import { probeEntryPage, siteNameFor } from './adapters/entry-fetch.js';
/**
 * Fetch every entry page and summarise the result for the source row.
 *
 * The row passes only when at least one page gave real text; pages that failed
 * are counted so the drawer can point at them. Running them two at a time keeps
 * twenty government portals from opening twenty sockets at once.
 */
export async function probeEntryList(sourceId, urls, deps) {
    const at = new Date().toISOString();
    const started = Date.now();
    const labels = deps.readEntryNames === undefined ? {} : deps.readEntryNames(sourceId);
    const list = Array.isArray(urls) ? urls.map(url => String(url || '').trim()).filter(url => url.length > 0) : [];
    const entries = {};
    if (list.length === 0) {
        return {
            probe: { at, ok: false, ms: 0, detail: '入口页清单为空：先在详情里添加入口页', kind: 'config' },
            entries,
            entriesAt: at,
        };
    }
    let cursor = 0;
    let done = 0;
    const worker = async () => {
        while (cursor < list.length) {
            const url = list[cursor];
            cursor += 1;
            const got = await probeEntryPage(url, deps.fetchEntryDeps ?? {});
            const name = siteNameFor(url, got.title, labels[url]);
            const record = {
                url, name, status: got.status, at: got.at, httpStatus: got.httpStatus,
                ms: got.ms, chars: got.chars, title: got.title, kind: got.kind, detail: got.detail,
                ...(got.attempts === undefined ? {} : { attempts: got.attempts }),
                ...(got.mode === undefined ? {} : { mode: got.mode }),
            };
            entries[url] = record;
            done += 1;
            if (deps.onEntryDone !== undefined) {
                try {
                    deps.onEntryDone(record, done, list.length);
                }
                catch { /* progress must not break the check */ }
            }
        }
    };
    // Three at a time: enough to finish twenty portals while the ones with a
    // longer timeout still get their retries without piling up sockets.
    await Promise.all([worker(), worker(), worker()]);
    const ok = list.filter(url => entries[url]?.status === 'ok').length;
    const empty = list.filter(url => entries[url]?.status === 'empty').length;
    const failed = list.length - ok - empty;
    const ms = Math.max(0, Date.now() - started);
    const detail = String(ok) + '/' + String(list.length) + ' 个入口页取到正文'
        + (empty > 0 ? '，' + String(empty) + ' 个无正文' : '')
        + (failed > 0 ? '，' + String(failed) + ' 个失败' : '');
    return {
        probe: { at, ok: ok > 0, ms, detail, ...(ok > 0 ? {} : { kind: 'bad_response' }) },
        entries,
        entriesAt: at,
    };
}
export function createSourceProber(adapter, deps = {}) {
    return async (def) => {
        const at = new Date().toISOString();
        const started = Date.now();
        if (def.probe === null) {
            return { at, ok: false, ms: 0, detail: 'no probe for ' + def.id, kind: 'config' };
        }
        // A manual channel has nothing callable: its probe fetches the entry pages.
        if (def.probe.via === 'entries' || def.access === 'manual') {
            const urls = deps.readEntryUrls === undefined ? [] : deps.readEntryUrls(def.id);
            const got = await probeEntryList(def.id, urls, deps);
            return got.probe;
        }
        const action = def.actions.includes('search') ? 'search' : (def.actions.includes('latest') ? 'latest' : def.actions[0]);
        if (action === undefined)
            return { at, ok: false, ms: 0, detail: 'no action for probe', kind: 'config' };
        try {
            const probeInput = { source: def.id, action, query: 'AI', limit: 1, ...(def.probe.url === undefined ? {} : { url: def.probe.url }) };
            const result = await adapter(def, probeInput, {});
            const ms = Math.max(0, Date.now() - started);
            if (result.ok === true) {
                return { at: new Date().toISOString(), ok: true, ms, detail: '返回 ' + String(result.items?.length ?? 0) + ' 条' };
            }
            const error = result.error ?? {};
            return {
                at: new Date().toISOString(), ok: false, ms,
                detail: error.message !== undefined && error.message.length > 0 ? error.message : (error.kind ?? 'unknown'),
                kind: error.kind ?? 'unknown',
            };
        }
        catch (error) {
            return { at: new Date().toISOString(), ok: false, ms: Math.max(0, Date.now() - started), detail: error instanceof Error ? error.message : String(error), kind: 'unknown' };
        }
    };
}
