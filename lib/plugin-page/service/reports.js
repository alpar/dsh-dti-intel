/**
 * Reports service: list, read, HTML detail and the observable report gate.
 * All paging/window rules are the ones the page shipped with; only the
 * plumbing moved out of the monolith.
 */
import { readFileSync, writeFileSync, statSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path';
import { checkDailyReport } from '../../automation/reports/report-gate.js';
import { categoriesForDomain, domainOfReportFile } from '../../automation/reports/report-contract.js';
import { ERROR_CODES } from '../contract.js';
import { pageByCursor, parsePaging } from '../server/paging.js';
import { badRequest } from '../errors.js';
import { readReport, renderReportHtml, reportIssueNo, reportDigest, reportPeriod, } from '../server/index.js';
import { reportCategory } from '../server/report-derived.js';
const INLINE_IMAGE = /!\[([^\]]*)\]\(([^)]+)\)/g;
/** An art file larger than this stays a file reference; the card must not balloon. */
export const INLINE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
/**
 * Total size of all emitted data URIs in one report. Measured on the pictorial
 * renderer after the duplicate-art fix: 0/1/2/3/5 two-MiB images produce
 * 0.23/2.89/5.56/8.23/13.56 MiB of HTML. A 6 MiB encoded-image budget keeps two
 * full-size illustrations inline (5.56 MiB with CSS) and forces later ones to
 * stay file references, so the page stays bounded.
 */
export const INLINE_IMAGE_TOTAL_ENCODED_MAX_BYTES = 6 * 1024 * 1024;
const IMAGE_MIME = {
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif',
};
/**
 * Turn local image references into data URIs so the pictorial card can show
 * the painter's art. The reading view is served from the plugin page, whose
 * origin cannot fetch workspace files, so a plain relative src would 404.
 * References are resolved against the workspace root first, then the reports
 * folder, and a resolved path must stay inside the workspace (realpath, so a
 * `../` escape is refused) and under the size cap; anything else keeps its
 * original text rather than breaking the report.
 */
export function inlineReportImages(markdown, reportFile) {
    const reportsDir = dirname(reportFile);
    const wsRoot = dirname(reportsDir);
    let rootReal = '';
    try {
        rootReal = realpathSync(wsRoot);
    }
    catch {
        return markdown;
    }
    let encodedTotal = 0;
    return markdown.replace(INLINE_IMAGE, (whole, alt, ref) => {
        const raw = ref.trim();
        if (/^(https?:)?\/\//.test(raw) || raw.startsWith('data:'))
            return whole;
        const dot = raw.lastIndexOf('.');
        const mime = dot >= 0 ? IMAGE_MIME[raw.slice(dot).toLowerCase()] : undefined;
        if (!mime)
            return whole;
        for (const base of [wsRoot, reportsDir]) {
            let real = '';
            try {
                real = realpathSync(join(base, raw));
                const rel = relative(rootReal, real);
                if (rel === '' || rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel))
                    continue;
                if (statSync(real).size > INLINE_IMAGE_MAX_BYTES)
                    return whole;
                const data = readFileSync(real).toString('base64');
                const encoded = 'data:' + mime + ';base64,' + data;
                if (encodedTotal + encoded.length > INLINE_IMAGE_TOTAL_ENCODED_MAX_BYTES)
                    return whole;
                encodedTotal += encoded.length;
                return '![' + alt + '](' + encoded + ')';
            }
            catch { /* try the next base, then keep the original */ }
        }
        return whole;
    });
}
/**
 * Render one report to HTML through the single page renderer, persist the
 * sibling `.html` the local browser will open, and return both. A read-only
 * reports folder must still serve the HTML, so the write is best-effort.
 * The category picks the layout: a pictorial opens as the picture card,
 * everything else as the newspaper front page.
 */
