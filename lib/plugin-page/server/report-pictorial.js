/**
 * Pictorial layout renderer for DTi reports — a bedtime-storybook page, rebuilt
 * from the reference storybook template (warm paper, kaiti prose, per-character
 * pinyin, chapter cards with a tinted accent, a moral card and the DSH whale
 * signing off).
 *
 * The three-band shape stays: a masthead, a content band that simply grows with
 * the story (no height cap — a long tale must not be trimmed to fit a frame),
 * and a footer. What changed is the reading experience inside: every paragraph
 * is wrapped in ruby annotations (pictorial-pinyin.ts), dialogue quotes are
 * tinted for read-aloud, and the toolbar carries a pinyin toggle (remembered in
 * localStorage) plus the moon reading-progress meter.
 *
 * The renderer stays a pure function over text: every image reference it
 * understands has already been inlined into a data URI by the caller. A
 * placeholder the writer left (`> 插画位：…`) renders as a dashed frame, so an
 * unmerged draft still previews with dignity.
 */
import { rubyHtml } from './pictorial-pinyin.js';
const HEADING = /^(#{1,4})\s+(.*)$/;
const IMAGE = /^!\[([^\]]*)\]\(([^)]+)\)\s*$/;
const PLACEHOLDER = /^插画位[:：]\s*(.*)$/;
/** Accent tint per chapter flavour, from the reference template. */
const ACCENT = {
    night: '#4a5f94', sparkle: '#b8862f', dawn: '#d8705a', moral: '#c9555e', other: '#2d7a78',
};
const SECTION_ICONS = {
    night: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.6 14.2A8.8 8.8 0 1 1 9.8 3.4a7 7 0 0 0 10.8 10.8zM16 4.5l.9 2.1 2.1.9-2.1.9L16 10.5l-.9-2.1-2.1-.9 2.1-.9z"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.1 5.9 5.9 2.1-5.9 2.1L12 18.5l-2.1-5.9L4 10.5l5.9-2.1zM19 15l1 2.6 2.6 1-2.6 1L19 22.2l-1-2.6-2.6-1 2.6-1zM4.5 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></svg>',
    dawn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 19h18M6.5 15.5a5.5 5.5 0 0 1 11 0M12 3.5v3M4.6 8.6l2 2M19.4 8.6l-2 2"/></svg>',
    moral: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.9 6.2 6.8.7-5.1 4.6 1.4 6.7L12 17.3l-6 3.4 1.4-6.7L2.3 9.4l6.8-.7z"/></svg>',
    other: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5V6a2 2 0 0 1 2-2h5.5v15.5M13.5 4H18a2 2 0 0 1 2 2v13.5M4 19.5h9.5M13.5 19.5H20"/></svg>',
};
/** Chapter flavour from its name: 夜/故事 is night, 天亮/晨 dawn, 寓意/道理 moral, 星/梦 sparkle. */
function kindOf(name, index) {
    if (/寓意|道理|启示|收获/.test(name))
        return 'moral';
    if (/夜|晚|故事|梦话/.test(name))
        return 'night';
    if (/天亮|晨|光|明/.test(name))
        return 'dawn';
    if (/星|梦|奇/.test(name))
        return 'sparkle';
    return ['night', 'sparkle', 'dawn', 'other'][index % 4];
}
/** Too-long paragraphs break at sentence ends; a child reads short breaths. */
function splitLong(p, maxlen = 120, minlen = 48) {
    if (p.length <= maxlen)
        return [p];
    const out = [];
    let buf = '';
    for (const s of p.match(/.+?(?:[。！？]+[”’]?|”|$)/g) ?? [p]) {
        if (buf.length > 0 && buf.length + s.length > maxlen && buf.length >= minlen) {
            out.push(buf);
            buf = '';
        }
        buf += s;
    }
    return buf ? out.concat([buf]) : out;
}
function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
/** An image src the page may show: data URIs and http(s) only; anything else is dropped. */
function safeArtSrc(src) {
    const trimmed = src.trim();
    return /^data:image\//.test(trimmed) || /^https?:\/\//.test(trimmed) ? trimmed : '';
}
function parsePictorial(input) {
    const lines = String(input.markdown ?? '').split('\n');
    const metaParts = [String(input.date ?? '').trim(), String(input.issue ?? '').trim()].filter(Boolean);
    const doc = { title: String(input.title ?? '').trim(), meta: metaParts.join(' · '), tagline: '', sections: [] };
    let seenMasthead = false;
    let current;
    const push = (block) => {
        if (current === undefined) {
            // Content before the first chapter still renders: an implicit nameless
            // section keeps the order instead of dropping the block silently.
            current = { name: '', kind: 'other', blocks: [] };
            doc.sections.push(current);
        }
        current.blocks.push(block);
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
                if (doc.title.length === 0)
                    doc.title = text;
                continue;
            }
            current = { name: text, kind: kindOf(text, doc.sections.length), blocks: [] };
            doc.sections.push(current);
            continue;
        }
        const art = IMAGE.exec(line);
        if (art) {
            push({ kind: 'art', text: art[1], src: safeArtSrc(art[2]) });
            continue;
        }
        if (line.startsWith('>')) {
            const note = line.replace(/^>\s*/, '');
            const placeholder = PLACEHOLDER.exec(note);
            if (placeholder) {
                push({ kind: 'placeholder', text: placeholder[1], src: '' });
                continue;
            }
            if (doc.tagline.length === 0 && current === undefined)
                doc.tagline = note;
            continue;
        }
        push({ kind: 'p', text: line, src: '' });
    }
    return doc;
}
/** The fixed mascot of the footer: the round DSH whale. */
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
const PICTORIAL_STYLE = [
    /* Standalone in a browser tab gets the night frame; embedded in the app card the page hugs it. */
    'html:has(.sp-standalone),body:has(.sp-standalone){margin:0;background:#15182b}',
    'body:has(.sp-standalone){padding:24px 16px 64px}',
    '.sp{--sp-bg:247 243 232;--ink:#3f3129;--ink-2:#6b5748;--ink-3:#8a6a4e;--accent:#4a5f94;--pad:32px;',
    '  --f-display:"Yuanti SC","YouYuan","幼圆","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif;',
    '  --f-body:"Kaiti SC","STKaiti","KaiTi","楷体","FZKai-Z03","Songti SC","Noto Serif SC",serif;',
    '  --f-py:"PingFang SC","Hiragino Sans GB","Helvetica Neue","Segoe UI",Arial,sans-serif;',
    '  position:relative;isolation:isolate;font-family:var(--f-body);color:var(--ink);background:rgb(var(--sp-bg));',
    '  font-size:16px;line-height:1.5;text-align:left;-webkit-font-smoothing:antialiased}',
    '.sp,.sp *,.sp *::before,.sp *::after{box-sizing:border-box}',
    '.sp h1,.sp h2,.sp h3,.sp p,.sp figure,.sp b,.sp i{margin:0;padding:0;font-style:normal}',
    '.sp svg{display:block}',
    '.sp-standalone{max-width:1000px;margin:0 auto;border-radius:18px;box-shadow:0 30px 70px rgba(0,0,0,.5);overflow:clip}',
    '.sp::before{content:"";position:absolute;inset:0;z-index:0;pointer-events:none;mix-blend-mode:multiply;opacity:.55;',
    '  background:url("data:image/svg+xml;utf8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'240\' height=\'240\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'.85\' numOctaves=\'2\' stitchTiles=\'stitch\'/%3E%3CfeColorMatrix values=\'0 0 0 0 0.45 0 0 0 0 0.33 0 0 0 0 0.2 0 0 0 0.14 0\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23n)\'/%3E%3C/svg%3E")}',
    '.sp-bar,.sp-main{position:relative;z-index:1}',
    /* Toolbar: brand, meta, pinyin toggle, progress moon. */
    '.sp .sp-bar{position:sticky;top:0;z-index:6;display:flex;align-items:center;gap:14px;padding:9px var(--pad);',
    '  background:rgb(var(--sp-bg)/.9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid rgba(120,90,60,.16)}',
    '.sp-emblem{flex:none;width:36px;height:36px;border-radius:50%;background:#2b3766;color:#f6dc8a;display:grid;place-items:center;box-shadow:0 4px 10px rgba(43,55,102,.25)}',
    '.sp-brand{font-family:var(--f-display);font-weight:700;font-size:20px;letter-spacing:.12em;color:#4a3226;white-space:nowrap}',
    '.sp-meta{font-family:var(--f-display);font-size:13px;letter-spacing:.12em;color:#8a6a4e;white-space:nowrap}',
    '.sp-tools{margin-left:auto;display:flex;align-items:center;gap:16px}',
    '.sp-progress{display:inline-flex;align-items:center;gap:8px;font-family:var(--f-display);font-size:13px;letter-spacing:.08em;color:#6b5748;white-space:nowrap}',
    '.sp-progress svg{width:26px;height:26px}',
    '.sp-progress.done{color:#c9555e}',
    '.sp-pinyin{display:inline-flex;align-items:center;gap:8px;font-family:var(--f-display);font-size:13px;letter-spacing:.12em;color:#4a3226;cursor:pointer;',
    '  background:#fff8ea;border:1px solid rgba(120,90,60,.28);padding:6px 8px 6px 13px;border-radius:999px;line-height:1.3;font-weight:400}',
    '.sp-pinyin i{min-width:32px;text-align:center;padding:2px 8px;border-radius:999px;background:#4a5f94;color:#fff;font-size:12px;letter-spacing:.1em}',
    '.sp.sp-nopy .sp-pinyin i{background:#b8a68f}',
    /* Masthead card: brand ribbon, title, meta, tagline. */
    '.sp-head{padding:26px var(--pad) 20px;text-align:center;border-bottom:1px solid rgba(120,90,60,.14)}',
    '.sp-ribbon{display:inline-block;font-family:var(--f-display);font-size:13px;letter-spacing:.3em;color:#fff6dc;',
    '  background:linear-gradient(90deg,#4a5f94,#2b3766);border-radius:999px;padding:6px 18px 6px 22px}',
    '.sp-title{font-family:var(--f-display);font-weight:700;font-size:clamp(21px,2.9vw,30px);letter-spacing:.1em;color:#4a3226;margin-top:12px;line-height:1.4}',
    '.sp-head-meta{margin-top:8px;font-family:var(--f-display);font-size:13px;letter-spacing:.16em;color:#8a6a4e}',
    '.sp-tagline{margin-top:14px;font-size:15px;color:#6b5748;letter-spacing:.06em}',
    /* Content: single column, kaiti prose with ruby, chapters as cards. */
    '.sp-main{padding:8px var(--pad) 36px}',
    '.sp-sec{display:flex;flex-direction:column;align-items:center;padding:34px 0 8px}',
    '.sp-h{width:100%;max-width:760px;display:flex;align-items:center;gap:12px;margin-bottom:20px}',
    '.sp-icon{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:#fff8ea;color:var(--accent);box-shadow:0 6px 14px rgba(90,60,30,.14)}',
    '.sp-icon svg{width:24px;height:24px}',
    '.sp-h b{font-family:var(--f-display);font-weight:700;font-size:25px;letter-spacing:.22em;color:#4a3226}',
    '.sp-h i{flex:1;height:0;border-top:2px dashed color-mix(in srgb,var(--accent) 42%,#e6dcc8)}',
    '.sp-text{width:100%;max-width:720px}',
    '.sp-text::after{content:"";display:block;clear:both}',
    '.sp .sp-text p{font-size:22px;line-height:2.15;letter-spacing:.04em;text-align:justify;text-indent:2em;margin:0 0 1em}',
    '.sp.sp-nopy .sp-text p{line-height:1.9}',
    '.sp-say{color:#ad4d14}',
    '.sp ruby{ruby-position:over;-webkit-ruby-position:before;ruby-align:center}',
    '.sp rt{font-family:var(--f-py);font-size:.44em;font-weight:500;color:#a38a76;letter-spacing:0}',
    /* Art: wide banner or floating side piece; the placeholder frame keeps drafts decent. */
    '.sp-fig{margin:8px 0 14px 26px;float:right;width:250px}',
    '.sp-fig-sp-left{margin:8px 26px 14px 0;float:left}',
    '.sp-fig-wide{float:none;width:100%;max-width:820px;margin:10px 0 26px}',
    '.sp-fig .sp-art,.sp-fig-wide .sp-art{line-height:0;border-radius:14px;overflow:hidden;box-shadow:0 12px 26px rgba(43,55,102,.2)}',
    '.sp-fig-wide .sp-art{border-radius:18px}',
    '.sp-fig img,.sp-fig-wide img{width:100%;height:auto;display:block}',
    '.sp-cap{font-family:var(--f-display);font-size:13px;letter-spacing:.12em;color:#8a6a4e;text-align:center;margin-top:10px;line-height:1.4}',
    '.sp-placeholder{border:2px dashed rgba(74,95,148,.45);border-radius:14px;padding:18px 16px;margin:14px 0 18px;',
    '  color:#6b5748;font-size:14.5px;text-align:center;background:#f4ecd9;font-family:var(--f-display);letter-spacing:.08em}',
    '.sp-fig .sp-placeholder{float:none;margin:8px 0}',
    /* Moral card. */
    '.sp-moral{width:100%;max-width:820px;display:flex;flex-direction:column;align-items:center;gap:22px;padding:34px 28px 30px;border-radius:22px;',
    '  background:linear-gradient(135deg,#fff7ee,#fdebe2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.9),0 16px 40px rgba(120,60,40,.14)}',
    '.sp .sp-moral .sp-text{max-width:none}',
    '.sp .sp-moral .sp-text p{font-size:23px;line-height:1.9;letter-spacing:.05em;text-align:center;text-indent:0;margin:0 0 .6em;color:#4a3226;text-wrap:balance}',
    '.sp .sp-moral .sp-text p:last-child{margin-bottom:0;color:#c9555e}',
    /* Footer. */
    '.sp-foot{padding:34px 0 20px;text-align:center;font-family:var(--f-display);color:#8a6a4e}',
    '.sp-night{font-size:22px;letter-spacing:.34em;text-indent:.34em;color:#4a3226;margin-bottom:12px}',
    '.sp-foot svg{width:170px;height:auto;margin:0 auto 10px}',
    '.sp-foot-meta{font-size:13px;letter-spacing:.22em}',
    '@media (max-width:720px){.sp{--pad:16px}',
    '  .sp .sp-bar{flex-wrap:wrap;gap:6px 12px;padding:8px 16px}.sp-brand{font-size:17px}',
    '  .sp-meta{display:none}',
    '  .sp .sp-text p{font-size:20px}.sp-h b{font-size:22px}',
    '  .sp-fig,.sp-fig-sp-left{float:none;width:min(100%,300px);margin:14px auto 18px}}',
    '@media print{.sp .sp-bar{position:static;backdrop-filter:none}.sp-pinyin,.sp-progress{display:none}}',
].join('');
/** The toolbar script: pinyin toggle (remembered) and the moon progress meter. */
const PICTORIAL_SCRIPT = [
    '(function(){',
    'var root=document.getElementById("sp");if(!root)return;',
    'try{if(window.self!==window.top){}else{root.classList.add("sp-standalone")}}catch(e){root.classList.add("sp-standalone")}',
    'var btn=root.querySelector(".sp-pinyin");',
    'var texts=Array.prototype.map.call(root.querySelectorAll(".sp-text"),function(el){',
    '  return{el:el,withPy:el.innerHTML,withoutPy:el.innerHTML.replace(/<rt>[\\s\\S]*?<\\/rt>/g,"").replace(/<\\/?ruby>/g,"")}});',
    'var saved=null;try{saved=localStorage.getItem("dti-pinyin")}catch(e){}',
    'if(saved==="off")root.classList.add("sp-nopy");',
    'function syncPy(){var off=root.classList.contains("sp-nopy");',
    '  texts.forEach(function(t){t.el.innerHTML=off?t.withoutPy:t.withPy});',
    '  if(btn){btn.querySelector("i").textContent=off?"关":"开";btn.setAttribute("aria-pressed",String(!off))}}',
    'if(btn)btn.addEventListener("click",function(){root.classList.toggle("sp-nopy");',
    '  try{localStorage.setItem("dti-pinyin",root.classList.contains("sp-nopy")?"off":"on")}catch(e){}syncPy()});',
    'syncPy();',
    'var lit=root.querySelector("#spLitRect"),pct=root.querySelector("#spPct"),prog=root.querySelector("#spProgress");',
    'if(lit&&pct&&prog){var BG0=[247,243,232],BG1=[252,241,228],sc=null;',
    '  function findScroller(){for(var p=root.parentElement;p&&p!==document.body;p=p.parentElement){',
    '    var s=getComputedStyle(p);if(/(auto|scroll)/.test(s.overflowY)&&p.scrollHeight>p.clientHeight+1)return p}return null}',
    '  var ticking=false;',
    '  function update(){ticking=false;var rect=root.getBoundingClientRect();',
    '    var ref=sc?sc.getBoundingClientRect().top:0;var visible=sc?sc.clientHeight:window.innerHeight;',
    '    var dist=rect.height-visible;var p=dist>0?Math.min(1,Math.max(0,(ref-rect.top)/dist)):1;',
    '    lit.setAttribute("x",(25-22*p).toFixed(2));lit.setAttribute("width",(22*p).toFixed(2));',
    '    pct.textContent=p>=0.98?"晚安":Math.round(p*100)+"%";prog.classList.toggle("done",p>=0.98);',
    '    root.style.setProperty("--sp-bg",[0,1,2].map(function(k){return Math.round(BG0[k]+(BG1[k]-BG0[k])*p)}).join(" "))}',
    '  function req(){if(!ticking){ticking=true;requestAnimationFrame(update)}}',
    '  function reset(){sc=findScroller();req()}',
    '  window.addEventListener("scroll",req,true);window.addEventListener("resize",reset);',
    '  window.addEventListener("load",reset);setTimeout(reset,300);reset()}',
    '})();',
].join('');
function sectionHtml(section, accent, icon) {
    const head = section.name
        ? '<h2 class="sp-h"><span class="sp-icon">' + icon + '</span><b>' + escapeHtml(section.name)
            + '</b><i aria-hidden="true"></i></h2>'
        : '';
    // The moral card centres its sentences; everything else is flowing prose.
    const paras = [];
    const arts = [];
    for (const block of section.blocks) {
        if (block.kind === 'p')
            paras.push(...splitLong(block.text).map(chunk => '<p>' + rubyHtml(chunk) + '</p>'));
        else if (block.kind === 'art') {
            if (!block.src)
                continue;
            const wide = /通栏/.test(block.text);
            const cls = wide ? 'sp-fig-wide' : 'sp-fig';
            arts.push('<figure class="' + cls + '"><div class="sp-art"><img src="' + escapeHtml(block.src)
                + '" alt="' + escapeHtml(block.text) + '" loading="lazy"/></div>'
                + (block.text && !wide ? '<figcaption class="sp-cap">' + escapeHtml(block.text) + '</figcaption>' : '') + '</figure>');
        }
        else {
            arts.push('<div class="sp-placeholder">插画位：' + escapeHtml(block.text) + '</div>');
        }
    }
    const body = '<div class="sp-text">' + paras.join('') + arts.filter(a => a.startsWith('<figure')).join('') + '</div>'
        + arts.filter(a => a.startsWith('<div class="sp-placeholder"')).join('');
    const isMoral = section.kind === 'moral';
    const inner = isMoral
        ? '<div class="sp-moral"><div class="sp-text">' + paras.join('') + arts.filter(a => a.startsWith('<figure')).join('') + '</div></div>'
        : body;
    return '<section class="sp-sec" style="--accent:' + accent + '"><div class="sp-h-wrap">' + head + inner + '</div></section>';
}
/**
 * The storybook page: toolbar (brand, pinyin toggle, moon progress), masthead,
 * chapter sections and the whale footer. Long stories simply make the page
 * longer: the content band is the page, the masthead and footer ride its ends.
 */
