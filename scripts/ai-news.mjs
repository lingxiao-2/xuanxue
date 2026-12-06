/**
 * 每日 AI 前沿：GitHub Actions 每天早上跑一次，写 public/ai/news.json，随网站一起发布
 *
 * 只用中文来源，不用翻译、不用密钥：
 *   量子位（qbitai.com/feed，专写 AI；正文到文章页里取）
 *   爱范儿（ifanr.com/feed，订阅源自带全文；只留标题里和 AI 有关的）
 * 每天挑 5 条：过去 36 小时内的，按发布时间从新到旧，两家轮流排，第一条当头条。
 * 卡片上的一句话是原文自己的导语或第一句，不改写。
 * 长知识：知识分子挑往日没放过的 2 篇，Solidot 取过去 36 小时里和 AI 无关的 3 条。
 * 往前保留 3 天：先从已发布的网站读回旧的 news.json 再合并。
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { parseHTML } from 'linkedom'

const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) // 北京时间的日期
const SITE = process.env.SITE_URL // 例如 https://lingxiao-2.github.io/xuanxue/
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; xuanxue-daily)' }
const text = async (url) => { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.text() }
const safe = async (name, f) => { try { return await f() } catch (e) { console.warn(name, 'failed:', e.message); return null } }
const clean = (t) => t.replace(/\s+/g, ' ').trim()
const AI = /AI|人工智能|大模型|模型|智能体|Agent|GPT|Claude|Gemini|DeepSeek|豆包|千问|Kimi|机器人|算力|芯片|OpenAI|Anthropic|英伟达|自动驾驶/i
const MAX_CHARS = 2500 // 正文最多放这么多字，超出的去原网页读

/** 读 RSS：返回 [{ title, url, time, lede, html }] */
function rss(xml) {
  const tag = (it, t) => { const m = it.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? m[1].replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, '').trim() : '' }
  return xml.split('<item>').slice(1).map((it) => ({
    title: clean(tag(it, 'title')),
    url: tag(it, 'link'),
    time: Date.parse(tag(it, 'pubDate')) || 0,
    lede: clean(tag(it, 'description').replace(/<[^>]+>/g, '').replace(/#欢迎关注.*$/, '')),
    html: tag(it, 'content:encoded'),
  }))
}

/** 从一段 HTML 里取正文段落（去掉图注、二维码、版权之类的短句） */
function paras(html) {
  const { document } = parseHTML(`<div>${html}</div>`)
  return [...document.querySelectorAll('p, h2, h3, blockquote, li')]
    .map((e) => clean(e.textContent || ''))
    .filter((t) => t.length >= 12 && !/扫码|欢迎关注|关注量子位|版权|转载|原文链接|— 完 —|点亮星标/.test(t))
}
function clip(ps) {
  const out = []; let n = 0
  for (const p of ps) { if (n + p.length > MAX_CHARS && out.length) return { ps: out, partial: true }; out.push(p); n += p.length }
  return { ps: out, partial: false }
}

const since = Date.now() - 36 * 3600e3
const qb = await safe('量子位', async () => rss(await text('https://www.qbitai.com/feed')).map((x) => ({ ...x, src: '量子位' })))
const fr = await safe('爱范儿', async () => rss(await text('https://www.ifanr.com/feed')).filter((x) => AI.test(x.title) && !/^早报/.test(x.title)).map((x) => ({ ...x, src: '爱范儿' })))
const fresh = (l) => (l || []).filter((x) => x.title && x.url && x.time > since).sort((a, b) => b.time - a.time)
const A = fresh(qb), B = fresh(fr)
const picked = []
for (let k = 0; picked.length < 5 && (k < A.length || k < B.length); k++) { if (A[k]) picked.push(A[k]); if (B[k] && picked.length < 5) picked.push(B[k]) }

async function card(x, sel) {
  let html = x.html
  if (!html && sel) html = await safe(`正文 ${x.url}`, async () => parseHTML(await text(x.url)).document.querySelector(sel)?.innerHTML || '')
  const all = html ? paras(html) : []
  const c = clip(all)
  const first = (x.lede && x.lede.length >= 8 && x.lede.length <= 120 ? x.lede : (all[0] || '').split(/(?<=[。！？])/)[0]).slice(0, 90)
  return {
    zh: x.title, why: first, tag: x.src, title: x.title, url: x.url, src: x.src, heat: 0,
    read: c.ps.length ? { kind: '全文', partial: c.partial, paras: c.ps.map((zh) => ({ zh, en: '' })), points: [], summary: [] } : undefined,
  }
}
const items = []
for (const x of picked) items.push(await card(x, x.src === '量子位' ? '.article' : ''))

// 长知识：知识分子（科普、科学史，每周成批更新，挑往日没放过的 2 篇）+ Solidot（科技科学短讯，订阅源自带全文，取最新 3 条）
const old = SITE ? await safe('旧的 news.json', async () => JSON.parse(await text(new URL('ai/news.json', SITE)))) : null
const oldDays = (old?.days ?? []).filter((d) => d.cn && d.date !== day)
const seen = new Set(oldDays.flatMap((d) => [...d.items, ...(d.know ?? [])].map((x) => x.url)))
const zs = await safe('知识分子', async () => rss(await text('https://www.zhishifenzi.com/rss')).map((x) => ({ ...x, url: x.url.replace(/^http:/, 'https:'), src: '知识分子' })))
const sd = await safe('Solidot', async () => rss(await text('https://www.solidot.org/index.rss')).map((x) => ({ ...x, html: x.lede ? `<p>${x.lede}</p>` : '', lede: '', src: 'Solidot' })))
const know = []
for (const x of (zs || []).filter((x) => x.title && !seen.has(x.url)).slice(0, 2)) know.push(await card(x, '.inner_content'))
for (const x of (sd || []).filter((x) => x.title && x.time > since && !seen.has(x.url) && !AI.test(x.title)).slice(0, 3)) know.push(await card(x, ''))

const out = { date: day, ai: false, cn: true, headline: items[0] ? { title: items[0].zh, lede: items[0].why, url: items[0].url, src: items[0].src } : null, items, know }
if (!items.length) { console.warn('今天一条都没抓到，不改 news.json'); process.exit(0) }

const days = [out, ...oldDays].slice(0, 3)
await mkdir('public/ai', { recursive: true })
await writeFile('public/ai/news.json', JSON.stringify({ updated: new Date().toISOString(), days }))
console.log(`AI 前沿 ${day}：${items.length} 条（量子位 ${items.filter((x) => x.src === '量子位').length}、爱范儿 ${items.filter((x) => x.src === '爱范儿').length}），带正文 ${items.filter((x) => x.read).length} 条；长知识 ${know.length} 篇`)