function renderReportHtmlFile(file, date, issue = '') {
    const md = readFileSync(file, 'utf8');
    const digest = reportDigest(md);
    // renderReportHtml is the one generator: authored `##` sections become
    // newspaper columns (or pictorial bands), and a flat daily list is sorted
    // into columns by each item's category emoji.
    const html = renderReportHtml({
        title: digest.title,
        markdown: inlineReportImages(md, file),
        date: reportPeriod(date) || date,
        // The edition's issue number is a publication count, so it comes from the
        // index rather than from the markdown: a writer that copies a stale number
        // cannot then print it.
        issue,
        category: reportCategory(basename(file)),
    });
    const htmlFile = file.replace(/\.md$/, '.html');
    try {
        writeFileSync(htmlFile, html, 'utf8');
    }
    catch { /* a read-only reports folder must not break the page */ }
    return { html, htmlFile };
}
export function createReportsService(ctx) {
    /**
     * Locate one report by date.
     *
     * The index is the only source. It records the workspace that produced the
     * report, so there is nothing left to scan — and scanning was what made the
     * page answer "not found" for a report that had just been written into a task
     * workspace the page was not looking at.
     */
    const findReport = async (date) => {
        const rows = await ctx.reportIndex();
        // An exact filename wins over a date-prefix match: two reports can share a
        // day (`2026-12-11-newspaper.md` and `2026-12-11-daily.md`), and a prefix
        // match returned whichever row the index happened to sort first.
        const exact = rows.find(row => String(row.key || '') === date);
        const match = exact !== undefined
            ? exact
            : rows.find(row => {
                const key = String(row.key || '');
                if (!key.startsWith(date))
                    return false;
                // Only treat the key as this day's report when the date is a whole
                // leading token, not the start of a longer number.
                const rest = key.slice(date.length);
                return rest === '' || /^[-_.]/.test(rest);
            });
        if (match === undefined)
            return undefined;
        const root = String(match.workspacePath || '');
        const file = String(match.file || '');
        if (!root || !file)
            return undefined;
        return join(root, 'reports', file);
    };
    const readAny = async (date) => {
        const file = await findReport(date);
        if (!file)
            return undefined;
        return readReport(file.replace(/[\\/][^\\/]+$/, ''), date);
    };
    return {
        async 'reports.list'(request) {
            // The index lives in the storage domain; bodies stay in their workspaces.
            const all = await ctx.reportIndex();
            const days = Number(request.url.searchParams.get('days')) || 0;
            const paging = parsePaging(request.url, 20);
            let filtered = all;
            if (days > 0) {
                // Weekly/monthly keys are not calendar dates; filter by real mtime so
                // every report kind obeys the same window.
                const cutoff = Date.now() - days * 86400000;
                const isoCut = new Date(cutoff).toISOString().slice(0, 10);
                filtered = all.filter(report => {
                    const at = Date.parse(String(report.createdAt || ''));
                    return Number.isFinite(at) ? at >= cutoff : String(report.date || '') >= isoCut;
                });
            }
            // Page over the whole filtered set. Slicing to a scan cap before paging
            // made "load more" stop at that cap with no way to reach the rest.
            const page = pageByCursor(filtered, paging, report => String(report.key || report.file || ''));
            request.json(200, {
                // No single `reportRoot`: reports are owned by the workspace that wrote
                // them, and the index is what says which one. The field stays for older
                // clients but carries the index's own notion of "where they live".
                reports: page.items, reportRoot: ctx.reportRoot, total: page.total, limit: paging.limit,
                nextBefore: page.nextBefore,
                hasMore: page.hasMore,
                invalidCursor: page.invalidCursor,
            });
        },
        async 'reports.html'(request) {
            const date = request.url.searchParams.get('date') || '';
            const file = await findReport(date);
            if (!file) {
                request.html(404, '<!doctype html><meta charset="utf-8"><h1>报告不存在 / Report not found</h1>');
                return;
            }
            // The plugin owns the reading view: one renderer means one look. A writer
            // may still leave a sibling .html from an older pipeline, but serving it
            // would show a second, drifting style, so the markdown is always rendered
            // here and the stale file is rewritten to match.
            const issue = reportIssueNo(await ctx.reportIndex(), file);
            const { html } = renderReportHtmlFile(file, date, issue);
            request.html(200, html);
        },
        async 'reports.open'(request) {
            // The detail page cannot open the report itself: the desktop renderer
            // denies a blob: popup and a tokenless http URL would fail the host's auth
            // gate. Render the sibling .html and let the host launch the local
            // browser. `date` arrives in the query and, from the page, in the body.
            const body = await request.body().catch(() => ({}));
            const date = String(request.url.searchParams.get('date') || body.date || '');
            const file = await findReport(date);
            if (!file) {
                request.json(404, { error: ERROR_CODES.reportNotFound, date });
                return;
            }
            const issue = reportIssueNo(await ctx.reportIndex(), file);
            const { htmlFile } = renderReportHtmlFile(file, date, issue);
            await ctx.openPath(htmlFile);
            request.json(200, { ok: true, path: htmlFile });
        },
        async 'reports.read'(request) {
            const date = request.url.searchParams.get('date') || '';
            const text = await readAny(date);
            if (text === undefined) {
                request.json(404, { error: ERROR_CODES.reportNotFound, date });
                return;
            }
            request.json(200, { date, markdown: text });
        },
        async 'reports.verify'(request) {
            // Observable checks live here, not in the prompt: a report that fails
            // these is not accepted, whatever the run claimed.
            const date = request.url.searchParams.get('date') || '';
            if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                throw badRequest('date must be YYYY-MM-DD');
            }
            const markdown = await readAny(date);
            if (markdown === undefined) {
                request.json(404, { error: ERROR_CODES.reportNotFound, date });
                return;
            }
            // Pick the category taxonomy from the report's domain (policy / tech /
            // health / digital-twin), so a non-digital-twin daily is not judged
            // against the wrong categories.
            const file = await findReport(date);
            const categories = categoriesForDomain(file ? domainOfReportFile(file) : '');
            // A monitor report is a watch list (tenders / awards / patents), not a
            // 15–25 item news digest. Passing its own kind keeps the shape checks
            // (sources, forbidden markup) without applying the daily-list bounds.
            const kind = reportCategory(basename(file || ''));
            request.json(200, { date, ...checkDailyReport(markdown, { categories, kind }) });
        },
    };
}
