import { ArrowUpRight, ChevronLeft } from 'lucide-react'
import { useEffect, useState } from 'react'

interface Read { kind: string; partial: boolean; paras: { en: string; zh: string }[]; points: { zh: string; en: string }[]; summary?: { zh: string; en: string }[] }
interface Item { zh: string; why: string; whyEn?: string; tag: string; title: string; url: string; src: string; heat: number; read?: Read }
interface Day { date: string; ai: boolean; mt?: boolean; cn?: boolean; know?: Item[]; headline: { title: string; titleEn?: string; lede: string; ledeEn?: string; url: string; src: string } | null; items: Item[] }

const WEEK = '日一二三四五六'
const fmt = (s: string) => { const d = new Date(`${s}T12:00:00`); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} · 周${WEEK[d.getDay()]}` }
const heatUnit = (src: string) => (src === 'GitHub' ? '星' : src.includes('论文') ? '赞' : '分')

/** AI 前沿：每天早上由 GitHub Actions 抓取整理，随网站一起发布 */
export function FrontierPage() {
  const [days, setDays] = useState<Day[] | null>(null)
  const [err, setErr] = useState(false)
  const [i, setI] = useState(0)
  const [open, setOpen] = useState<Item | null>(null)
  const openItem = (x: Item | null) => { setOpen(x); window.scrollTo({ top: 0 }) }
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
  if (open) return <Reader x={open} onBack={() => openItem(null)} />
  const headItem = d.headline ? d.items.find((x) => x.url === d.headline!.url) : undefined
  const list = d.cn ? d.items.filter((x) => x !== headItem) : d.items
  return (
    <div className="ft">
      <header className="ft-hero">
        <p className="ft-kicker"><span>AI 前沿</span><i />{fmt(d.date)}</p>
        {d.headline ? (
          <a className="ft-head" href={d.headline.url} target="_blank" rel="noreferrer" onClick={(e) => { if (headItem) { e.preventDefault(); openItem(headItem) } }}>
            <h2 className="serif">{d.headline.title}</h2>
            {d.headline.titleEn && <p className="ft-en ft-en-head" lang="en">{d.headline.titleEn}</p>}
            <p>{d.headline.lede}</p>
            {d.headline.ledeEn && <p className="ft-en" lang="en">{d.headline.ledeEn}</p>}
            <span className="ft-src">{d.headline.src} · {headItem?.read ? '在这里读' : '展开'} <ArrowUpRight size={14} strokeWidth={1.6} /></span>
          </a>
        ) : <h2 className="serif ft-head">今天的 AI 大事</h2>}
      </header>

      <List label="今天的大事" title={`${d.cn ? '还有' : '今天值得知道的'} ${list.length} 件事`} xs={list} onOpen={openItem} />
      {d.know && d.know.length > 0 && <List label="长知识" title="长知识 · 科普与科学短讯" xs={d.know} onOpen={openItem} />}

      {days.length > 1 && (
        <nav className="ft-days" aria-label="往日">
          {days.map((x, k) => <button key={x.date} className={k === i ? 'on' : ''} aria-current={k === i ? 'date' : undefined} onClick={() => { setI(k); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>{x.date.slice(5).replace('-', '/')}</button>)}
        </nav>
      )}

      <p className="ft-credit">
        {d.cn ? '每天早上 7 点半（北京时间）更新，从量子位和爱范儿过去一天的 AI 文章里挑 5 篇；长知识来自知识分子和 Solidot。标题和正文都是原文，没有改写。' : <>每天早上 7 点半（北京时间）更新，来源：Hacker News 过去一天的高分帖、Hugging Face 每日论文、GitHub 一周内新建的热门 AI 仓库。</>}
        {d.cn ? '' : d.ai ? '英文标题是原文标题；中文标题、中英文的一句话由 DeepSeek 只根据原标题和简介整理，以原文为准。' : d.mt ? '中文标题和正文是 Google 机器翻译，可能有生硬的地方，以原文为准。' : '今天没有接上翻译，列的是原标题。'}
      </p>
    </div>
  )
}

function List({ label, title, xs, onOpen }: { label: string; title: string; xs: Item[]; onOpen: (x: Item) => void }) {
  return (
      <section className="ft-list" aria-label={label}>
      <h3 className="label">{title}</h3>
      <ol>
        {xs.map((x, k) => (
          <li key={x.url}>
            <a href={x.url} onClick={(e) => { e.preventDefault(); onOpen(x) }}>
              <span className="ft-no serif">{String(k + 1).padStart(2, '0')}</span>
              <span className="ft-body">
                <b className="serif">{x.zh}</b>
                {x.zh !== x.title && <span className="ft-orig" lang="en">{x.title}</span>}
                {x.why && <span className="ft-why">{x.why}</span>}
                {x.whyEn && <span className="ft-why-en" lang="en">{x.whyEn}</span>}
                <span className="ft-meta"><em>{x.tag}</em>{x.heat ? `${x.src} · ${x.heat} ${heatUnit(x.src)}` : ''}{x.read ? `${x.heat ? ' · ' : ''}可在这里读` : ''}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  )
}

/** 在 App 里读：要点 + 正文节选中英对照 */
function Reader({ x, onBack }: { x: Item; onBack: () => void }) {
  const r = x.read
  return (
    <article className="ft rd">
      <button className="rd-back" onClick={onBack}><ChevronLeft size={18} strokeWidth={1.5} />返回</button>
      <p className="ft-kicker rd-kicker">{x.tag !== x.src ? <><span>{x.tag}</span><i />{x.src}</> : <span>{x.src}</span>}</p>
      <h2 className="rd-title serif">{x.zh}</h2>
      {x.zh !== x.title && <p className="rd-title-en serif" lang="en">{x.title}</p>}
      {x.why && <p className="rd-why">{x.why}{x.whyEn && <span lang="en">{x.whyEn}</span>}</p>}

      {r && r.points.length > 0 && (
        <section className="rd-points">
          <h3 className="label">要点</h3>
          <ol>{r.points.map((p, k) => <li key={k}><b>{p.zh}</b><span lang="en">{p.en}</span></li>)}</ol>
        </section>
      )}

      {r?.summary && r.summary.length > 0 && (
        <section className="rd-body">
          <h3 className="label">全文摘要</h3>
          {r.summary.map((p, k) => (
            <div key={k} className="rd-para">
              <p className="rd-zh">{p.zh}</p>
              {p.en && <p className="rd-en" lang="en">{p.en}</p>}
            </div>
          ))}
        </section>
      )}

      {r ? (
        <section className="rd-body">
          <h3 className="label">{r.kind}{r.partial ? ' · 节选' : ''}</h3>
          {r.paras.map((p, k) => (
            <div key={k} className="rd-para">
              {p.zh && <p className="rd-zh">{p.zh}</p>}
              {p.en && <p className="rd-en" lang="en">{p.en}</p>}
            </div>
          ))}
        </section>
      ) : <p className="soft rd-none">这篇原文是 PDF、付费墙或不让抓取，没法放进 App 里，只能去原网页读。</p>}

      <a className="btn btn-quiet btn-wide rd-orig" href={x.url} target="_blank" rel="noreferrer">{r?.partial ? '读全文（原网页）' : '打开原网页'} <ArrowUpRight size={14} strokeWidth={1.6} /></a>
      <p className="ft-credit">{r && !r.paras.some((p) => p.en) ? `内容来自${x.src}原文，${r.partial ? '这里只放了前面一部分，' : ''}没有改写。` : r?.points.length ? `${r.partial ? '全文摘要由 DeepSeek 通读整篇写成；原文只放开头一部分。' : ''}中文译文和要点由 DeepSeek 按原文整理，以原文为准。` : '中文是机器翻译，以原文为准。'}</p>
    </article>
  )
}
