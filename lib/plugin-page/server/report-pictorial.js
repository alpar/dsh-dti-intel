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
import { readFileSync } from 'node:fs';
import { rubyHtml } from './pictorial-pinyin.js';
import { pictorialWhalePath } from '../../paths.js';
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
/**
 * Character-pair overlap between an art caption and a paragraph: a scene
 * caption like 「小棠趴在窗台看小麻雀」 shares 「小棠」「窗台」「麻雀」 with the
 * paragraph that describes that scene, and almost none with the others.
 */
function wrapScore(label, text) {
    const grams = new Set();
    for (let i = 0; i < label.length - 1; i++)
        grams.add(label.slice(i, i + 2));
    if (grams.size === 0)
        return 0;
    let hit = 0;
    for (const gram of grams)
        if (text.includes(gram))
            hit++;
    return hit / grams.size;
}
/**
 * Pictures land in the middle of the prose they illustrate, wherever the
 * writer happened to leave the reference line. Each art's caption is matched
 * against the section's paragraphs; a match moves the art onto that paragraph
 * (rendered inside its wrapped lines), an unmatched art falls back to the
 * section tail right before the final paragraph so the closing sentences
 * still wrap it.
 */
function weaveArts(blocks) {
    const attached = new Map();
    const consumed = new Set();
    for (let a = 0; a < blocks.length; a++) {
        const art = blocks[a];
        if (art.kind !== 'art')
            continue;
        let best = -1;
        let bestScore = 0;
        for (let p = 0; p < blocks.length; p++) {
            if (p === a || blocks[p].kind !== 'p')
                continue;
            const score = wrapScore(art.text, blocks[p].text);
            if (score > bestScore) {
                bestScore = score;
                best = p;
            }
        }
        if (best >= 0) {
            const host = blocks[best];
            const list = attached.get(host) ?? [];
            list.push(art);
            attached.set(host, list);
            consumed.add(a);
        }
    }
    const order = [];
    const leftover = [];
    for (let i = 0; i < blocks.length; i++) {
        const block = blocks[i];
        if (block.kind === 'art') {
            if (!consumed.has(i))
                leftover.push(block);
            continue;
        }
        order.push(block);
    }
    // Unmatched arts keep the wrap guarantee: before the final paragraph.
    if (leftover.length > 0) {
        const tailP = order.reduce((acc, b, i) => (b.kind === 'p' ? i : acc), -1);
        if (tailP >= 0)
            order.splice(tailP, 0, ...leftover);
        else
            order.push(...leftover);
    }
    return { order, attached };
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
            // The placement marker rides in the alt text so the md stays a plain
            // image reference: `![scene|通栏](…)` spans the column, `![scene|左](…)`
            // floats left, and the bare form is a right-floating side piece the
            // story wraps around — the default the pictorial asks writers for.
            let label = art[1];
            let layout;
            if (label.includes('通栏')) {
                layout = 'wide';
                label = label.replace(/\|?\s*通栏/g, '');
            }
            else if (/左/.test(label)) {
                layout = 'left';
                label = label.replace(/\|?\s*左/g, '');
            }
            push({ kind: 'art', text: label.trim(), src: safeArtSrc(art[2]), layout });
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
/** Candle glow, stars and wave bands behind the footer card (tiny, static). */
const FOOT_DECOR = [
    '<svg class="sp-foot-decor" viewBox="0 0 720 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">',
    '<defs><radialGradient id="footGlow" cx=".78" cy=".16" r=".62"><stop offset="0" stop-color="#fff3c9" stop-opacity=".22"/>',
    '<stop offset="1" stop-color="#fff3c9" stop-opacity="0"/></radialGradient></defs>',
    '<rect width="720" height="320" fill="url(#footGlow)"/>',
    '<circle cx="588" cy="96" r="28" fill="#f6dc8a"/><circle cx="578" cy="90" r="24" fill="#2c3f73" opacity=".55"/>',
    '<path d="M120 76l5 12 12 5 -12 5 -5 12 -5-12 -12-5 12-5z" fill="#f6dc8a" opacity=".9"/>',
    '<path d="M500 150l4 10 10 4 -10 4 -4 10 -4-10 -10-4 10-4z" fill="#f6dc8a" opacity=".8"/>',
    '<path d="M648 196l3.5 9 9 3.5 -9 3.5 -3.5 9 -3.5-9 -9-3.5 9-3.5z" fill="#f6dc8a" opacity=".75"/>',
    '<circle cx="96" cy="172" r="12" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>',
    '<circle cx="638" cy="150" r="8" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.3)" stroke-width="1.3"/>',
    '<circle cx="540" cy="220" r="5" fill="rgba(255,255,255,.1)"/>',
    '<path d="M0 262 Q120 236 240 260 T480 258 T720 262 L720 320 L0 320 Z" fill="#1c2750" opacity=".5"/>',
    '<path d="M0 284 Q140 262 280 282 T560 280 T720 284 L720 320 L0 320 Z" fill="#182244" opacity=".55"/></svg>',
].join('');
/**
 * The detailed shipped whale vector (~220 KB of path data, too big for a
 * source constant), read once per process and inlined into every rendered
 * page so the saved file stays self-contained. A missing asset — a partial
 * install, a test checkout without `preset/` — falls back to the small
 * built-in mascot rather than losing the footer.
 */
let whaleCache;
function whaleSvg() {
    if (whaleCache !== undefined)
        return whaleCache;
    try {
        whaleCache = readFileSync(pictorialWhalePath(), 'utf8').trim();
    }
    catch {
        whaleCache = FISH_SVG;
    }
    return whaleCache;
}
const PICTORIAL_STYLE = [
    /* Standalone in a browser tab gets the night frame; embedded in the app card the page hugs it.
       The body margin is always zero: the :has rule only covers the standalone tab, and an iframe
       embed would otherwise show the browser's default 8px gutter. */
    'body{margin:0}',
    'html:has(.sp-standalone),body:has(.sp-standalone){margin:0;background:#15182b}',
    'body:has(.sp-standalone){padding:0}',
    '.sp{--sp-bg:247 243 232;--ink:#3f3129;--ink-2:#6b5748;--ink-3:#8a6a4e;--accent:#4a5f94;--pad:16px;',
    '  --f-display:"Yuanti SC","YouYuan","幼圆","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif;',
    '  --f-body:"Kaiti SC","STKaiti","KaiTi","楷体","FZKai-Z03","Songti SC","Noto Serif SC",serif;',
    '  --f-py:"PingFang SC","Hiragino Sans GB","Helvetica Neue","Segoe UI",Arial,sans-serif;',
    '  position:relative;isolation:isolate;font-family:var(--f-body);color:var(--ink);background:rgb(var(--sp-bg));',
    '  font-size:16px;line-height:1.5;text-align:left;-webkit-font-smoothing:antialiased}',
    '.sp,.sp *,.sp *::before,.sp *::after{box-sizing:border-box}',
    '.sp h1,.sp h2,.sp h3,.sp p,.sp figure,.sp b,.sp i{margin:0;padding:0;font-style:normal}',
    '.sp svg{display:block}',
    '.sp-standalone{max-width:1280px;padding:28px 0 48px;margin:0 auto;border-radius:18px;box-shadow:0 30px 70px rgba(0,0,0,.5);overflow:clip}',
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
    '.sp-ribbon{display:inline-flex;align-items:center;gap:9px;font-family:var(--f-display);font-size:13px;letter-spacing:.3em;text-indent:.3em;color:#4a3226;',
    '  background:linear-gradient(135deg,#fff8ea 0%,#f3e6cf 100%);border:1px solid rgba(185,168,128,.5);border-radius:999px;padding:8px 22px 8px 18px;',
    '  box-shadow:0 6px 14px rgba(120,90,60,.14),inset 0 1px 0 rgba(255,255,255,.7)}',
    '.sp-ribbon::before{content:"✦";color:#c9a24a;font-size:12px;letter-spacing:0;text-indent:0}',
    '.sp-title{font-family:var(--f-display);font-weight:700;font-size:clamp(21px,2.9vw,30px);letter-spacing:.1em;color:#4a3226;margin-top:12px;line-height:1.4}',
    '.sp-head-meta{margin-top:8px;font-family:var(--f-display);font-size:13px;letter-spacing:.16em;color:#8a6a4e}',
    '.sp-tagline{margin-top:14px;font-size:15px;color:#6b5748;letter-spacing:.06em}',
    /* Content: single column, kaiti prose with ruby, chapters as cards. */
    '.sp-main{padding:8px var(--pad) 36px}',
    '.sp-sec{display:flex;flex-direction:column;align-items:center;padding:34px 20px 8px}',
    '.sp-h{width:100%;max-width:1100px;display:flex;align-items:center;gap:12px;margin-bottom:20px}',
    '.sp-icon{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:#fff8ea;color:var(--accent);box-shadow:0 6px 14px rgba(90,60,30,.14)}',
    '.sp-icon svg{width:24px;height:24px}',
    '.sp-h b{font-family:var(--f-display);font-weight:700;font-size:25px;letter-spacing:.22em;color:#4a3226}',
    '.sp-h i{flex:1;height:0;border-top:2px dashed color-mix(in srgb,var(--accent) 42%,#e6dcc8)}',
    '.sp-text{width:100%;max-width:1200px;padding:0 10px}',
    '.sp-text::after{content:"";display:block;clear:both}',
    '.sp .sp-text p{font-size:25px;line-height:2.15;/*letter-spacing:.04em;*/text-align:justify;text-indent:2em;margin:0 0 .5em}',
    '.sp.sp-nopy .sp-text p{line-height:1.9}',
    '.sp-say{color:#ad4d14}',
    '.sp ruby{ruby-position:over;-webkit-ruby-position:before;ruby-align:center}',
    '.sp rt{font-family:var(--f-py);font-size:.46em;font-weight:500;color:#a38a76;letter-spacing:0}',
    /* Art: floating side piece the prose wraps around; the placeholder frame keeps drafts decent.
       The wide inner margins keep every text line, ruby included, clear of the picture edge. */
    '.sp-fig{margin:12px 0 20px 32px;float:right;width:450px}',
    '.sp-fig-sp-left{margin:12px 32px 20px 0;float:left}',
    '.sp-fig-wide{float:none;width:100%;max-width:820px;margin:14px 0 26px}',
    '.sp-fig .sp-art,.sp-fig-wide .sp-art{margin:15px;line-height:0;border-radius:14px;overflow:hidden;box-shadow:0 12px 26px rgba(43,55,102,.2)}',
    '.sp-fig-wide .sp-art{border-radius:18px}',
    '.sp-fig img,.sp-fig-wide img{width:100%;height:auto;display:block;}',
    '.sp-cap{font-family:var(--f-display);font-size:13px;letter-spacing:.12em;color:#8a6a4e;text-align:center;margin-top:10px;line-height:1.4}',
    '.sp-placeholder{border:2px dashed rgba(74,95,148,.45);border-radius:14px;padding:18px 16px;margin:14px 0 18px;',
    '  color:#6b5748;font-size:14.5px;text-align:center;background:#f4ecd9;font-family:var(--f-display);letter-spacing:.08em}',
    '.sp-fig .sp-placeholder{float:none;margin:8px 0}',
    /* Moral card. */
    '.sp-moral{width:100%;max-width:940px;display:flex;flex-direction:column;align-items:center;gap:22px;padding:34px 28px 30px;border-radius:22px;',
    '  background:linear-gradient(135deg,#fff7ee,#fdebe2);box-shadow:inset 0 0 0 1px rgba(255,255,255,.9),0 16px 40px rgba(120,60,40,.14)}',
    '.sp .sp-moral .sp-text{max-width:none}',
    '.sp .sp-moral .sp-text p{/*font-size:27px;letter-spacing:.05em;*/line-height:1.9;text-align:center;text-indent:0;margin:0 0 .6em;color:#4a3226;text-wrap:balance}',
    '.sp .sp-moral .sp-text p:last-child{margin-bottom:0;color:#c9555e}',
    /* Footer: a deep-night card, candle glow and stars behind, whale on the right. */
    '.sp-foot{padding:34px 0 20px;font-family:var(--f-display);color:#8a6a4e}',
    '.sp-foot-card{position:relative;isolation:isolate;overflow:hidden;border-radius:26px;padding:30px 30px 20px;border:1px solid rgba(255,255,255,.16);',
    '  background:linear-gradient(135deg,#222f5b 0%,#2c3f73 52%,#3a568c 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 20px 44px rgba(35,48,92,.28)}',
    '.sp-foot-decor{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}',
    '.sp-foot-inner{position:relative;z-index:2;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px;align-items:end}',
    '.sp-foot-copy{text-align:left;color:#f6efdd}',
    '.sp-foot-badge{display:inline-block;font-size:12.5px;letter-spacing:.24em;color:#f6dc8a;background:rgba(246,220,138,.14);border:1px solid rgba(246,220,138,.34);',
    '  border-radius:999px;padding:5px 14px 5px 16px;margin-bottom:14px}',
    '.sp-night{font-size:26px;letter-spacing:.3em;color:#fff8ea;margin:0 0 10px;font-weight:700}',
    '.sp-foot-sub{font-size:15px;letter-spacing:.06em;line-height:1.7;color:rgba(246,239,221,.84)}',
    '.sp-foot-art{display:flex;justify-content:flex-end;align-items:flex-end;margin-top:0}',
    '.sp-foot-art svg{width:380px;max-width:92%;height:auto;filter:drop-shadow(0 10px 18px rgba(10,18,40,.35));transform:none}',
    '.sp-foot-meta{margin-top:16px;text-align:center;font-size:13px;letter-spacing:.22em}',
    '@media (max-width:720px){.sp-foot-inner{grid-template-columns:1fr;gap:12px}.sp-foot-copy{text-align:center}',
    '  .sp-foot-art{margin-top:0;padding-top:2px;justify-content:center}.sp-foot-art svg{width:258px;max-width:82%;transform:none}.sp-foot-sub{text-align:center}}',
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
    // Each picture is woven into the paragraph its caption describes: the
    // paragraph's own wrapped lines flow around it. Paragraphs and arts grouped
    // apart — or arts left wherever the reference line happened to sit — left
    // pictures floating after the last line with nothing wrapping them.
    const { order, attached } = weaveArts(section.blocks);
    const flow = [];
    const moralFigures = [];
    const figureOf = (block) => {
        const cls = block.layout === 'wide' ? 'sp-fig-wide'
            : block.layout === 'left' ? 'sp-fig sp-fig-sp-left'
                : 'sp-fig';
        return '<figure class="' + cls + '"><div class="sp-art"><img src="' + escapeHtml(block.src)
            + '" alt="' + escapeHtml(block.text) + '" loading="lazy"/></div>'
            + (block.text && block.layout !== 'wide' ? '<figcaption class="sp-cap">' + escapeHtml(block.text) + '</figcaption>' : '') + '</figure>';
    };
    for (const block of order) {
        if (block.kind === 'p') {
            // A picture-book page has no bold markers: any `**` a writer slipped in
            // would show up as literal stars between the ruby characters.
            const lines = splitLong(block.text).map(chunk => '<p>' + rubyHtml(chunk.replace(/\*\*/g, '')) + '</p>');
            const arts = attached.get(block) ?? [];
            // The picture sits in the front fifth of the paragraph it illustrates:
            // the eye meets the scene as the prose starts, then the wrapped lines
            // flow around it. The moral section always leads with its picture,
            // before the very first sentence.
            if (section.kind === 'moral') {
                for (const art of arts)
                    moralFigures.push(figureOf(art));
                flow.push(...lines);
            }
            else if (arts.length > 0 && lines.length > 0) {
                const mixed = [];
                let a = 0;
                const cut = Math.floor(lines.length * 0.2);
                for (let l = 0; l < lines.length; l++) {
                    if (l === cut)
                        while (a < arts.length)
                            mixed.push(figureOf(arts[a++]));
                    mixed.push(lines[l]);
                }
                while (a < arts.length)
                    mixed.push(figureOf(arts[a++]));
                flow.push(...mixed);
            }
            else {
                flow.push(...lines);
                for (const art of arts)
                    flow.push(figureOf(art));
            }
        }
        else if (block.kind === 'art') {
            if (!block.src)
                continue;
            flow.push(figureOf(block));
        }
        else {
            flow.push('<div class="sp-placeholder">插画位：' + escapeHtml(block.text) + '</div>');
        }
    }
    const inner = section.kind === 'moral'
        ? '<div class="sp-moral"><div class="sp-text">' + moralFigures.join('') + flow.join('') + '</div></div>'
        : '<div class="sp-text">' + flow.join('') + '</div>';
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
        + '<footer class="sp-foot"><div class="sp-foot-card">' + FOOT_DECOR
        + '<div class="sp-foot-inner"><div class="sp-foot-copy"><span class="sp-foot-badge">🌙 晚安时间</span>'
        + '<p class="sp-night">晚安，做个好梦</p>'
        + '<p class="sp-foot-sub">故事合上了，跟大肥鱼一起轻轻闭上眼睛，明天再接着讲新的。</p></div>'
        + '<div class="sp-foot-art">' + whaleSvg() + '</div></div></div>'
        + '<p class="sp-foot-meta">DSH 大肥鱼 · ' + footMeta + '</p></footer>'
        + '</main></div><script>' + PICTORIAL_SCRIPT + '</script></body></html>';
}
