#!/usr/bin/env node
/**
 * dsh_feishu_send.mjs — 用 DSH 已激活的飞书 IM 机器人发送一张报告卡片。
 *
 * 卡片本身由 `lib/automation/reports/feishu-card.js` 组装：标题取报告自己的大标题，
 * 副标题带报告文件时间与任务调度。这个文件只是传输层——读参数、把事实交给组件、
 * 把组装好的卡片交给 dsh-plugin-feishu-im。组装逻辑留在这里过一次事故：真实运行
 * 复制了旧版脚本到 `runs/<id>/_work/` 后执行，于是同一份报告在任务里推出去的卡片
 * 是旧标题、没有日期，而设置页的测试推送是对的。组件只有一份，脚本只是它的 CLI。
 *
 * 凭据只从 ~/.dsh/feishu-im/state.json 读取，不复制、不打印。
 * 用法：
 *   node <skill>/scripts/dsh_feishu_send.mjs --report <报告文件> [--schedule "每日 08:00"] [--time-zone Asia/Shanghai] [--dry-run]
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

function arg(name, fallback = '') {
  const i = process.argv.indexOf(name)
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback
}

function fail(code, message) {
  console.error(JSON.stringify({ ok: false, code, message }))
  process.exit(code === 'NOT_CONFIGURED' ? 2 : 1)
}

const USAGE = '用法: node dsh_feishu_send.mjs --report <报告文件> [--schedule "每日 08:00"] [--time-zone Asia/Shanghai] [--chat <oc_…>] [--dry-run]\n' +
  '       node dsh_feishu_send.mjs --report <报告文件> --update <msgId[,msgId…]> [--schedule …] [--time-zone …]\n' +
  '       node dsh_feishu_send.mjs --delete <msgId[,msgId…]>'

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(USAGE)
  process.exit(0)
}

/** Comma or space separated id list; order matters, it maps onto card parts. */
function idList(name) {
  const raw = arg(name, '')
  return raw.split(/[,\s]+/).map(s => s.trim()).filter(Boolean)
}

const deleteIds = idList('--delete')
const updateIds = idList('--update')
const reportPath = arg('--report', '')
// A missing --report used to fall back to /tmp/daily_report.md and really send
// whatever stale file sat there. Refusing is the only safe default. Recall is
// the one action that needs no report: it only addresses messages already sent.
if (!reportPath && deleteIds.length === 0) fail('NO_REPORT', '缺少 --report。' + USAGE)
if (updateIds.length > 0 && !reportPath) fail('NO_REPORT', '--update 需要 --report：更新后的卡片由报告重新组装。' + USAGE)

const dryRun = process.argv.includes('--dry-run')
const chatOverride = arg('--chat', '')
const scheduleLabel = arg('--schedule', '')
const timeZone = arg('--time-zone', '')
const titleOverride = arg('--title', '')
const subtitleOverride = arg('--subtitle', '')
const statePath = process.env.DSH_FEISHU_STATE || path.join(os.homedir(), '.dsh/feishu-im/state.json')

// This script ships inside the delivery skill, so "two levels up" no longer
// names the package root. Walk up to the manifest instead: a moved skill folder
// must not silently import yesterday's component.
function packageRootOf(start) {
  let dir = start
  for (let hop = 0; hop < 8; hop += 1) {
    try {
      const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
      if (manifest && manifest.name === '@alpar/dsh-dti-intel') return dir
    } catch { /* not the package root: keep walking */ }
    const parent = path.dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  return ''
}

const packageRoot = packageRootOf(path.dirname(fileURLToPath(import.meta.url)))
if (!packageRoot) fail('NOT_INSTALLED', '无法从脚本位置定位 @alpar/dsh-dti-intel 包根目录；请从插件包内执行本脚本')
// The card component ships compiled in the package: <pkg>/lib/automation/reports.
const cardModule = path.join(packageRoot, 'lib', 'automation', 'reports', 'feishu-card.js')
let card
try {
  card = await import(pathToFileURL(cardModule).href)
} catch (error) {
  fail('NOT_BUILT', '缺少卡片组件 ' + cardModule + '；请先在插件包内执行 npm run build（' + String(error && error.message ? error.message : error) + '）')
}

// The Feishu IM plugin lives in whichever profile is installed; the profile
// name is not always "desktop". This is paths.ts's resolver, not a second copy:
// a fourth caller with its own scan is how two of them end up disagreeing about
// where a package lives.
const { resolveProfilePackage } = await import(pathToFileURL(path.join(packageRoot, 'lib', 'paths.js')).href)
const pluginRoot = resolveProfilePackage('dsh-plugin-feishu-im', { envKey: 'DSH_FEISHU_PLUGIN_DIR' })

if (reportPath && !fs.existsSync(reportPath)) fail('NO_REPORT', '报告不存在: ' + reportPath)
if (!fs.existsSync(statePath)) fail('NOT_CONFIGURED', 'DSH 飞书状态不存在: ' + statePath)
if (!pluginRoot) fail('NOT_CONFIGURED', '未找到 dsh-plugin-feishu-im；可设置 DSH_FEISHU_PLUGIN_DIR 指定安装目录')

const state = JSON.parse(fs.readFileSync(statePath, 'utf8'))
if (!state.appId || !state.appSecret || !state.homeChatId) {
  fail('NOT_CONFIGURED', 'DSH 飞书机器人未配置 appId/appSecret/homeChatId')
}

const { getTenantToken, sendCard, updateCard, listChats, openBase } = await import(pathToFileURL(path.join(pluginRoot, 'lib/feishu.js')).href)
const { buildContentCards } = await import(pathToFileURL(path.join(pluginRoot, 'lib/markdown.js')).href)

// The token is fetched only when a network action needs it. A dry run must stay
// offline: it is run before every real send, and it is what the tests exercise
// with placeholder credentials.
let cachedToken = ''
async function tenantToken() {
  if (!cachedToken) cachedToken = await getTenantToken(state.appId, state.appSecret, state.domain)
  return cachedToken
}

/**
 * Recall one message this app sent (`DELETE /im/v1/messages/{id}`).
 *
 * The IM plugin only exports the card PATCH, so recall lives here. Same endpoint
 * and same credential path; a second token lookup would start a second sender.
 */
async function recallMessage(messageId) {
  try {
    // `state.domain` is a domain KEY ('feishu' / 'lark'), not a URL prefix:
    // interpolating it straight into the path produced 'feishu/open-apis/…'.
    // openBase is the plugin's own mapping, so the two can never diverge.
    const base = openBase(state.domain)
    const token = await tenantToken()
    const response = await fetch(`${base}/open-apis/im/v1/messages/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${token}` },
    })
    const data = await response.json().catch(() => ({}))
    return data.code === 0 ? { ok: true } : { ok: false, error: 'recall: ' + (data.msg || 'code=' + data.code) }
  } catch (error) {
    return { ok: false, error: 'recall: ' + ((error && error.message) || String(error)) }
  }
}

