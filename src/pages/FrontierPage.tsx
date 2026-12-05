import { ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'

interface Item { zh: string; why: string; whyEn?: string; tag: string; title: string; url: string; src: string; heat: number }
interface Day { date: string; ai: boolean; headline: { title: string; titleEn?: string; lede: string; ledeEn?: string; url: string; src: string } | null; items: Item[] }

const WEEK = '日一二三四五六'
const fmt = (s: string) => { const d = new Date(`${s}T12:00:00`); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} · 周${WEEK[d.getDay()]}` }
const heatUnit = (src: string) => (src === 'GitHub' ? '星' : src.includes('论文') ? '赞' : '分')

/** AI 前沿：每天早上由 GitHub Actions 抓取整理，随网站一起发布 */
export function FrontierPage() {
  const [days, setDays] = useState<Day[] | null>(null)
  const [err, setErr] = useState(false)
  const [i, setI] = useState(0)
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}ai/news.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setDays(d.days ?? []))
      .catch(() => setErr(true))
  }, [])
  if (err) return <div className="ft"><p className="soft ft-empty">今天的 AI 前沿还没取到，连上网再打开试试。</p></div>
  if (!days) return <div className="ft"><p className="soft ft-empty">正在取今天的 AI 前沿……</p></div>
  const d = days[i]
  if (!d) return <div className="ft"><p className="soft ft-empty">还没有内容。</p></div>
  return (
    <div className="ft">
      <header className="ft-hero">
        <p className="ft-kicker"><span>AI 前沿</span><i />{fmt(d.date)}</p>
        {d.headline ? (
          <a className="ft-head" href={d.headline.url} target="_blank" rel="noreferrer">
            <h2 className="serif">{d.headline.title}</h2>
            {d.headline.titleEn && <p className="ft-en ft-en-head" lang="en">{d.headline.titleEn}</p>}
            <p>{d.headline.lede}</p>
            {d.headline.ledeEn && <p className="ft-en" lang="en">{d.headline.ledeEn}</p>}
            <span className="ft-src">{d.headline.src} · 读原文 <ArrowUpRight size={14} strokeWidth={1.6} /></span>
          </a>
        ) : <h2 className="serif ft-head">今天的 AI 大事</h2>}
      </header>

      <section className="ft-list" aria-label="今天的大事">
        <h3 className="label">今天值得知道的 {d.items.length} 件事</h3>
        <ol>
          {d.items.map((x, k) => (
            <li key={x.url}>
              <a href={x.url} target="_blank" rel="noreferrer">
                <span className="ft-no serif">{String(k + 1).padStart(2, '0')}</span>
                <span className="ft-body">
                  <b className="serif">{x.zh}</b>
                  {x.zh !== x.title && <span className="ft-orig" lang="en">{x.title}</span>}
                  {x.why && <span className="ft-why">{x.why}</span>}
                  {x.whyEn && <span className="ft-why-en" lang="en">{x.whyEn}</span>}
                  <span className="ft-meta"><em>{x.tag}</em>{x.src} · {x.heat} {heatUnit(x.src)}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </section>

      {days.length > 1 && (
        <nav className="ft-days" aria-label="往日">
          {days.map((x, k) => <button key={x.date} className={k === i ? 'on' : ''} aria-current={k === i ? 'date' : undefined} onClick={() => { setI(k); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>{x.date.slice(5).replace('-', '/')}</button>)}
        </nav>
      )}

      <p className="ft-credit">
        每天早上 7 点半（北京时间）更新，来源：Hacker News 过去一天的高分帖、Hugging Face 每日论文、GitHub 一周内新建的热门 AI 仓库。
        {d.ai ? '英文标题是原文标题；中文标题、中英文的一句话由 DeepSeek 只根据原标题和简介整理，以原文为准。' : '今天没有接上 DeepSeek，列的是原标题。'}
      </p>
    </div>
  )
}
