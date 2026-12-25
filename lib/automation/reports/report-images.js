/**
 * Integrity of the images a report embeds as `data:` URIs.
 *
 * A report written by an LLM can arrive with its inline base64 cut short: the
 * tool argument was truncated by the model's output limit, or a chunk was lost
 * while copying the payload. The markdown still "looks" like a report (it has
 * headings, prose and `![alt](data:image/…)` lines) and the file is not empty,
 * so neither the publisher nor the artifact check noticed — the page simply
 * showed a broken picture and the run was recorded as succeeded.
 *
 * This module is the observable gate for that: decode every inline image and
 * prove its payload is intact (base64 round-trip, SVG tag balance, bitmap
 * signature). It is pure and has no DSH imports, so the publisher (tool), the
 * run artifact check and the page can share one verdict.
 */
/** `![alt](data:…)` — the form the pictorial renderer turns into an <img>. */
const INLINE_IMAGE = /!\[([^\]]*)\]\(([^)]+)\)/g;
/** A writer's placeholder line that was never replaced with an image. */
const PLACEHOLDER = /^\s*>\s*插画位[:：]/m;
/** Data URI → payload, when the payload is base64 (the only form this module can prove intact). */
function dataUriPayload(ref) {
    const raw = ref.trim();
    if (!raw.startsWith('data:'))
        return undefined;
    const comma = raw.indexOf(',');
    if (comma < 0)
        return undefined;
    const header = raw.slice(5, comma);
    if (!/;base64$/i.test(header))
        return undefined;
    const mime = header.slice(0, header.length - ';base64'.length).split(';')[0].trim().toLowerCase();
    return { mime, base64: raw.slice(comma + 1) };
}
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
/** Decode base64 strictly: bad alphabet, bad length, stray padding or a round-trip mismatch are all failures. */
function decodeBase64(text) {
    const compact = text.replace(/\s+/g, '');
    if (compact.length === 0 || compact.length % 4 !== 0)
        return undefined;
    if (!BASE64.test(compact))
        return undefined;
    const bytes = Buffer.from(compact, 'base64');
    if (bytes.length === 0)
        return undefined;
    // Node's decoder is forgiving; a round-trip catches every dropped/garbled byte.
    if (bytes.toString('base64') !== compact)
        return undefined;
    return bytes;
}
const XML_NAME = /^[A-Za-z_][\w:.-]*$/;
/**
 * Minimal XML well-formedness scan for an SVG document.
 *
 * The host has no DOM parser, and pulling a dependency in for one check is not
 * worth it: SVG is XML, so a tag stack plus strict attribute syntax is enough
 * to catch a truncated payload or a garbled tag (the exact damage a copied
 * base64 produces). Returns a reason, or undefined when the document is sound.
 */
