import { sourceGroupOf } from './types.js';
const CN = 'dti-collector-cn';
const EN = 'dti-collector-en';
const VERIFIER = 'dti-verifier';
/** Sources with strong retrieval can be granted to both collectors and the verifier. */
const RETRIEVAL_ROLES = [CN, EN, VERIFIER];
/** Platform / broad aggregation sources stay collector-only (verifier had no platform_search). */
const COLLECTOR_ROLES = [CN, EN];
const sources = [
    {
        id: 'googlenews', name: 'Google News EN', kind: 'news', group: sourceGroupOf('news'), access: 'auto',
        description: 'Google News RSS；英文首发与主流媒体。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'rss', ref: 'news.google.com/rss/search' },
        credentials: [], probe: { label: 'Google News RSS 固定查询' },
        aliases: ['^Google News EN', '^Google News 中文', '^Google News CN'],
        defaultRoles: [EN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['news.google.com'],
    },
    {
        id: 'hackernews', name: 'Hacker News', kind: 'social', group: sourceGroupOf('social'), access: 'auto',
        description: 'Hacker News Algolia API；英文技术社区线索。',
        need: 'retrieval', actions: ['search', 'latest'], adapter: { kind: 'json', ref: 'hn.algolia.com/api/v1/search' },
        credentials: [], probe: { label: 'Hacker News Algolia 固定查询' },
        aliases: ['^Hacker News', '^HackerNews'],
        defaultRoles: [EN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['hn.algolia.com'],
    },
    {
        id: 'github', name: 'GitHub', kind: 'code', group: sourceGroupOf('code'), access: 'auto',
        description: 'GitHub 仓库发现（Search API）；GITHUB_TOKEN 已配置。',
        need: 'retrieval', actions: ['latest'], adapter: { kind: 'json', ref: 'api.github.com/search/repositories' },
        credentials: ['GITHUB_TOKEN'], probe: { label: 'GET api.github.com/rate_limit' },
        aliases: ['^GitHub'],
        defaultRoles: RETRIEVAL_ROLES, grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['api.github.com', 'github.com'],
    },
    {
        id: 'bingnews', name: 'Bing News', kind: 'news', group: sourceGroupOf('news'), access: 'auto',
        description: 'Bing News RSS（setlang=en-us&cc=US）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'rss', ref: 'www.bing.com/news/search?format=rss' },
        credentials: [], probe: { label: 'Bing News RSS 固定查询' },
        aliases: ['^Bing News', '^必应新闻'],
        defaultRoles: [EN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['www.bing.com', 'cn.bing.com', 'bing.com'],
    },
    {
        id: 'arxiv', name: 'arXiv', kind: 'paper', group: sourceGroupOf('paper'), access: 'auto',
        description: 'arXiv API；论文与预印本检索。',
        need: 'retrieval', actions: ['search', 'latest'], adapter: { kind: 'xml', ref: 'export.arxiv.org/api/query' },
        credentials: [], probe: { label: 'arXiv API 固定查询' },
        aliases: ['^arXiv', '^arxiv'],
        defaultRoles: [EN, VERIFIER], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['export.arxiv.org', 'arxiv.org'],
    },
    {
        id: 'wechat', name: '微信公众号', kind: 'social', group: sourceGroupOf('social'), access: 'auto',
        description: '微信公众号文章（Google News RSS site:mp.weixin.qq.com 发现）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'rss', ref: 'news.google.com/rss/search?q=site:mp.weixin.qq.com' },
        credentials: [], probe: { label: 'Google News site:mp.weixin.qq.com 固定查询' },
        aliases: ['^微信', '^公众号', '^WeChat'],
        defaultRoles: [CN], grantableRoles: COLLECTOR_ROLES, allowedHosts: ['news.google.com', 'www.bing.com'],
    },
    {
        id: 'webfetch', name: 'web_fetch 正文抓取', kind: 'data', group: sourceGroupOf('data'), access: 'auto',
        description: '抓取已发现 URL 的原文正文（只读 HTML，宿主直连 HTTP；不依赖模型服务的 fetch 后端）。',
        need: 'retrieval', actions: ['fetch'], adapter: { kind: 'html', ref: 'webfetch' },
        credentials: [], probe: { label: 'web_fetch 固定 URL 抓取', url: 'https://example.com/' },
        aliases: ['^web_fetch', '^webfetch', '^正文抓取'],
        // Collectors are the ones fetching bodies. The old verifier-only default
        // cut them off from the gateway's raw-fetch channel, so they fell back to
        // the host web_fetch tool whose backend answers 404 for several sites
        // (patents.google.com, toutiao, 36kr) — the collectors then stalled.
        defaultRoles: RETRIEVAL_ROLES, grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['*'],
    },
    {
        id: 'sogou', name: 'Sogou 网页', kind: 'search', group: sourceGroupOf('search'), access: 'auto',
        description: 'Sogou 网页检索（仅兼容备份）。该站对非浏览器请求直接 302 跳转 /captcha/，本插件调用稳定返回 error.kind=blocked，属站点反爬而非故障；需要中文网页检索时优先用其它搜索源，或在数据源里停用本项以免检测记录被它拖低。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'html', ref: 'www.sogou.com/web' },
        credentials: [], probe: { label: 'Sogou 网页搜索固定查询' },
        aliases: ['^Sogou', '^搜狗'],
        defaultRoles: [CN], grantableRoles: RETRIEVAL_ROLES, allowedHosts: ['www.sogou.com'],
    },
    {
        id: 'bilibili', name: 'B 站', kind: 'social', group: sourceGroupOf('social'), access: 'auto',
        description: 'B 站视频检索（buvid3 cookie + search API）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'json', ref: 'api.bilibili.com/x/web-interface/search/type' },
        credentials: [], probe: { label: 'B 站搜索固定查询' },
        aliases: ['^B 站', '^B站', '^哔哩哔哩', '^bilibili'],
        defaultRoles: [CN], grantableRoles: COLLECTOR_ROLES, allowedHosts: ['api.bilibili.com', 'www.bilibili.com', 'search.bilibili.com'],
    },
    {
        id: 'toutiao', name: '今日头条', kind: 'news', group: sourceGroupOf('news'), access: 'auto',
        description: '今日头条搜索页（SSR HTML，易变）。',
        need: 'retrieval', actions: ['search'], adapter: { kind: 'html', ref: 'so.toutiao.com/search' },
        credentials: [], probe: { label: '今日头条搜索固定查询' },
        aliases: ['^今日头条', '^头条', '^Toutiao'],
        defaultRoles: [CN], grantableRoles: COLLECTOR_ROLES, allowedHosts: ['so.toutiao.com', 'www.toutiao.com'],
    },
    {
        id: 'tender-cn', name: '全国公共资源交易平台', kind: 'tender', group: sourceGroupOf('tender'), access: 'auto',
        description: '全国公共资源交易平台公开检索；招标/采购公告、中标/成交公告、合同与结果公示。'
            + ' 覆盖渠道：中国政府采购网 ccgp（含上海/浙江/江西/山东/天津/福建/河南分网）、各省公共资源交易平台（北京、天津、山东、贵州、湖北、广州、浙江国资）、'
            + '大型企业电子采购平台（三峡集团 eps/ctg、三峡国际招标 tgtiis、北投集团 ebidding、华电电招慧采）、高校采购官网（东南大学、重庆建筑工程职业学院）、行业媒体转载（知了标讯）。'
            + '其中 ccgp 检索页与详情页对非浏览器请求返回拦截页，这些站点按关键词检索需改用 gateway webfetch 抓取已发现链接的正文；媒体只作线索，转载回溯首发。',
        need: 'retrieval', actions: ['search'],
        adapter: { kind: 'json', ref: 'www.ggzy.gov.cn/information/pubTradingInfo/getTradList' },
        credentials: [], probe: { label: '全国公共资源交易平台关键词检索' },
        aliases: ['^tender-cn$', '^全国公共资源交易平台', '^公共资源交易平台', '^招投标'],
        defaultRoles: [CN], grantableRoles: RETRIEVAL_ROLES,
        allowedHosts: ['www.ggzy.gov.cn', 'ggzy.gov.cn'],
    },
    {
        id: 'patent', name: 'Google Patents', kind: 'patent', group: sourceGroupOf('patent'), access: 'auto',
        description: 'Google Patents 公开检索；CNIPA、USPTO、EPO、WIPO 的公开与授权公告，按公开日过滤。',
        need: 'retrieval', actions: ['search'],
        adapter: { kind: 'json', ref: 'patents.google.com/xhr/query' },
        credentials: [], probe: { label: 'Google Patents 关键词检索' },
        aliases: ['^patent$', '^Google Patents', '^谷歌专利'],
        defaultRoles: [CN, EN], grantableRoles: RETRIEVAL_ROLES,
        allowedHosts: ['patents.google.com'],
    },
    // The tender channels with no callable API (captcha walls, SPA-only portals,
    // paid member keys). One row holds them all: the addresses live in the row's
    // editable entry pages, so adding a new provincial portal is a settings edit,
    // not a code change and a plugin release.
    {
        id: 'tender-urls', name: '招投标URL采集', kind: 'tender', group: sourceGroupOf('tender'), access: 'manual',
        description: '招投标与中标公告的入口页集合：中国政府采购网 ccgp 及上海/浙江/江西/山东/天津/福建/河南分网、各省公共资源交易平台（北京/天津/山东/贵州/湖北/广州/浙江国资）、'
            + '大型企业电子采购平台（三峡 eps / 三峡国际招标 tgtiis / 北投 ebidding / 华电电招慧采）、高校采购官网（东南大学 / 重庆建筑工程职业学院）、行业媒体（知了标讯）。'
            + '这些站点没有可调用的检索接口，采集端用 gateway webfetch 抓取下面配置的入口页正文；新增渠道只需在详情里添加入口页，不用改代码。',
        need: 'retrieval', actions: ['fetch'],
        adapter: { kind: 'none', ref: 'tender-urls' },
        // The probe fetches every entry page for real and passes only when a page
        // returned readable text; a 200 with no article is reported as empty.
        credentials: [], probe: { label: '入口页真实抓取（HTTP 取正文）', via: 'entries' },
        aliases: ['^tender-urls$', '^招投标URL采集', '^招投标采集', '^中国政府采购网', '^ccgp'],
        defaultRoles: [CN], grantableRoles: RETRIEVAL_ROLES,
        allowedHosts: ['*'],
        // A starting list someone can edit, not a fixed catalog: every address here
        // is a page the collector may fetch, and adding a provincial portal is an
        // edit in the detail rather than a release.
        entryUrls: [
            'http://www.ccgp.gov.cn/',
            'http://www.ccgp-shanghai.gov.cn/',
            'http://www.ccgp-zhejiang.gov.cn/',
            'http://www.ccgp-jiangxi.gov.cn/',
            'http://www.ccgp-shandong.gov.cn/',
            'http://www.ccgp-tianjin.gov.cn/',
            'http://www.ccgp-fujian.gov.cn/',
            'http://www.ccgp-henan.gov.cn/',
            'https://www.bjggzyfw.gov.cn/',
            'https://ggzy.sd.gov.cn/',
            'https://www.hbggzyfwpt.cn/',
            'https://www.gzggzy.cn/',
            'https://eps.ctg.com.cn/',
            'https://www.tgtiis.com/',
            'https://ebidding.btic.com.cn/',
            'https://www.chdtp.com/',
        ],
        // Names the sites go by. The console shows a site name, not a bare host, and
        // a page title would be a different sentence per portal ("中国政府采购网 -
        // 首页"), so these are curated. A newly added address falls back to its
        // fetched title, then to the host.
        entryNames: {
            'http://www.ccgp.gov.cn/': '中国政府采购网',
            'http://www.ccgp-shanghai.gov.cn/': '中国政府采购网·上海',
            'http://www.ccgp-zhejiang.gov.cn/': '中国政府采购网·浙江',
            'http://www.ccgp-jiangxi.gov.cn/': '中国政府采购网·江西',
            'https://ggzy.jiangxi.gov.cn/': '江西省公共资源交易平台',
            'http://www.ccgp-shandong.gov.cn/': '中国政府采购网·山东',
            'http://www.ccgp-tianjin.gov.cn/': '中国政府采购网·天津',
            'http://www.ccgp-fujian.gov.cn/': '中国政府采购网·福建',
            'http://www.ccgp-henan.gov.cn/': '中国政府采购网·河南',
            'https://www.bjggzyfw.gov.cn/': '北京市公共资源交易服务平台',
            'https://ggzy.sd.gov.cn/': '山东省公共资源交易平台',
            'https://www.hbggzyfwpt.cn/': '湖北省公共资源交易平台',
            'https://www.gzggzy.cn/': '广州公共资源交易中心',
            'https://eps.ctg.com.cn/': '三峡集团电子采购平台',
            'https://www.tgtiis.com/': '三峡国际招标',
            'https://ebidding.btic.com.cn/': '北投集团电子招标采购平台',
            'https://www.chdtp.com/': '华电电招慧采平台',
        },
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
