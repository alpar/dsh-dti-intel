/**
 * Pictorial layout renderer for DTi reports — the picture-card counterpart of
 * the newspaper front page (report-newspaper.ts).
 *
 * A pictorial is one long card in three fixed bands: a masthead, a content
 * band that simply grows with the story (no height cap — a long tale must not
 * be trimmed to fit a frame), and a signature footer with the mascot. The
 * writer owns the words, the painter owns the art, and the lead merges them;
 * this renderer only decides how the merged markdown looks, so it stays a pure
 * function over text: every image reference it understands has already been
 * inlined into a data URI by the caller. A placeholder line the writer left
 * (`> 插画位：…`) renders as a soft dashed frame, so an unmerged draft still
 * previews with dignity instead of losing a block.
 *
 * Kept out of `reports.ts` for the same reason the newspaper renderer is: one
 * file per layout, both under the source-size budget.
 */
/** The fixed mascot of every pictorial footer: the round DSH whale. */
const FISH_SVG = [
    '<svg viewBox="0 0 220 130" role="img" aria-label="DSH 大肥鱼" xmlns="http://www.w3.org/2000/svg">',
    '<defs><linearGradient id="dti-fish-body" x1="0" y1="0" x2="1" y2="1">',
    '<stop offset="0" stop-color="#3b82f6"/><stop offset="1" stop-color="#1e3a8a"/></linearGradient></defs>',
    '<path d="M156 74q22-18 30-10-6 20-24 26z" fill="#1e40af"/>',
    '<path d="M74 34q18-16 40-4z" fill="#1e40af"/>',
    '<ellipse cx="98" cy="76" rx="58" ry="40" fill="url(#dti-fish-body)"/>',
    '<ellipse cx="108" cy="94" rx="34" ry="18" fill="#dbeafe" opacity="0.75"/>',
    '<circle cx="72" cy="62" r="11" fill="#fff"/><circle cx="70" cy="63" r="5.5" fill="#0f172a"/>',
    '<circle cx="66.5" cy="59.5" r="2" fill="#fff"/>',
    '<ellipse cx="96" cy="78" rx="6" ry="3.5" fill="#f9a8d4" opacity="0.85"/>',
    '<path d="M56 82q8 6 18 3" stroke="#0f172a" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    '<circle cx="186" cy="44" r="7" fill="none" stroke="#93c5fd" stroke-width="2.4"/>',
    '<circle cx="200" cy="26" r="4.5" fill="none" stroke="#93c5fd" stroke-width="2.2"/>',
    '<circle cx="188" cy="12" r="3" fill="none" stroke="#bfdbfe" stroke-width="2"/>',
    '<path d="M28 108q26 10 54 2M96 116q30 8 62 0" stroke="#bfdbfe" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.8"/>',
    '</svg>',
].join('');
function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
/** Inline markdown the pictorial body allows: bold and links. Everything else is text. */
function inlineMd(text) {
    let out = escapeHtml(text);
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    return out;
}
const HEADING = /^(#{1,4})\s+(.*)$/;
const IMAGE = /^!\[([^\]]*)\]\(([^)]+)\)\s*$/;
const PLACEHOLDER = /^插画位[:：]\s*(.*)$/;
/**
 * Parse the merged markdown into the three bands. Only the first `##` heading
 * is the masthead title (the contract opens with exactly one); later `##`s
 * degrade to sections, so a drifted report still renders instead of vanishing.
 */
