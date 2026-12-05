import { Fragment, useEffect, useState, type ReactNode } from 'react'
import type { Profile } from '../lib/profile'

/**
 * 倪海厦《天纪》体系的 13 维命盘解读
 * 数据：紫微斗数开源解读数据集 v4.0（Renhuai123/ziwei-doushu，作者 王多鱼AI，CC BY 4.0），
 * 按「公历生日-时辰序号-性别」取一张盘，去掉了校勘注和推导引擎的技术行
 */
const DIMS: [string, string][] = [
  ['overview', '命格'], ['personality', '性格'], ['love', '感情'], ['career', '事业'], ['wealth', '财运'],
  ['health', '健康'], ['move', '出门'], ['friends', '人际'], ['home', '房产'], ['spirit', '福德'],
  ['parents', '父母'], ['family', '兄弟'], ['children', '子女'],
]

export function niKey(p: Profile) {
  const [h] = p.birth.time.split(':').map(Number)
  return `${p.birth.date}-${Math.floor((h + 1) / 2) % 12}-${p.birth.gender === 'male' ? 'male' : 'female'}`
}

function inline(s: string): ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((t, i) => (t.startsWith('**') ? <b key={i}>{t.slice(2, -2)}</b> : <Fragment key={i}>{t}</Fragment>))
}

export function Body({ text }: { text: string }) {
  const out: ReactNode[] = []
  text.split('\n').forEach((raw, i) => {
    const l = raw.trimEnd()
    if (!l.trim()) return
    const h = l.match(/^\*\*【(.+)】\*\*$/)
    if (h) { out.push(<h4 key={i}>{h[1]}</h4>); return }
    const cls = /^\s/.test(l) ? 'ni-sub' : /^[·✦◇▶▸▍🟢🔵🟡🔴]/u.test(l) ? 'ni-li' : ''
    out.push(<p key={i} className={cls}>{inline(l.trim())}</p>)
  })
  return <>{out}</>
}

export function NiReading({ profile }: { profile: Profile }) {
  const key = niKey(profile)
  const [data, setData] = useState<{ key: string; c: Record<string, string> | null } | null>(null)
  const [dim, setDim] = useState('overview')
  useEffect(() => {
    let alive = true
    fetch(`${import.meta.env.BASE_URL}ni/${key}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => alive && setData({ key, c }))
      .catch(() => alive && setData({ key, c: null }))
    return () => { alive = false }
  }, [key])
  if (!data || data.key !== key || !data.c) return null
  const c = data.c
  return (
    <section className="block ni">
      <h3 className="label">倪师《天纪》解读</h3>
      <div className="ni-dims" role="tablist" aria-label="看哪一方面">
        {DIMS.filter(([k]) => c[k]).map(([k, n]) => (
          <button key={k} role="tab" aria-selected={dim === k} className={dim === k ? 'on' : ''} onClick={() => setDim(k)}>{n}</button>
        ))}
      </div>
      <article className="ni-body" role="tabpanel"><Body text={c[dim] ?? ''} /></article>
      <p className="ni-credit">
        解读来自 <a href="https://github.com/Renhuai123/ziwei-doushu" target="_blank" rel="noreferrer">紫微斗数开源解读数据集 v4.0</a>（作者 王多鱼AI，CC BY 4.0），按倪海厦《天纪》与《紫微斗数全书》写成；文中倪师原话版权归原权利人。按时辰排盘，未做真太阳时校正。
      </p>
    </section>
  )
}

/** 八字批命：按 bazi skill（jinchenma94/bazi-skill）的流程批的，含历史事件校准 */
export function BaziReading({ profile }: { profile: Profile }) {
  const key = niKey(profile)
  const [data, setData] = useState<{ key: string; t: string | null } | null>(null)
  useEffect(() => {
    let alive = true
    fetch(`${import.meta.env.BASE_URL}pi/${key}.md`)
      .then((r) => (r.ok ? r.text() : null))
      .then((t) => alive && setData({ key, t: t && t.startsWith('**') ? t : null }))
      .catch(() => alive && setData({ key, t: null }))
    return () => { alive = false }
  }, [key])
  if (!data || data.key !== key || !data.t) return null
  return (
    <section className="block ni">
      <h3 className="label">八字批命</h3>
      <article className="ni-body"><Body text={data.t} /></article>
      <p className="ni-credit">按 <a href="https://github.com/jinchenma94/bazi-skill" target="_blank" rel="noreferrer">bazi-skill</a>（MIT）的流程排盘批的：先推过去的事让你核对，四条都对上了再往下批。</p>
    </section>
  )
}

/** 学看盘：用你自己的盘讲，一课一个概念 */
export function LearnChart({ profile }: { profile: Profile }) {
  const key = niKey(profile)
  const [data, setData] = useState<{ key: string; t: string | null } | null>(null)
  const [i, setI] = useState(0)
  useEffect(() => {
    let alive = true
    fetch(`${import.meta.env.BASE_URL}learn/${key}.md`)
      .then((r) => (r.ok ? r.text() : null))
      .then((t) => alive && setData({ key, t: t && t.startsWith('## ') ? t : null }))
      .catch(() => alive && setData({ key, t: null }))
    return () => { alive = false }
  }, [key])
  if (!data || data.key !== key || !data.t) return null
  const lessons = data.t.split(/^## /m).filter(Boolean).map((s) => { const n = s.indexOf('\n'); return { name: s.slice(0, n).trim(), body: s.slice(n + 1) } })
  const cur = lessons[Math.min(i, lessons.length - 1)]
  return (
    <section className="block ni">
      <h3 className="label">学看盘</h3>
      <div className="ni-dims" role="tablist" aria-label="第几课">
        {lessons.map((l, k) => <button key={l.name} role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)}>{l.name}</button>)}
      </div>
      <article className="ni-body" role="tabpanel"><Body text={cur.body} /></article>
      {i < lessons.length - 1 && <button className="btn btn-quiet btn-wide gap-top" onClick={() => setI(i + 1)}>下一课：{lessons[i + 1].name}</button>}
    </section>
  )
}
