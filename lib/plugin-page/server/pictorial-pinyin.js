/**
 * Pinyin annotation for the pictorial layout — the Node-side counterpart of the
 * reference storybook pipeline's annotator.
 *
 * Every story paragraph renders with per-character ruby so a child can read it
 * aloud. The readings come from pinyin-pro (phrase dictionary included), then
 * the same spoken-Chinese rules the reference pipeline applies on top of its
 * dictionary run over the result: 一/不 tone sandhi, the neutral-tone particles
 * （了 的 得 着 地 都）, the potential-complement 不, and the r-coloring merge
 * （一会儿）. Polyphone corrections ride on the phrase dictionary plus two
 * hardcoded word tables copied from the reference; per-day fixups are not
 * part of the renderer — a writer fixes a wrong reading by rewording.
 *
 * Pure functions over text. `annotate` returns one reading per character
 * (tone-marked, '' for non-Han); `rubyHtml` wraps them in <ruby> markup with
 * dialogue tinting, ready to drop into the pictorial page.
 */
import { pinyin, convert } from 'pinyin-pro';
const HAN = /[\u4e00-\u9fff]/;
const PARTICLES = {
    的: ['de0', new Set(['di1', 'di2', 'di4'])],
};
// 了 reads liǎo only inside a fixed set of words (了不起 / 了解 / 忘不了 …). A
// sliding window cannot decide this: over an unknown combination pinyin-pro
// falls back to the standalone default liao3, which then "confirms" itself as
// a dictionary hit. So 了 matches a word whitelist and is neutral elsewhere.
const LIAO_WORDS = ['了不起', '了解', '受不了', '不得了', '没完没了', '忘不了', '一了百了', '了却', '了结', '一目了然', '直截了当'];
const DE_FULL = new Set('得到 取得 得意 得知 得救 得分 得奖 心得 所得 难得 得罪 自得 得逞 得势 得力 得胜 得以 得法 总得 非得 得亏 心安理得 患得患失 得不偿失 相得益彰 自鸣得意 洋洋得意 怡然自得 悠然自得'.split(' '));
const ZHE_FULL = new Set('睡着 着火 着凉 着迷 着急 着慌 着魔 点着 找着 着眼 着想 着手 着重 着落 着陆 着装 着力 着色 着实'.split(' '));
const DI_FULL = new Set('地上 地下 地方 地面 地里 地点 地区 地址 地球 地图 地板 地位 地道 地洞 地毯 地势 地带 地基 地雷 地步 地窖 地壳 地主 土地 雪地 草地 田地 空地 大地 天地 场地 林地 工地 湿地 高地 洼地 谷地 坡地 平地 菜地 园地 沙地 泥地 荒地 耕地 盆地 陆地'.split(' '));
// 都 reads dū only inside these words; in a bedtime story 「都会开成花」 is always dōu.
const DU_WORDS = new Set(['首都', '成都', '都市', '都城', '建都', '定都', '旧都', '故都', '国都', '陪都', '中都', '江都']);
// The 不 of a potential complement (搬不动 / 看不见 / 来不及) is neutral.
const COMPLEMENT_AFTER_BU = new Set('动住了起出开见懂及'.split(''));
const NOT_COMPLEMENT_BEFORE = new Set('他她它我你您谁就把还又再却并才总也很太最没非更即若虽但而因所被让叫给使能会已曾这那的地着了过啊呀吗呢吧么，。！？；：、“”（）《》…—'.split(''));
const NUM_CHARS = '十百千万亿零二三四五六七八九';
const LOCATIVES = new Set('里上下边面中间前后旁处内外'.split(''));
const ERHUA_WORDS = ['一会儿', '有点儿', '花儿', '点儿', '这儿', '那儿', '哪儿', '玩儿', '事儿', '伴儿', '小孩儿', '味儿', '门儿', '画儿', '弯儿', '眼儿', '座儿', '个儿', '号儿', '本儿', '片儿', '好玩儿', '心眼儿', '小猫儿', '小鸟儿', '小狗儿', '小碗儿'];
const NON_ERHUA = new Set(['儿子', '女儿', '婴儿', '幼儿', '少儿', '孤儿', '宠儿', '健儿', '男儿', '胎儿']);
const toneNum = (py) => {
    const m = /\d/.exec(py ?? '');
    return m ? Number(m[0]) : 0;
};
/** Consecutive-Han runs keep the phrase dictionary working across a word. */
function hanRuns(text) {
    const runs = [];
    let start = -1;
    for (let i = 0; i <= text.length; i += 1) {
        const isHan = i < text.length && HAN.test(text[i]);
        if (isHan && start < 0)
            start = i;
        if (!isHan && start >= 0) {
            runs.push({ start, han: text.slice(start, i) });
            start = -1;
        }
    }
    return runs;
}
const segCache = new Map();
function segReading(han) {
    let out = segCache.get(han);
    if (out === undefined) {
        out = pinyin(han, { type: 'array', toneType: 'num', nonZh: 'consecutive' });
        if (out.length !== han.length)
            out = han.split('').map(c => pinyin(c, { type: 'array', toneType: 'num' })[0] ?? '');
        if (segCache.size > 4000)
            segCache.clear();
        segCache.set(han, out);
    }
    return out;
}
function wordReading(word) {
    return segReading(word);
}
/** Which 2–4 character window over `table` (or a dictionary word reading `alts`) covers i. */
function windowReading(text, i, table, alts) {
    let best;
    for (const len of [2, 3, 4]) {
        const from = Math.max(0, i - len + 1);
        const to = Math.min(i + 1, text.length - len + 1);
        for (let s = from; s < to; s += 1) {
            const w = text.slice(s, s + len);
            const isListed = table.has(w);
            const r = isListed || w.split('').every(c => HAN.test(c)) ? wordReading(w) : undefined;
            if (r !== undefined && r.length === len && (isListed || alts.has(r[i - s])))
                best = r[i - s];
        }
    }
    return best;
}
/** 一/不 tone sandhi, plus 谁 (the dictionary only knows shuí). */
function sandhi(text, pys) {
    const hanAt = [];
    for (let i = 0; i < text.length; i += 1)
        if (HAN.test(text[i]))
            hanAt.push(i);
    for (const [k, i] of hanAt.entries()) {
        const c = text[i];
        if (c === '谁') {
            pys[i] = 'shei2';
            continue;
        }
        if (c !== '一' && c !== '不')
            continue;
        const prev = k > 0 ? text[hanAt[k - 1]] : '';
        const nextAt = k + 1 < hanAt.length ? hanAt[k + 1] : -1;
        const next = nextAt >= 0 ? text[nextAt] : '';
        const adjacent = nextAt === i + 1;
        const nextTone = adjacent ? toneNum(pys[nextAt]) : 0;
        if (c === '一') {
            if (!adjacent || (prev && ('第' + NUM_CHARS).includes(prev)) || NUM_CHARS.includes(next) || /\d/.test(prev) || /\d/.test(next))
                pys[i] = 'yi1';
            else
                pys[i] = nextTone === 4 ? 'yi2' : 'yi4';
            continue;
        }
        if (adjacent && prev === next) {
            pys[i] = 'bu5';
            continue;
        }
        if (adjacent && prev && COMPLEMENT_AFTER_BU.has(next) && !NOT_COMPLEMENT_BEFORE.has(prev)) {
            pys[i] = 'bu5';
            continue;
        }
        pys[i] = adjacent && nextTone === 4 ? 'bu2' : 'bu4';
    }
}
/** The neutral-tone particles, with their full-tone escapes. */
function particles(text, pys) {
    for (let i = 0; i < text.length; i += 1) {
        const c = text[i];
        if (c === '了') {
            pys[i] = liaoReading(text, i);
            continue;
        }
        if (c === '得') {
            pys[i] = windowReading(text, i, DE_FULL, new Set()) ?? 'de0';
            continue;
        }
        if (c === '着') {
            pys[i] = windowReading(text, i, ZHE_FULL, new Set(['zhao2', 'zhao1', 'zhuo2'])) ?? 'zhe0';
            continue;
        }
        if (c === '地') {
            const next = text[i + 1] ?? '';
            const inTable = windowReading(text, i, DI_FULL, new Set()) !== undefined;
            const inDict = windowReading(text, i, new Set(), new Set(['di4'])) !== undefined;
            pys[i] = inTable || (inDict && (!next || !HAN.test(next) || LOCATIVES.has(next))) ? 'di4' : 'de0';
            continue;
        }
        if (c === '都') {
            pys[i] = DU_WORDS.has(text.slice(i - 1, i + 1)) || DU_WORDS.has(text.slice(i, i + 2)) ? 'du1' : 'dou1';
            continue;
        }
        const particle = PARTICLES[c];
        if (particle)
            pys[i] = windowReading(text, i, new Set(), particle[1]) ?? particle[0];
    }
}
function liaoReading(text, i) {
    for (const w of LIAO_WORDS) {
        const at = w.indexOf('了');
        const s = i - at;
        if (s >= 0 && text.slice(s, s + w.length) === w)
            return wordReading(w)[at] ?? 'liao3';
    }
    return 'le0';
}
/** R-coloring: the 儿 suffix folds into the previous syllable (花 + 儿 → huār). */
function erhua(text, pys) {
    const merge = (at) => {
        const prev = pys[at - 1];
        if (prev !== undefined && prev !== '' && !/^er\d?$/.test(prev)) {
            pys[at - 1] = prev + 'r';
            pys[at] = '';
        }
    };
    for (const w of ERHUA_WORDS) {
        let start = text.indexOf(w);
        while (start !== -1) {
            merge(start + w.length - 1);
            start = text.indexOf(w, start + 1);
        }
    }
    for (let i = 0; i < text.length; i += 1) {
        if (text[i] !== '儿' || !pys[i] || i === 0 || !HAN.test(text[i - 1]))
            continue;
        const followedByHan = i + 1 < text.length && HAN.test(text[i + 1]);
        if (!followedByHan && !NON_ERHUA.has(text.slice(i - 1, i + 1)))
            merge(i);
    }
}
/**
 * One tone-marked reading per character; '' where nothing is annotated
 * (punctuation, latin, digits, a merged 儿). Sandhi output ('bu5') is normalised
 * to the zero tone before conversion — pinyin-pro does not read a 5.
 */
