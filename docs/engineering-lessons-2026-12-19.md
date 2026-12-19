# 工程复盘 2026-12-19：dti-web 的 `/dti-page` 鉴权——先换 Cookie 再调接口

## 现象

给 `dsh --profile dti-web --port 51577 --no-open` 起的独立页面实例发请求：

~~~bash
curl -i http://127.0.0.1:51577/dti-page/credentials
# HTTP/1.1 401 Unauthorized
# {"error":"unauthorized"}
~~~

日志里明明打着 `dsh web: http://127.0.0.1:51577/?token=...`。截图验证与接口探测反复撞上这一步：以为是插件路由、profile 或插件没加载，实际只是没带宿主登录 Cookie。

## 根因

- `/dti-page/*` 在 `src/plugin-page/dispatcher.ts` 里先过 `options.authorize(req)`，它调用宿主的 `connection.requestRejection(req)`；无 Cookie 时就是 401。这不是插件自己的鉴权（单测里没有 connection plane 时不会发生）。
- URL 上的 `?token=` 不能直接当 bearer 发给 `/dti-page`。它是**换票入口**：`GET /?token=...` 返回 303（`location: ./`）并下发一条 `set-cookie: dsh-auth-<hash>=v1...; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000`。
- Cookie 的 payload 里有 `authority: "127.0.0.1:51577"`：**按 host:port 绑定**。换端口、换实例都要重新换票。Cookie 名带宿主生成的 hash，不要写死。

## 正确做法

Node 脚本：带 token 的 URL 用 `redirect: 'manual'` 取 `set-cookie`，之后把 cookie 头带上再调页面接口。token 和 cookie 只放内存，不打印。

~~~js
const entry = await fetch('http://127.0.0.1:51577/?token=' + token, { redirect: 'manual' })
const cookie = entry.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
await fetch('http://127.0.0.1:51577/dti-page/credentials', { headers: { cookie } })
await fetch('http://127.0.0.1:51577/dti-page/credentials/set', {
  method: 'POST',
  headers: { 'content-type': 'application/json', cookie },
  body: JSON.stringify({ ref: 'GITHUB_TOKEN', value: pat }),
})
~~~

curl：`-c` 写 cookie jar（先 `umask 077`）、`-b` 带上。

~~~bash
umask 077
curl -sS -c /tmp/dti.cookies -o /dev/null "$URL"
curl -sS -b /tmp/dti.cookies http://127.0.0.1:51577/dti-page/credentials
~~~

Playwright：`page.goto(url)` 直接打开带 `?token=` 的地址，同一个 BrowserContext 后续的页面与 `page.evaluate(fetch)` 就带上了 Cookie；不要用无 Cookie 的 request context 打接口。

收尾记得删掉 cookie jar，以及写着 `?token=` 的启动日志。

## 这次的实际结果

从 `/tmp/dti_cred.log` 读到 `?token=` URL → 换 Cookie → `GET /dti-page/credentials` 看到 `GITHUB_TOKEN: configured:false` → `POST /dti-page/credentials/set`（body `{ref, value}`）→ 再 GET 为 `configured:true` 且只回 mask。随后用新 token 调 GitHub `/rate_limit` 看到 `limit:5000`，公开仓库 releases 与 search 都是 200。（旧匿名限流是 60/h，已被共享出口 IP 用尽。）

## QA 这边要怎么说

- QA 的 C3「无凭据请求 `/dti-page` 必须被拒」看到 401 是**预期**，不是环境坏了。要验授权后的正常路径，按上面先换 Cookie。
- QA 用的隔离宿主端口不是 51577，必须用它**自己启动日志里**的 `?token=` URL 换票（Cookie 绑定端口）。
- 已同步到 `docs/release-qa.md` 的委派模板与 `dti-release-qa` skill 的「执行环境与凭据边界」：不要把无 Cookie 的 401 当成插件 bug 报 BLOCK。

## 相关文字

- `CONTRIBUTING.md` 第 8 节：截图验证的最小步骤补上换 Cookie 这一步。
- `docs/release-qa.md` 委派模板 + 常见委派失败。
- `.dsh/skills/dti-release-qa/SKILL.md` 执行环境与凭据边界。
- `docs/RELEASE_EXPERIENCE.md` 工程红线。