function svgProblem(text) {
    const doc = text.trim();
    if (!/^<svg[\s>]/i.test(doc))
        return 'SVG 缺少 <svg> 根元素';
    if (!/<\/svg>\s*$/i.test(doc))
        return 'SVG 结尾不完整';
    const stack = [];
    let i = 0;
    while (i < doc.length) {
        const lt = doc.indexOf('<', i);
        if (lt < 0)
            break;
        if (doc.startsWith('<!--', lt)) {
            const end = doc.indexOf('-->', lt + 4);
            if (end < 0)
                return 'SVG 注释未闭合';
            i = end + 3;
            continue;
        }
        if (doc.startsWith('<![CDATA[', lt)) {
            const end = doc.indexOf(']]>', lt + 9);
            if (end < 0)
                return 'SVG CDATA 未闭合';
            i = end + 3;
            continue;
        }
        if (doc.startsWith('<?', lt)) {
            const end = doc.indexOf('?>', lt + 2);
            if (end < 0)
                return 'SVG 处理指令未闭合';
            i = end + 2;
            continue;
        }
        if (doc.startsWith('<!', lt)) {
            const end = doc.indexOf('>', lt + 2);
            if (end < 0)
                return 'SVG 声明未闭合';
            i = end + 1;
            continue;
        }
        // Find the tag's closing '>' without tripping over a '>' inside quotes.
        let j = lt + 1;
        let quote = '';
        for (; j < doc.length; j++) {
            const ch = doc[j];
            if (quote) {
                if (ch === quote)
                    quote = '';
                continue;
            }
            if (ch === '"' || ch === "'") {
                quote = ch;
                continue;
            }
            if (ch === '>')
                break;
        }
        if (j >= doc.length)
            return 'SVG 标签未闭合';
        const inner = doc.slice(lt + 1, j).trim();
        if (inner.length === 0)
            return 'SVG 含空的 <>';
        i = j + 1;
        if (inner.startsWith('/')) {
            const name = inner.slice(1).trim();
            if (!XML_NAME.test(name))
                return 'SVG 结束标签名非法';
            const open = stack.pop();
            if (open !== name)
                return `SVG 标签不配对（期望 </${open ?? '无'}>，实际 </${name}>）`;
            continue;
        }
        const selfClosing = inner.endsWith('/');
        const body = selfClosing ? inner.slice(0, -1).trim() : inner;
        const nameMatch = /^([A-Za-z_][\w:.-]*)/.exec(body);
        if (!nameMatch)
            return 'SVG 标签名非法';
        const name = nameMatch[1];
        let rest = body.slice(name.length);
        // Attributes: name = "value" | 'value' (whitespace between tokens).
        while (rest.trim().length > 0) {
            const attr = /^\s+([A-Za-z_][\w:.-]*)\s*=\s*(?:"[^"]*"|'[^']*')/.exec(rest);
            if (!attr)
                return `SVG <${name}> 的属性语法非法`;
            rest = rest.slice(attr[0].length);
        }
        if (!selfClosing)
            stack.push(name);
    }
    if (stack.length > 0)
        return `SVG 标签未闭合（<${stack[stack.length - 1]}>）`;
    return undefined;
}
function bitmapProblem(mime, bytes) {
    const starts = (...sig) => sig.every((b, k) => bytes[k] === b);
    switch (mime) {
        case 'image/png':
            return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) ? undefined : 'PNG 文件头无效';
        case 'image/jpeg':
        case 'image/jpg':
            return starts(0xff, 0xd8, 0xff) ? undefined : 'JPEG 文件头无效';
        case 'image/gif':
            return bytes.subarray(0, 4).toString('ascii') === 'GIF8' ? undefined : 'GIF 文件头无效';
        case 'image/webp':
            return bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP'
                ? undefined : 'WebP 文件头无效';
        case 'image/avif':
            return bytes.subarray(4, 8).toString('ascii') === 'ftyp' ? undefined : 'AVIF 文件头无效';
        default:
            return `不支持的图片类型 ${mime}`;
    }
}
function inspectOne(mime, base64) {
    const bytes = decodeBase64(base64);
    if (bytes === undefined)
        return 'base64 无法解码（长度或字符非法）';
    if (mime === 'image/svg+xml') {
        let text = '';
        try {
            text = bytes.toString('utf8');
        }
        catch {
            return 'SVG 不是合法 UTF-8';
        }
        if (text.includes('\uFFFD'))
            return 'SVG 含非法 UTF-8 字节';
        return svgProblem(text);
    }
    return bitmapProblem(mime, bytes);
}
/**
 * Audit every inline data-URI image in a report and any leftover placeholder.
 *
 * Empty `problems` means every image is decodable and structurally sound.
 */
export function auditReportImages(markdown) {
    const text = String(markdown ?? '');
    const problems = [];
    let images = 0;
    for (const match of text.matchAll(INLINE_IMAGE)) {
        const alt = match[1];
        const ref = match[2];
        const payload = dataUriPayload(ref);
        if (payload === undefined)
            continue;
        images += 1;
        const reason = inspectOne(payload.mime, payload.base64);
        if (reason !== undefined)
            problems.push({ kind: 'image', index: images, alt, reason });
    }
    if (PLACEHOLDER.test(text)) {
        problems.push({ kind: 'placeholder', reason: '报告仍有未替换的「插画位」占位' });
    }
    return { images, problems };
}
/** One-line summary for a tool error / run error message. */
export function describeImageProblems(problems) {
    return problems.slice(0, 3).map(problem => (problem.kind === 'placeholder'
        ? problem.reason
        : `第 ${problem.index} 幅${problem.alt ? `「${problem.alt}」` : ''}：${problem.reason}`)).join('；');
}
