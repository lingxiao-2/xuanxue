/**
 * 每日 AI 大事件：GitHub Actions 每天早上跑一次，写 public/ai/news.json，随网站一起发布
 *
 * 来源（都是公开接口）：
 *   Hacker News 过去 24 小时高分帖（hn.algolia.com）
 *   Hugging Face 每日论文（huggingface.co/api/daily_papers）
 *   GitHub 过去 7 天新建、星最多的 AI 仓库（需要 GITHUB_TOKEN，Actions 自带）
 * 有 DEEPSEEK_API_KEY 时，用 DeepSeek 挑出和 AI 有关的大事、写中文标题和一句话；
 * 没有就按热度列出原标题。只根据接口给的信息写，不让模型补细节。
 * 往前保留 7 天：先从已发布的网站读回旧的 news.json 再合并。
 */
import { mkdir, writeFile } from 'node:fs/promises'

const now = Math.floor(Date.now() / 1000)
const day = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) // 北京时间的日期
const SITE = process.env.SITE_URL // 例如 https://lingxiao-2.github.io/xuanxue/
const j = async (url, init) => { const r = await fetch(url, init); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json() }
const safe = async (name, f) => { try { return await f() } catch (e) { console.warn(name, 'failed:', e.message); return [] } }

const hn = await safe('hn', async () => {
  const q = new URLSearchParams({ tags: 'story', numericFilters: `created_at_i>${now - 86400},points>60`, hitsPerPage: '60' })
  const d = await j(`https://hn.algolia.com/api/v1/search?${q}`)
  return d.hits.map((h) => ({ src: 'Hacker News', title: h.title, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}`, heat: h.points, note: (h.story_text || '').slice(0, 300) }))
})
const hf = await safe('hf', async () => {
  const d = await j('https://huggingface.co/api/daily_papers?limit=30')
  return d.map((p) => ({ src: 'Hugging Face 论文', title: p.paper.title, url: `https://huggingface.co/papers/${p.paper.id}`, heat: p.paper.upvotes, note: (p.paper.summary || '').slice(0, 500) }))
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
  return d.items.map((r) => ({ src: 'GitHub', title: r.full_name, url: r.html_url, heat: r.stargazers_count, note: r.description || '' }))
})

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
  out = { date: day, ai: false, headline: null, items }
}

let days = [out]
if (SITE) {
  try {
    const old = await j(new URL('ai/news.json', SITE))
    days = [out, ...(old.days ?? []).filter((d) => d.date !== day)].slice(0, 7)
  } catch (e) { console.warn('old news:', e.message) }
}
await mkdir('public/ai', { recursive: true })
await writeFile('public/ai/news.json', JSON.stringify({ updated: new Date().toISOString(), days }))
console.log(`AI 大事件 ${day}：${out.items.length} 条${out.ai ? '（DeepSeek 整理）' : '（原标题）'}`)