function parsePictorial(input) {
    const lines = String(input.markdown ?? '').split('\n');
    let title = String(input.title ?? '').trim();
    const metaParts = [String(input.date ?? '').trim(), String(input.issue ?? '').trim()].filter(Boolean);
    const doc = { title, meta: metaParts.join(' · '), intro: [], sections: [], footerArt: [] };
    let current;
    // The contract opens with exactly one `##` masthead title. Absorb the first
    // one into the header even when the caller passed a title (same words, or the
    // header would show the title twice: once as the masthead, once as a section).
    let seenMasthead = false;
    const push = (line) => {
        if (current === undefined)
            doc.intro.push(line);
        else
            current.paras.push(line);
    };
    for (const raw of lines) {
        const line = raw.trim();
        if (line.length === 0)
            continue;
        const heading = HEADING.exec(line);
        if (heading) {
            const text = heading[2].trim();
            if (heading[1].length <= 2 && !seenMasthead) {
                seenMasthead = true;
                if (title.length === 0)
                    doc.title = text;
                continue;
            }
            current = { name: text, paras: [], arts: [] };
            doc.sections.push(current);
            continue;
        }
        const art = IMAGE.exec(line);
        if (art) {
            const tag = '<figure class="dti-pictorial-art"><img src="' + escapeHtml(art[2].trim())
                + '" alt="' + escapeHtml(art[1]) + '" loading="lazy"/></figure>';
            if (current === undefined)
                doc.footerArt.push(tag);
            else
                current.arts.push(tag);
            continue;
        }
        if (line.startsWith('>')) {
            const note = line.replace(/^>\s*/, '');
            const placeholder = PLACEHOLDER.exec(note);
            if (placeholder) {
                const frame = '<div class="dti-pictorial-placeholder">插画位：' + inlineMd(placeholder[1]) + '</div>';
                if (current === undefined)
                    doc.intro.push(frame);
                else
                    current.arts.push(frame);
                continue;
            }
            // The moral-of-the-night quote is body prose, not a cite card: pictorial
            // quotes read as highlighted lines inside the section they follow.
            push('<p class="dti-pictorial-quote">' + inlineMd(note) + '</p>');
            continue;
        }
        push('<p>' + inlineMd(line) + '</p>');
    }
    return doc;
}
const PICTORIAL_STYLE = [
    ':root{--p-ink:#17325c;--p-ink-2:#5b74a2;--p-page-a:#eaf2ff;--p-page-b:#dbe9ff;--p-card:#ffffff;',
    '--p-accent:#2563eb;--p-deep:#1e3a8a;--p-line:#c9dbf8;--p-soft:#f2f7ff;--p-quote-bg:#eaf2ff;}',
    '*{box-sizing:border-box;margin:0;padding:0}',
    'body{background:linear-gradient(160deg,var(--p-page-a),var(--p-page-b));font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;',
    'color:var(--p-ink);padding:28px 12px 40px;display:flex;justify-content:center;}',
    /* The card is the page: the content band has no height cap, so a long story
       stretches the card instead of being cut. */
    'article.dti-pictorial{width:100%;max-width:720px;background:var(--p-card);border-radius:26px;',
    'box-shadow:0 18px 50px rgba(30,58,138,.16);overflow:hidden;}',
    'header.dti-pictorial-head{padding:30px 34px 22px;border-bottom:1px solid var(--p-line);',
    'background:linear-gradient(180deg,#f6faff,#ffffff);text-align:center;}',
    '.dti-pictorial-brand{display:inline-block;font-size:12px;letter-spacing:.35em;color:#fff;',
    'background:linear-gradient(90deg,#3b82f6,var(--p-deep));border-radius:999px;padding:5px 16px 5px 19px;}',
    'h1.dti-pictorial-title{font-size:27px;line-height:1.4;color:var(--p-deep);margin-top:14px;font-weight:700;}',
    '.dti-pictorial-meta{margin-top:8px;font-size:13px;color:var(--p-ink-2);letter-spacing:.08em;}',
    'main.dti-pictorial-body{padding:26px 34px 8px;}',
    'section.dti-pictorial-section{margin-bottom:26px;}',
    'h2.dti-pictorial-section-name{display:flex;align-items:center;gap:10px;font-size:19px;color:var(--p-accent);margin-bottom:14px;}',
    'h2.dti-pictorial-section-name::before{content:"";width:10px;height:10px;border-radius:50%;',
    'background:linear-gradient(135deg,#60a5fa,var(--p-deep));flex:none;}',
    'p{font-size:16.5px;line-height:1.95;text-indent:2em;margin-bottom:12px;}',
    'p:first-of-type{text-indent:0;}',
    '.dti-pictorial-quote{background:var(--p-quote-bg);border-radius:14px;padding:12px 16px;text-indent:0;',
    'color:var(--p-deep);font-size:15.5px;}',
    'figure.dti-pictorial-art{margin:14px 0 18px;text-align:center;}',
    'figure.dti-pictorial-art img{max-width:100%;border-radius:18px;box-shadow:0 10px 26px rgba(30,58,138,.14);}',
    '.dti-pictorial-placeholder{border:2px dashed #9dbdf3;border-radius:16px;padding:18px 16px;margin:14px 0 18px;',
    'color:var(--p-ink-2);font-size:14.5px;text-align:center;background:var(--p-soft);}',
    'footer.dti-pictorial-foot{border-top:1px solid var(--p-line);padding:20px 34px 26px;text-align:center;',
    'background:linear-gradient(180deg,#ffffff,#f2f7ff);}',
    '.dti-pictorial-foot svg{width:190px;height:auto;display:block;margin:0 auto 6px;}',
    '.dti-pictorial-sign{font-size:12.5px;color:var(--p-ink-2);letter-spacing:.14em;}',
    '@media (max-width:520px){header.dti-pictorial-head,main.dti-pictorial-body,footer.dti-pictorial-foot{padding-left:20px;padding-right:20px;}',
    'h1.dti-pictorial-title{font-size:23px;}p{font-size:16px;}}',
    '@media (prefers-color-scheme:dark){:root{--p-ink:#dbe7fb;--p-ink-2:#8ea6cd;--p-page-a:#101725;--p-page-b:#0c1220;',
    '--p-card:#161e2e;--p-line:#273349;--p-soft:#1b2436;--p-quote-bg:#1c2a44;}',
    'header.dti-pictorial-head{background:linear-gradient(180deg,#182236,#161e2e);}',
    'footer.dti-pictorial-foot{background:linear-gradient(180deg,#161e2e,#141c2b);}}',
].join('');
/**
 * The pictorial HTML document. Long stories simply make the card longer: the
 * content band is the page, the masthead and footer ride its ends.
 */