export function annotatePinyin(text) {
    const pys = new Array(text.length).fill('');
    for (const { start, han } of hanRuns(text)) {
        const readings = segReading(han);
        for (let k = 0; k < han.length; k += 1)
            pys[start + k] = readings[k] ?? '';
    }
    sandhi(text, pys);
    particles(text, pys);
    erhua(text, pys);
    const cache = new Map();
    return pys.map(py => {
        if (!py)
            return '';
        let out = cache.get(py);
        if (out === undefined) {
            out = convert(py.replace(/5$/, '0'));
            cache.set(py, out);
        }
        return out;
    });
}
const escapeHtml = (text) => String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/**
 * The paragraph as ruby markup: one <ruby> per annotated character, plain text
 * elsewhere, dialogue quotes tinted for read-aloud. HTML-escaping happens here,
 * so callers can hand it raw markdown prose.
 */
export function rubyHtml(text) {
    const pys = annotatePinyin(text);
    let out = '';
    for (const [ch, py] of Array.from(zip(text, pys))) {
        out += py ? `<ruby>${escapeHtml(ch)}<rt>${escapeHtml(py)}</rt></ruby>` : escapeHtml(ch);
    }
    return out.replace(/“([^”]*)”/g, '<span class="sp-say">“$1”</span>');
    function* zip(a, b) {
        for (let i = 0; i < a.length; i += 1)
            yield [a[i], b[i] ?? ''];
    }
}