// Recall only: no report is read and no card is rebuilt.
if (deleteIds.length > 0 && !reportPath) {
  const results = []
  for (const id of deleteIds) results.push({ messageId: id, ...await recallMessage(id) })
  const failed = results.filter(r => !r.ok)
  console.log(JSON.stringify({ ok: failed.length === 0, action: 'delete', results }))
  process.exit(failed.length > 0 ? 1 : 0)
}

const markdown = fs.readFileSync(reportPath, 'utf8')
const mtime = fs.statSync(reportPath).mtime
const meta = card.cardMeta({
  content: markdown,
  reportName: path.basename(reportPath),
  reportMtime: mtime,
  scheduleLabel,
  timeZone,
  titleOverride,
  subtitleOverride,
})

const cards = buildContentCards({
  title: meta.title,
  template: 'blue',
  subtitle: meta.subtitle,
  markdown,
  note: meta.note,
})

if (dryRun) {
  console.log(JSON.stringify({
    ok: true,
    dry_run: true,
    parts: cards.length,
    title: meta.title,
    title_source: meta.titleSource,
    subtitle: meta.subtitle,
    report_time: mtime.toISOString(),
    chars: markdown.length,
  }))
  process.exit(0)
}

// Update in place: the card keeps its position, reactions and thread, which is
// the whole point over sending again. Ids map onto card parts by position, so an
// update only rewrites what this same report already occupied. Extra parts are
// recalled, missing parts are sent, so a report that grew or shrank still ends
// up as exactly one card set.
if (updateIds.length > 0) {
  const results = []
  for (let i = 0; i < Math.min(updateIds.length, cards.length); i += 1) {
    const res = await updateCard(state, updateIds[i], cards[i])
    results.push({ messageId: updateIds[i], part: i + 1, ...(res.ok ? { ok: true } : { ok: false, error: res.error }) })
  }
  for (let i = cards.length; i < updateIds.length; i += 1) {
    const res = await recallMessage(updateIds[i])
    results.push({ messageId: updateIds[i], part: i + 1, ...(res.ok ? { ok: true, recalled: true } : { ok: false, error: res.error }) })
  }
  const fallbackChat = chatOverride || state.homeChatId
  const added = []
  for (let i = updateIds.length; i < cards.length; i += 1) {
    const res = await sendCard(state, { receiveId: fallbackChat, receiveIdType: 'chat_id' }, cards[i])
    added.push(res.messageId)
    results.push({ messageId: res.messageId, part: i + 1, ok: true, appended: true })
  }
  const failed = results.filter(r => !r.ok)
  console.log(JSON.stringify({
    ok: failed.length === 0,
    action: 'update',
    parts: cards.length,
    messageIds: [...updateIds.slice(0, cards.length), ...added],
    title: meta.title,
    subtitle: meta.subtitle,
    results,
  }))
  process.exit(failed.length > 0 ? 1 : 0)
}

const chats = await listChats(await tenantToken(), state.domain).catch(() => [])
const preferred = chats.find((c) => c.name && c.name.includes('情报'))
const targetChat = chatOverride || preferred?.chatId || state.homeChatId
const sent = []
for (const built of cards) {
  const res = await sendCard(state, { receiveId: targetChat, receiveIdType: 'chat_id' }, built)
  sent.push(res.messageId)
}
console.log(JSON.stringify({
  ok: true,
  parts: cards.length,
  messageIds: sent,
  title: meta.title,
  subtitle: meta.subtitle,
  target: targetChat.slice(0, 10) + '...',
}))