export function renderPictorialHtml(input = {}) {
    const doc = parsePictorial(input);
    const sections = doc.sections.map(section => '<section class="dti-pictorial-section"><h2 class="dti-pictorial-section-name">'
        + inlineMd(section.name) + '</h2>' + section.paras.join('') + section.arts.join('') + '</section>');
    const intro = doc.intro.length > 0
        ? '<div class="dti-pictorial-intro">' + doc.intro.join('') + '</div>'
        : '';
    const body = intro + sections.join('');
    // An image outside every section is a footer piece (typically the merged
    // mascot art); it rides above the built-in whale, never replaces it.
    const arts = doc.footerArt.join('');
    return '<!doctype html><html lang="zh"><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width,initial-scale=1">'
        + '<title>' + escapeHtml(doc.title || '画报') + '</title><style>' + PICTORIAL_STYLE + '</style></head><body>'
        + '<article class="dti-pictorial">'
        + '<header class="dti-pictorial-head"><span class="dti-pictorial-brand">DTi 画报</span>'
        + '<h1 class="dti-pictorial-title">' + escapeHtml(doc.title || '今晚的画报') + '</h1>'
        + (doc.meta ? '<div class="dti-pictorial-meta">' + escapeHtml(doc.meta) + '</div>' : '')
        + '</header>'
        + '<main class="dti-pictorial-body">' + body + '</main>'
        + '<footer class="dti-pictorial-foot">' + arts + FISH_SVG
        + '<div class="dti-pictorial-sign">DSH 大肥鱼 · 讲个晚安故事给你</div>'
        + '</footer>'
        + '</article></body></html>';
}