export function renderPictorialHtml(input = {}) {
    const doc = parsePictorial(input);
    const title = doc.title || '今晚的画报';
    const sections = doc.sections.map(section => sectionHtml(section, ACCENT[section.kind] ?? ACCENT.other, SECTION_ICONS[section.kind] ?? SECTION_ICONS.other)).join('\n');
    const footMeta = [escapeHtml(doc.meta), '明晚见'].filter(Boolean).join(' · ');
    return '<!doctype html><html lang="zh"><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width,initial-scale=1">'
        + '<title>' + escapeHtml(title) + '</title><style>' + PICTORIAL_STYLE + '</style></head><body>'
        + '<div class="sp" id="sp">'
        + '<header class="sp-bar"><span class="sp-emblem" aria-hidden="true">'
        + '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.6 14.2A8.8 8.8 0 1 1 9.8 3.4a7 7 0 0 0 10.8 10.8zM16 4.5l.9 2.1 2.1.9-2.1.9L16 10.5l-.9-2.1-2.1-.9 2.1-.9z"/></svg></span>'
        + '<b class="sp-brand">DTi 画报</b><span class="sp-meta">' + escapeHtml(doc.meta) + '</span>'
        + '<span class="sp-tools">'
        + '<span class="sp-progress" id="spProgress" title="读到哪儿，月亮就圆到哪儿">'
        + '<svg viewBox="0 0 28 28" aria-hidden="true"><defs><clipPath id="spLit"><rect id="spLitRect" x="25" y="0" width="0" height="28"/></clipPath>'
        + '<radialGradient id="spMoon" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#fff7d6"/><stop offset="1" stop-color="#f0c860"/></radialGradient></defs>'
        + '<circle cx="14" cy="14" r="11" fill="#e2dac5"/><circle cx="14" cy="14" r="11" fill="url(#spMoon)" clip-path="url(#spLit)"/>'
        + '<circle cx="14" cy="14" r="11" fill="none" stroke="#b9a880" stroke-width="1.2"/></svg><b id="spPct">0%</b></span>'
        + '<button class="sp-pinyin" id="spPinyin" type="button" aria-pressed="true">拼音<i>开</i></button>'
        + '</span></header>'
        + '<main class="sp-main">'
        + '<div class="sp-head"><span class="sp-ribbon">今晚的故事</span>'
        + '<h1 class="sp-title">' + escapeHtml(title) + '</h1>'
        + (doc.meta ? '<div class="sp-head-meta">' + escapeHtml(doc.meta) + '</div>' : '')
        + (doc.tagline ? '<p class="sp-tagline">' + escapeHtml(doc.tagline) + '</p>' : '')
        + '</div>'
        + sections
        + '<footer class="sp-foot"><p class="sp-night">晚安，做个好梦</p>' + FISH_SVG
        + '<p class="sp-foot-meta">DSH 大肥鱼 · ' + footMeta + '</p></footer>'
        + '</main></div><script>' + PICTORIAL_SCRIPT + '</script></body></html>';
}
