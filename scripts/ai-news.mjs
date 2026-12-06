/**
 * 每日 AI 大事件：GitHub Actions 每天早上跑一次，写 public/ai/news.json，随网站一起发布
 *
 * 来源（都是公开接口）：
 *   Hacker News 过去 24 小时高分帖（hn.algolia.com）
 *   Hugging Face 每日论文（huggingface.co/api/daily_papers）
 *   GitHub 过去 7 天新建、星最多的 AI 仓库（需要 GITHUB_TOKEN，Actions 自带）
 * 有 DEEPSEEK_API_KEY 时，用 DeepSeek 挑出和 AI 有关的大事、写中文标题和一句话；
 * 没有就按热度列出原标题。只根据接口给的信息写，不让模型补细节。
 * 在 App 里读：每条取正文开头一段（网页用 Readability 提取，论文用摘要，仓库用 README），
 * 由 DeepSeek 逐段译成中文、提三条要点，中英对照；只取节选，全文请读原文。
 * 往前保留 7 天：先从已发布的网站读回旧的 news.json 再合并，3 天前的只留标题不留正文。
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { Readability } from '@mozilla/readability'
import { parseHTML } from 'linkedom'

const now = Math.floor(Date.now() / 1000)
const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) // 北京时间的日期
const SITE = process.env.SITE_URL // 例如 https://lingxiao-2.github.io/xuanxue/
const j = async (url, init) => { const r = await fetch(url, init); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json() }
const safe = async (name, f) => { try { return await f() } catch (e) { console.warn(name, 'failed:', e.message); return [] } }

const hn = await safe('hn', async () => {
  const q = new URLSearchParams({ tags: 'story', numericFilters: `created_at_i>${now - 86400},points>60`, hitsPerPage: '60' })
  const d = await j(`https://hn.algolia.com/api/v1/search?${q}`)
  return d.hits.map((h) => ({ src: 'Hacker News', title: h.title, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, heat: h.points, note: (h.story_text || '').slice(0, 300), text: h.story_text || '' }))
})
const hf = await safe('hf', async () => {
  const d = await j('https://huggingface.co/api/daily_papers?limit=30')
  return d.map((p) => ({ src: 'Hugging Face 论文', title: p.paper.title, url: `https://huggingface.co/papers/${p.paper.id}`, heat: p.paper.upvotes, note: (p.paper.summary || '').slice(0, 500), abstract: p.paper.summary || '' }))
    .sort((a, b) => b.heat - a.heat).slice(0, 12)
})
const gh = await safe('github', async () => {
  if (!process.env.GITHUB_TOKEN) return []
  const since = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)
  const seen = new Map()
  for (const t of ['llm', 'ai-agents', 'generative-ai']) {
    const q = encodeURIComponent(`created:>${since} topic:${t}`)
    const d = await j(`https://api.github.com/search/repositories?q=${q}&sort=stars&per_page=8`, { headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json' } })
    for (const r of d.items) seen.set(r.full_name, r)
  }
  const d = { items: [...seen.values()].sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 12) }
  return d.items.map((r) => ({ src: 'GitHub', title: r.full_name, url: r.html_url, heat: r.stargazers_count, note: r.description || '', repo: r.full_name }))
})

/** 没有 DeepSeek 时的退路：Google 翻译的免费接口，不用密钥；失败就返回空串，页面照常显示英文 */
let gtQueue = Promise.resolve()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
async function gt1(text) {
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=${encodeURIComponent(text.slice(0, 4500))}`)
      if (r.ok) { const d = await r.json(); const t = (d[0] || []).map((x) => x[0]).join('').trim(); if (t) return t }
    } catch { /* 重试 */ }
    await sleep(1500 * (k + 1))
  }
  console.warn('翻译失败：', text.slice(0, 40))
  return ''
}
/** 排队一条一条翻，避免同时发太多被 Google 限流 */
function gt(text) {
  const p = gtQueue.then(() => gt1(text))
  gtQueue = p.then(() => sleep(250))
  return p
}

const pool = [...hn, ...hf, ...gh].map((x, i) => ({ id: i, ...x }))
let out
let res = null
if (process.env.DEEPSEEK_API_KEY && pool.length) res = await safe('deepseek', async () => {
  const prompt = `下面是过去一天的科技动态（来自 Hacker News、Hugging Face 每日论文、GitHub 新仓库），每条有 id、来源、标题、热度和简介。
请挑出和人工智能有关、最值得一个关心 AI 前沿的人知道的 8 到 10 条，按重要性排序。
要求：
1. 只根据给出的标题和简介写，不要补充没给出的细节、数字或结论；信息不够就只说清它是什么。
2. 每条给：id；zh（中文标题，20 字以内，说人话）；why（一句话，40 字以内，为什么值得关注）；why_en（why 的英文对照，25 词以内，地道简洁）；tag（只能是：模型、产品、研究、开源、行业、安全、政策 之一）。
3. 另给 headline：从你挑的里面选最重要的一条，写 title（15 字以内，像报纸头条）、title_en（英文头条，10 词以内）、lede（60 字以内）和 lede_en（lede 的英文对照，40 词以内）。
只输出 JSON：{"headline":{"id":0,"title":"","title_en":"","lede":"","lede_en":""},"items":[{"id":0,"zh":"","why":"","why_en":"","tag":""}]}

${JSON.stringify(pool.map(({ id, src, title, heat, note }) => ({ id, src, title, heat, note })))}`
  const r = await j('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
    body: JSON.stringify({ model: process.env.DEEPSEEK_MODEL || 'deepseek-flash', messages: [{ role: 'user', content: prompt }], response_format: { type: 'json_object' }, temperature: 0.3 }),
  })
  return JSON.parse(r.choices[0].message.content)
})
if (res && !Array.isArray(res) && res.items) {
  const pick = (id) => pool.find((p) => p.id === id)
  const items = res.items.filter((x) => pick(x.id)).map((x) => { const p = pick(x.id); return { zh: x.zh, why: x.why, whyEn: x.why_en || '', tag: x.tag, title: p.title, url: p.url, src: p.src, heat: p.heat } })
  const h = pick(res.headline?.id)
  out = { date: day, ai: true, headline: h ? { title: res.headline.title, titleEn: res.headline.title_en || h.title, lede: res.headline.lede, ledeEn: res.headline.lede_en || '', url: h.url, src: h.src } : null, items }
} else {
  const items = [...hf.slice(0, 5), ...hn.slice(0, 5)].map((p) => ({ zh: p.title, why: '', whyEn: '', tag: p.src === 'GitHub' ? '开源' : p.src.includes('论文') ? '研究' : '行业', title: p.title, url: p.url, src: p.src, heat: p.heat }))
  for (const it of items) it.zh = (await gt(it.title)) || it.title
  out = { date: day, ai: false, mt: items.some((x) => x.zh !== x.title), headline: null, items }
}

/* ── 在 App 里读：取正文开头、逐段对照翻译 ── */
const MAX_WORDS = 900
const clip = (paras) => { const out = []; let w = 0; for (const p of paras) { const n = p.split(/\s+/).length; if (w + n > MAX_WORDS && out.length) return { paras: out, partial: true }; out.push(p); w += n } return { paras: out, partial: false } }
const clean = (t) => t.replace(/\s+/g, ' ').trim()
const htmlParas = (html) => { const { document } = parseHTML(`<div>${html}</div>`); return [...document.querySelectorAll('p, li, h2, h3, blockquote')].map((e) => clean(e.textContent || '')).filter((t) => t.length > 30) }

async function source(p) {
  if (p.abstract) return { all: p.abstract.split(/\n\s*\n/).map(clean).filter(Boolean), kind: '论文摘要' }
  const ax = p.url?.match(/arxiv\.org\/(?:pdf|abs)\/([\d.]+)/)
  if (ax) {
    const r = await fetch(`https://arxiv.org/abs/${ax[1]}`, { signal: AbortSignal.timeout(15000) })
    if (r.ok) { const { document } = parseHTML(await r.text()); const a = clean((document.querySelector('blockquote.abstract')?.textContent || '').replace(/^Abstract:?/, '')); if (a) return { all: [a], kind: '论文摘要' } }
  }
  if (p.repo && process.env.GITHUB_TOKEN) {
    const r = await fetch(`https://api.github.com/repos/${p.repo}/readme`, { headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github.html+json' } })
    if (r.ok) return { all: htmlParas(await r.text()), kind: 'README' }
  }
  if (p.repo) {
    const r = await fetch(`https://raw.githubusercontent.com/${p.repo}/HEAD/README.md`)
    if (r.ok) {
      const md = (await r.text()).replace(/```[\s\S]*?```/g, '').replace(/<[^>]+>/g, '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      const paras = md.split(/\n\s*\n/).map((b) => clean(b.replace(/^[#>*\-\s|]+/gm, ' ').replace(/[*_`|]/g, ''))).filter((t) => t.length > 30)
      if (paras.length) return { all: paras, kind: 'README' }
    }
  }
  const post = p.text ? htmlParas(p.text) : []
  if (post.length && (post.length >= 2 || p.url.includes('news.ycombinator.com/item'))) return { all: post, kind: '帖子' }
  if (!p.url) return null
  if (/\.pdf($|\?)/i.test(p.url)) {
    const u = p.url.replace(/^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\//, 'https://raw.githubusercontent.com/$1/')
    const r = await fetch(u, { signal: AbortSignal.timeout(60000) })
    if (!r.ok) { console.warn('pdf', u, r.status); return null }
    const { extractText, getDocumentProxy } = await import('unpdf')
    const { text } = await extractText(await getDocumentProxy(new Uint8Array(await r.arrayBuffer())), { mergePages: true })
    const all = text.replace(/-\n(?=[a-z])/g, '').split(/\n\s*\n|(?<=[.!?])\n(?=[A-Z])/).map(clean).filter((t) => t.length > 60)
    return all.length ? { all, kind: 'PDF 正文' } : null
  }
  const r = await fetch(p.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; daily-reader)' }, signal: AbortSignal.timeout(15000) })
  if (!r.ok || !(r.headers.get('content-type') || '').includes('html')) return null
  const { document } = parseHTML(await r.text())
  const art = new Readability(document).parse()
  if (!art?.content) return null
  const all = htmlParas(art.content)
  return all.length ? { all, kind: '正文' } : null
}

/* 通读全文写摘要：覆盖整篇，不只开头 */
async function digest(title, all) {
  const words = []; let n = 0
  for (const p of all) { n += p.split(/\s+/).length; if (n > 9000) break; words.push(p) }
  const prompt = `通读下面这篇英文文章的全文，写一份完整的摘要：按原文的结构顺序，用 4–7 段把整篇讲清楚（论点、关键事实和数字、结论），每段配英文。只根据原文，不推测、不评价。再用中英文各写三条要点。
只输出 JSON：{"summary":[{"zh":"","en":""}],"points":[{"zh":"","en":""}]}
标题：${title}
全文：${JSON.stringify(words)}`
  return JSON.parse((await ds(prompt)).choices[0].message.content)
}

const ds = (prompt) => j('https://api.deepseek.com/chat/completions', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
  body: JSON.stringify({ model: process.env.DEEPSEEK_MODEL || 'deepseek-flash', messages: [{ role: 'user', content: prompt }], response_format: { type: 'json_object' }, temperature: 0.2 }),
})

async function translate(title, paras) {
  const prompt = `把下面这篇英文内容逐段译成中文，忠实原文，不增不减，术语准确、读起来自然；
只输出 JSON：{"zh":["第1段译文", ...与原文段数相同]}
标题：${title}
段落：${JSON.stringify(paras)}`
  return JSON.parse((await ds(prompt)).choices[0].message.content)
}

await Promise.all(out.items.map(async (it) => {
  const p = pool.find((x) => x.url === it.url)
  if (!p) return
  const s = await safe(`read ${it.url}`, () => source(p))
  if (!s || Array.isArray(s) || !s.all.length) { console.warn('没法在 App 里读：', it.url); return }
  const c = clip(s.all)
  it.read = { kind: s.kind, partial: c.partial, paras: c.paras.map((en) => ({ en, zh: '' })), points: [], summary: [] }
  if (process.env.DEEPSEEK_API_KEY) {
    const [t, d] = await Promise.all([
      safe(`translate ${it.url}`, () => translate(it.title, c.paras)),
      c.partial ? safe(`digest ${it.url}`, () => digest(it.title, s.all)) : null,
    ])
    if (t && !Array.isArray(t) && Array.isArray(t.zh)) it.read.paras.forEach((x, k) => { x.zh = t.zh[k] || '' })
    if (d && !Array.isArray(d)) {
      it.read.summary = Array.isArray(d.summary) ? d.summary.slice(0, 7) : []
      it.read.points = Array.isArray(d.points) ? d.points.slice(0, 3) : []
    }
    if (!it.read.points.length) {
      const q = await safe(`points ${it.url}`, () => ds(`用中英文各写三条要点（只根据原文，不推测）。只输出 JSON：{"points":[{"zh":"","en":""}]}\n标题：${it.title}\n原文：${JSON.stringify(c.paras)}`).then((r) => JSON.parse(r.choices[0].message.content)))
      if (q && Array.isArray(q.points)) it.read.points = q.points.slice(0, 3)
    }
  } else {
    for (const x of it.read.paras) x.zh = await gt(x.en)
    // 列表里那句「说明」：取译文第一句
    const first = (it.read.paras[0]?.zh || '').split(/(?<=[。！？])/)[0]
    if (!it.why && /[\u4e00-\u9fa5]/.test(first.slice(0, 8)) && first.length < 120) it.why = first
  }
}))

let days = [out]
if (SITE) {
  try {
    const old = await j(new URL('ai/news.json', SITE))
    days = [out, ...(old.days ?? []).filter((d) => d.date !== day)].slice(0, 7)
      .map((d, k) => (k < 3 ? d : { ...d, items: d.items.map(({ read, ...x }) => x) }))
  } catch (e) { console.warn('old news:', e.message) }
}
await mkdir('public/ai', { recursive: true })
await writeFile('public/ai/news.json', JSON.stringify({ updated: new Date().toISOString(), days }))
console.log(`AI 大事件 ${day}：${out.items.length} 条${out.ai ? '（DeepSeek 整理）' : out.mt ? '（Google 机器翻译）' : '（原标题）'}，可在 App 里读 ${out.items.filter((x) => x.read).length} 条`)
