const CN = 'dti-collector-cn';
const EN = 'dti-collector-en';
const VERIFIER = 'dti-verifier';
/** Sources with strong retrieval can be granted to both collectors and the verifier. */
const RETRIEVAL_ROLES = [CN, EN, VERIFIER];
/** Platform / broad aggregation sources stay collector-only (verifier had no platform_search). */
const COLLECTOR_ROLES = [CN, EN];
/** no direct channel, disabled by capability */
const NO_ROLES = [];
const sources = [
    {
        id: 'websearch', name: '综合检索', kind: 'search',
        description: '综合检索（AnySearch / Tavily / Exa / 宿主 web_search），anysearch 降级。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'search', ref: 'websearch' },
        credentials: ['ANYSEARCH_API_KEY', 'TAVILY_API_KEY', 'EXA_API_KEY'],
        probe: { label: '综合检索固定查询' },
        aliases: ['^综合检索', '^综合中文网页检索', '^advanced_search', '^web_search'],
        defaultRoles: RETRIEVAL_ROLES, grantableRoles: RETRIEVAL_ROLES, allowedHosts: [],
    },
    {
        id: 'googlenews', name: 'Google News EN', kind: 'news',
        description: 'Google News RSS；英文首发与主流媒体。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'rss', ref: 'news.google.com/rss/search' },
        credentials: [], probe: { label: 'Google News RSS 固定查询' },
        aliases: ['^Google News EN', '^Google News 中文', '^Google News CN'],
        defaultRoles: [EN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['news.google.com'],
    },
    {
        id: 'hackernews', name: 'Hacker News', kind: 'social',
        description: 'Hacker News Algolia API；英文技术社区线索。',
        need: 'retrieval', actions: ['search', 'latest'], adapter: { kind: 'json', ref: 'hn.algolia.com/api/v1/search' },
        credentials: [], probe: { label: 'Hacker News Algolia 固定查询' },
        aliases: ['^Hacker News', '^HackerNews'],
        defaultRoles: [EN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['hn.algolia.com'],
    },
    {
        id: 'github', name: 'GitHub', kind: 'code',
        description: 'GitHub 仓库发现（Search API）；GITHUB_TOKEN 已配置。',
        need: 'retrieval', actions: ['latest'], adapter: { kind: 'json', ref: 'api.github.com/search/repositories' },
        credentials: ['GITHUB_TOKEN'], probe: { label: 'GET api.github.com/rate_limit' },
        aliases: ['^GitHub'],
        defaultRoles: RETRIEVAL_ROLES, grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['api.github.com', 'github.com'],
    },
    {
        id: 'bingnews', name: 'Bing News', kind: 'news',
        description: 'Bing News RSS（setlang=en-us&cc=US）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'rss', ref: 'www.bing.com/news/search?format=rss' },
        credentials: [], probe: { label: 'Bing News RSS 固定查询' },
        aliases: ['^Bing News', '^必应新闻'],
        defaultRoles: [EN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['www.bing.com', 'cn.bing.com', 'bing.com'],
    },
    {
        id: 'arxiv', name: 'arXiv', kind: 'paper',
        description: 'arXiv API；论文与预印本检索。',
        need: 'retrieval', actions: ['search', 'latest'], adapter: { kind: 'xml', ref: 'export.arxiv.org/api/query' },
        credentials: [], probe: { label: 'arXiv API 固定查询' },
        aliases: ['^arXiv', '^arxiv'],
        defaultRoles: [EN, VERIFIER], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['export.arxiv.org', 'arxiv.org'],
    },
    {
        id: 'reddit', name: 'Reddit', kind: 'social',
        description: 'Reddit 社区讨论（arctic-shift 档案 API）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'json', ref: 'arctic-shift.photon-reddit.com/api/posts/search' },
        credentials: [], probe: null,
        aliases: ['^Reddit'],
        defaultRoles: [EN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['arctic-shift.photon-reddit.com'],
    },
    {
        id: 'wechat', name: '微信公众号', kind: 'social',
        description: '微信公众号文章（Google News RSS site:mp.weixin.qq.com 发现）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'rss', ref: 'news.google.com/rss/search?q=site:mp.weixin.qq.com' },
        credentials: [], probe: { label: 'Google News site:mp.weixin.qq.com 固定查询' },
        aliases: ['^微信', '^公众号', '^WeChat'],
        defaultRoles: [CN], grantableRoles: COLLECTOR_ROLES, allowedHosts: ['news.google.com', 'www.bing.com'],
    },
    {
        id: 'webfetch', name: 'web_fetch 正文抓取', kind: 'data',
        description: '抓取已发现 URL 的原文正文（只读 HTML）。',
        need: 'retrieval', actions: ['fetch'], adapter: { kind: 'html', ref: 'webfetch' },
        credentials: [], probe: { label: 'web_fetch 固定 URL 抓取', url: 'https://example.com/' },
        aliases: ['^web_fetch', '^webfetch', '^正文抓取'],
        defaultRoles: [VERIFIER], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['*'],
    },
    {
        id: 'sogou', name: 'Sogou 网页', kind: 'search',
        description: 'Sogou 网页检索（直连验证码，仅兼容备份）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'html', ref: 'www.sogou.com/web' },
        credentials: [], probe: { label: 'Sogou 网页搜索固定查询' },
        aliases: ['^Sogou', '^搜狗'],
        defaultRoles: [CN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['www.sogou.com'],
    },
    {
        id: 'weibo', name: '微博', kind: 'social',
        description: '微博线索；无直连引擎，当前不授权。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'none', ref: '' },
        credentials: [], probe: null,
        aliases: ['^微博', '^Weibo'],
        defaultRoles: NO_ROLES, grantableRoles: NO_ROLES, allowedHosts: [],
    },
    {
        id: 'bilibili', name: 'B 站', kind: 'social',
        description: 'B 站视频检索（buvid3 cookie + search API）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'json', ref: 'api.bilibili.com/x/web-interface/search/type' },
        credentials: [], probe: { label: 'B 站搜索固定查询' },
        aliases: ['^B 站', '^B站', '^哔哩哔哩', '^bilibili'],
        defaultRoles: [CN], grantableRoles: COLLECTOR_ROLES, allowedHosts: ['api.bilibili.com', 'www.bilibili.com', 'search.bilibili.com'],
    },
    {
        id: 'toutiao', name: '今日头条', kind: 'news',
        description: '今日头条搜索页（SSR HTML，易变）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'html', ref: 'so.toutiao.com/search' },
        credentials: [], probe: { label: '今日头条搜索固定查询' },
        aliases: ['^今日头条', '^头条', '^Toutiao'],
        defaultRoles: [CN], grantableRoles: COLLECTOR_ROLES, allowedHosts: ['so.toutiao.com', 'www.toutiao.com'],
    },
];
export const SOURCES = sources;
const SOURCE_BY_ID = new Map(sources.map(def => [def.id, def]));
const LOWER_ID = new Map(sources.map(def => [def.id.toLowerCase(), def.id]));
const LOWER_NAME = new Map(sources.map(def => [def.name.toLowerCase(), def.id]));
export function sourceById(id) {
    return SOURCE_BY_ID.get(id);
}
export function listSources() {
    return SOURCES;
}
/** Resolve a raw legacy source label (id, display name, or alias regex) to a source id. */
export function resolveSourceId(rawName) {
    const raw = String(rawName ?? '').trim();
    if (raw.length === 0)
        return null;
    if (SOURCE_BY_ID.has(raw))
        return raw;
    const byId = LOWER_ID.get(raw.toLowerCase());
    if (byId !== undefined)
        return byId;
    const byName = LOWER_NAME.get(raw.toLowerCase());
    if (byName !== undefined)
        return byName;
    for (const def of SOURCES) {
        for (const alias of def.aliases) {
            let matched = false;
            try {
                matched = new RegExp(alias, 'i').test(raw);
            }
            catch {
                matched = raw.toLowerCase().includes(alias.toLowerCase());
            }
            if (matched)
                return def.id;
        }
    }
    return null;
}
