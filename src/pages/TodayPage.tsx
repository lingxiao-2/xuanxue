import { ChevronLeft, ChevronRight } from 'lucide-react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { EnglishView } from '../components/EnglishView'
import { EuropeView } from '../components/EuropeView'
import { WeatherFx } from '../components/WeatherFx'
import { isLight, pickColor } from '../data/colors'
import { pickPattern } from '../data/patterns'
import { pickPoem } from '../data/poems'
import { specialDay } from '../data/special'
import { QIAN } from '../data/today-text'
import { accOf, adjustedStars, calibrate, topRules } from '../lib/calibrate'
import { dayCalc, dayReading } from '../lib/daily'
import { STAR_LABEL } from '../lib/scoring'
import { EVENTS, pickDays } from '../lib/zeri'
import { dayFortune } from '../lib/fortune'
import { currentWeather, type Wx } from '../lib/weather'
import { dailyZhishi } from '../lib/huangli'
import { addDays, BRANCH_ELEMENT, BRANCHES, parseYmd, STEM_ELEMENT, ymd } from '../lib/ganzhi'
import type { AppData } from '../lib/store'

type Update = (fn: (d: AppData) => AppData) => void
const WEEK = '日一二三四五六'
const CN_NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
const today = () => {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12)
}
const SWATCH: Record<string, string> = {
  黑: '#141414', 深蓝: '#1d3557', 白: '#ffffff', 银: 'linear-gradient(135deg,#eef0f2,#a4a9b0)', 绿: '#2f7d4a', 青: '#2b7a78',
  红: '#c62a1f', 紫: '#6b3fa0', 黄: '#e0b43a', 咖啡: '#6f4e37',
}
const VERDICTS: [number, string][] = [[1, '准'], [0.5, '一半'], [0, '不准']]
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function TodayPage({ data, update }: { data: AppData; update: Update }) {
  const me = data.profiles.find((p) => p.isMe) ?? data.profiles[0]
  const chart = me.ziwei
  const [view, setView] = useState(today)
  // 星级、总评、会遇到的事、宜忌、时辰、幸运：按导入命盘的评分表（原来的算法）
  const o = useMemo(() => dayFortune(me, view), [me, view])
  /* 越用越准：拿对过答案的日子校准 */
  const cal = useMemo(() => calibrate(Object.entries(data.daily.verdict).map(([k, v]) => ({ o: dayFortune(me, parseYmd(k)), v, dir: data.daily.dir[k] }))), [me, data.daily.verdict, data.daily.dir])
  const shownStars = adjustedStars(o, cal)
  const f = useMemo(() => dayCalc(chart, view), [chart, view])
  // 五项运势条、分项细看、紫微流日：参考页的文案，倾向跟着原来的星级走
  const r = useMemo(() => dayReading({ ...f, sc: o.stemScore + o.branchScore, stars: o.stars }), [f, o])
  const key = ymd(view)
  const todayKey = ymd(today())
  const isToday = key === todayKey
  const week = useMemo(() => [-3, -2, -1, 0, 1, 2, 3].map((k) => { const d = addDays(view, k); return { k, d, f: dayFortune(me, d) } }).map((w) => ({ ...w, s: adjustedStars(w.f, cal) })), [me, view, cal])

  const special = useMemo(() => specialDay(view, me.birth?.date), [view, me.birth?.date])
  const dayNo = Math.floor(Date.UTC(view.getFullYear(), view.getMonth(), view.getDate()) / 864e5)
  const picked = useMemo(() => pickPattern({
    cats: r.cats, stars: o.stars, xi: me.xi, ji: me.ji,
    dayEls: [STEM_ELEMENT[o.pillar.stem], BRANCH_ELEMENT[o.pillar.branch]],
    dayNo,
  }), [r.cats, o, me.xi, me.ji, dayNo])
  const pat = special ?? picked
  const poem = pickPoem(pat.need, dayNo)
  const color = pickColor(me.xi, dayNo)
  const zs = useMemo(() => dailyZhishi(view, o.pillar.text, dayNo), [view, o.pillar.text, dayNo])
  /* 换天时：上一天的画像墨一样化开，新的一幅从中间晕出来 */
  const [art, setArt] = useState<{ key: string; id: string; prev: string | null }>({ key, id: pat.id, prev: null })
  if (art.key !== key || art.id !== pat.id) setArt({ key, id: pat.id, prev: art.key !== key && art.id !== pat.id ? art.id : art.prev })
  const prevArt = art.key === key ? art.prev : null
  const stars = '★★★★★'.slice(0, shownStars) + '☆☆☆☆☆'.slice(0, 5 - shownStars)
  const starLabel = STAR_LABEL[shownStars]

  /* 此刻的天气：只在看今天时入画 */
  const [wx, setWx] = useState<Wx | null>(null)
  useEffect(() => {
    let alive = true
    const load = () => currentWeather().then((w) => alive && setWx(w))
    load()
    const id = setInterval(load, 30 * 60e3)
    return () => { alive = false; clearInterval(id) }
  }, [])

  /* 大吉日、生日节日：打开时金粉飘下来一阵，同一天只飘一次 */
  const lucky = shownStars === 5 || !!special
  useEffect(() => {
    if (!lucky || reduced()) return
    const k = `xc-fx-${key}`
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1') } catch { /* 无痕模式 */ }
    let alive = true
    const t = setTimeout(() => {
      import('@tsparticles/confetti').then(({ confetti }) => {
        if (!alive) return
        const gold = ['#b8892c', '#d8b25a', '#eacd76', '#f2be45', '#fff1c1']
        const base = { particleCount: 45, spread: 70, angle: 270, startVelocity: 6, gravity: 0.35, decay: 0.96, drift: 0, ticks: 320, scalar: 0.55, colors: gold, shapes: ['circle', 'square'], zIndex: 40, disableForReducedMotion: true }
        confetti({ ...base, position: { x: 25, y: -5 } })
        confetti({ ...base, position: { x: 75, y: -5 } })
        setTimeout(() => alive && confetti({ ...base, particleCount: 30, position: { x: 50, y: -5 } }), 500)
      }).catch(() => {})
    }, 900)
    return () => { alive = false; clearTimeout(t) }
  }, [lucky, key])

  /* 往下滑时：画往后退、字慢一拍；各段进入视野时写出来 */
  const rootRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLDivElement>(null)
  const infoRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const still = reduced()
    const blocks = root.querySelectorAll<HTMLElement>('.block')
    let io: IntersectionObserver | undefined
    if (still || !('IntersectionObserver' in window)) blocks.forEach((b) => { b.dataset.in = '1' })
    else {
      io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { (e.target as HTMLElement).dataset.in = '1'; io?.unobserve(e.target) }
      }), { threshold: 0.18 })
      blocks.forEach((b) => io?.observe(b))
    }
    if (still) return () => io?.disconnect()
    const fx = (y: number) => {
      const h = window.innerHeight
      if (y > h * 1.2) return
      const k = Math.min(1, Math.max(0, y / h))
      const art = artRef.current, title = titleRef.current, info = infoRef.current
      if (art) { art.style.transform = `translate3d(0,${y * 0.3}px,0) scale(${1 + k * 0.15})`; art.style.opacity = String(Math.max(0, 1 - k * 1.2)) }
      if (title) { title.style.transform = `translate3d(0,${y * 0.25}px,0)`; title.style.opacity = String(Math.max(0, 1 - k * 1.8)) }
      if (info) info.style.opacity = String(Math.max(0, 1 - k * 2.4))
    }
    let lenis: Lenis | undefined
    let raf = 0
    const onScroll = () => fx(window.scrollY)
    try {
      lenis = new Lenis({ lerp: 0.08, smoothWheel: true, syncTouch: true })
      lenis.on('scroll', (l: Lenis) => fx(l.scroll))
      const loop = (t: number) => { lenis?.raf(t); raf = requestAnimationFrame(loop) }
      raf = requestAnimationFrame(loop)
    } catch {
      lenis = undefined
      window.addEventListener('scroll', onScroll, { passive: true })
    }
    fx(window.scrollY)
    return () => {
      io?.disconnect()
      cancelAnimationFrame(raf)
      lenis?.destroy()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const touch = useRef<{ x: number; y: number } | null>(null)
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = (e.target as HTMLElement).closest('.week') ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current
    touch.current = null
    if (!s) return
    const dx = e.changedTouches[0].clientX - s.x
    const dy = e.changedTouches[0].clientY - s.y
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) setView((v) => addDays(v, dx < 0 ? 1 : -1))
  }

  /* 每日一签 */
  const q = data.daily.qian[key]
  const [shaking, setShaking] = useState(false)
  const draw = () => {
    if (!isToday || q !== undefined || shaking) return
    setShaking(true)
    setTimeout(() => {
      const n = Math.floor(Math.random() * QIAN.length)
      update((d) => (d.daily.qian[todayKey] !== undefined ? d : { ...d, daily: { ...d.daily, qian: { ...d.daily.qian, [todayKey]: n } } }))
      setShaking(false)
    }, reduced() ? 0 : 900)
  }

  /* 对答案 */
  const v = data.daily.verdict[key]
  const vals = Object.values(data.daily.verdict)
  const acc = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 100) : 0
  const setVerdict = (n: number) => update((d) => {
    const verdict = { ...d.daily.verdict }
    if (verdict[key] === n) delete verdict[key]
    else verdict[key] = n
    const dir = { ...d.daily.dir }
    if (verdict[key] !== 0 && verdict[key] !== 0.5) delete dir[key]
    return { ...d, daily: { ...d.daily, verdict, dir } }
  })
  const dv = data.daily.dir[key]
  const setDir = (n: number) => update((d) => {
    const dir = { ...d.daily.dir }
    if (dir[key] === n) delete dir[key]
    else dir[key] = n
    return { ...d, daily: { ...d.daily, dir } }
  })
  const rules = topRules(cal)
  /* 择日 */
  const [ev, setEv] = useState<string | null>(null)
  const zr = useMemo(() => {
    const e = EVENTS.find((x) => x.id === ev)
    return e ? { e, ...pickDays(me, today(), e, cal) } : null
  }, [ev, me, cal])

  const stem = f.pillar.text[0]
  const branch = f.pillar.text[1]
  const lunar = f.lunar

  return (
    <div className="today" style={{ '--tint': color[1] } as CSSProperties} ref={rootRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {/* ── 顶部：一幅吉祥纹样 + 今天的口彩 ── */}
      <section className="hero" key={key}>
        <div className="leaf-date">
          <button className="ghost-btn" aria-label="前一天" onClick={() => setView((x) => addDays(x, -1))}><ChevronLeft size={18} strokeWidth={1.4} /></button>
          <div className="leaf-greg">
            {isToday && <><span>今天</span><span className="dot" /></>}
            {isToday && wx ? <span>{wx.text} {wx.temp}°</span> : <span>{view.getFullYear()}</span>}
            <span className="dot" />
            <span>{CN_NUM[view.getMonth() + 1]}月{view.getDate()}日</span>
            <span className="dot" />
            <span>周{WEEK[view.getDay()]}</span>
          </div>
          <button className="ghost-btn" aria-label="后一天" onClick={() => setView((x) => addDays(x, 1))}><ChevronRight size={18} strokeWidth={1.4} /></button>
        </div>
        <div className="hero-art-wrap" ref={artRef}>
          {prevArt && <div className="hero-art is-out" aria-hidden style={{ backgroundImage: `url(${import.meta.env.BASE_URL}patterns/p${prevArt}.jpg)` }} />}
          <div className="hero-art" role="img" aria-label={pat.name} style={{ backgroundImage: `url(${import.meta.env.BASE_URL}patterns/p${pat.id}.jpg)` }} />
          {isToday && wx && <WeatherFx kind={wx.kind} />}
        </div>
        <div className="hero-cal" ref={titleRef}>
          <h2 className="hero-title" aria-label={pat.title}>
            {pat.title.split('').map((c, i) => <span key={i} aria-hidden style={{ animationDelay: `${0.2 + i * 0.2}s` }}>{c}</span>)}
          </h2>
          <p className="hero-sub"><span className="hero-seal serif" aria-hidden>{STEM_ELEMENT[o.pillar.stem]}<br />日</span><span>{special ? special.tag : pat.name} · {pat.say}</span></p>
        </div>
        <div className="hero-info" ref={infoRef}>
          <p className="hero-gz serif" aria-label={`${stem}${branch}日，${starLabel}`}>{stem}{branch}<i />{starLabel}</p>
          <p className="hero-m">{lunar.monthCn}{lunar.dayCn}{r.zw ? ` · 流日${r.zw.palace.n}` : ''} · <b aria-label={`${shownStars}星`}>{stars}</b></p>
        </div>
      </section>

      <section className="block verse" aria-label="今日一句">
        <p className="verse-line">{poem[0].split(/[，、？]/).filter(Boolean).map((c, i) => <span key={i}>{c}</span>)}</p>
        <p className="verse-src">{poem[2]}《{poem[1]}》</p>
      </section>

      <section className="block lead-block">
        <p className="leaf-line serif">{o.summary}</p>
        <p className="leaf-lead">{r.lead.replace(/^今天[^，]*，/, '')}</p>
      </section>

      {/* ── 五项运势 ── */}
      <section className="block">
        <h3 className="label">今日运势</h3>
        <div className="fbars">
          {r.cats.map((c) => (
            <div key={c.name} className={`fbar${c.value === Math.max(...r.cats.map((x) => x.value)) ? ' is-top' : ''}`}>
              <span>{c.name}</span>
              <span className="fbar-t" role="img" aria-label={`${c.name} ${c.value} 分（满分 5）`}><i style={{ width: `${(c.value / 5) * 100}%` }} /></span>
              <span className="fbar-n">{c.value.toFixed(1)}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ── 会遇到什么事 ── */}
      <section className="block">
        <h3 className="label">今天会遇到的事</h3>
        <ol className="events">
          {o.events.map((e, i) => <li key={i}><span className="ev-no">{String(i + 1).padStart(2, '0')}</span><span>{e}</span></li>)}
        </ol>
      </section>

      {/* ── 分项细看 ── */}
      <section className="block">
        <h3 className="label">分项细看</h3>
        <div className="fdetail">
          {r.detail.map(([k, t]) => <p key={k}><b>【{k}】</b>{t}</p>)}
        </div>
      </section>

      {/* ── 紫微流日 ── */}
      <section className="block">
        <h3 className="label">紫微流日</h3>
        {r.zw ? (
          <div className="zw2">
            <p className="zw2-head"><b className="serif">{r.zw.branch}</b>流日命宫走到本命{r.zw.palace.n}（{r.zw.palace.st}）</p>
            <p>{r.zw.palace.d}</p>
            <dl className="zw2-hua">
              {r.zw.hua.map((h) => (
                <div key={h.kind} className={h.kind === '化禄' ? 'is-lu' : h.kind === '化忌' ? 'is-ji' : ''}>
                  <dt>{h.star}{h.kind}</dt>
                  <dd>落在{h.palace ?? '—'}：{h.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        ) : <p className="soft">还没有导入紫微盘。</p>}
      </section>

      {/* ── 宜忌 ── */}
      <section className="block yiji">
        <div><span className="yj-mark serif is-yi">宜</span><p>{o.yi.split('，').map((t) => <span key={t}>{t}</span>)}</p></div>
        <div><span className="yj-mark serif">忌</span><p>{o.ji.split('，').map((t) => <span key={t}>{t}</span>)}</p></div>
      </section>

      {/* ── 每日一识 ── */}
      <section className="block zs">
        <h3 className="label">每日一识</h3>
        <p className="zs-topic serif">{zs.topic}</p>
        <p className="zs-text">{zs.text}</p>
      </section>

      {/* ── 每日一签 ── */}
      <section className="block qian">
        <h3 className="label">每日一签</h3>
        {q === undefined ? (
          <div className="qian-ask">
            <div className={`tube${shaking ? ' shake' : ''}`} aria-hidden>
              <div className="sticks"><i style={{ height: 40 }} /><i style={{ height: 52 }} /><i style={{ height: 34 }} /><i style={{ height: 48 }} /><i style={{ height: 38 }} /></div>
              <div className="tube-body serif">签</div>
            </div>
            <div>
              {isToday ? (
                <>
                  <button className="btn btn-primary" onClick={draw} disabled={shaking}>{shaking ? '摇签中……' : '摇一摇，求一签'}</button>
                  <p className="soft f-hint gap-top">每天只能求一签，心里想着今天的事再摇。</p>
                </>
              ) : (
                <p className="soft">{key > todayKey ? '到了这一天再来求签。' : '这一天没有求签。'}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="qian-res" aria-live="polite">
            <div className="poem serif" aria-label={`${QIAN[q][2]}，${QIAN[q][3]}`}>
              <span>{QIAN[q][2]}</span>
              <span>{QIAN[q][3]}</span>
            </div>
            <div className="qian-txt">
              <p><span className={`lv serif lv-${QIAN[q][0] === '下' ? 'lo' : 'hi'}`}>{QIAN[q][0]}</span><b className="serif">第{q + 1}签 · {QIAN[q][1]}</b></p>
              <p><span className="soft">解曰：</span>{QIAN[q][4]}</p>
            </div>
          </div>
        )}
      </section>

      {/* ── 时辰 ── */}
      <section className="block">
        <h3 className="label">时辰</h3>
        <div className="hours">
          {o.hours.filter((h) => h.kind === 'good' || h.kind === 'caution').map((h) => (
            <div key={h.branch} className={`hour${h.kind === 'good' ? '' : ' is-caution'}`}>
              <b className="serif">{BRANCHES[h.branch]}</b><span>{h.range}</span><em>{h.kind === 'good' ? '顺' : '留心'}</em>
            </div>
          ))}
        </div>
      </section>

      {/* ── 幸运 ── */}
      <section className="block">
        <h3 className="label">今日幸运</h3>
        <div className={`hue${isLight(color[1]) ? ' is-light' : ''}`} style={{ background: color[1] }}>
          <span className="hue-name">{color[0]}</span>
          <span className="hue-hex">{color[1].toUpperCase()} · 属{color[2]}{(me.xi as string[]).includes(color[2]) ? '，你的喜用' : ''}</span>
        </div>
        {color[3] && <p className="hue-intro">{color[3]}</p>}
        <div className="luck">
          <div className="luck-col">
            <div className="swatches">{o.luck.colors.map((c) => <i key={c} title={c} className={c === o.luck.focusColor ? 'on' : ''} style={{ background: SWATCH[c] }} />)}</div>
            <span className="luck-cap">{o.luck.colors.join(' ')}</span>
          </div>
          <div className="luck-col"><b className="serif">{o.luck.directions.join(' ')}</b><span className="luck-cap">方位</span></div>
          <div className="luck-col"><b className="num">{o.luck.numbers.join(' ')}</b><span className="luck-cap">数字</span></div>
        </div>
        <p className="outfit">{o.luck.outfit}</p>
      </section>

      {/* ── 前后七天 ── */}
      <section className="block">
        <h3 className="label">前后七天</h3>
        <nav className="week" aria-label="前后七天">
          {week.map(({ k, d, f: wf, s: ws }) => (
            <button key={k} className={k === 0 ? 'on' : ''} aria-current={k === 0 ? 'date' : undefined} onClick={() => setView(d)}>
              <span className="wk">{ymd(d) === todayKey ? '今' : `${d.getMonth() + 1}/${d.getDate()}`}</span>
              <span className="wg serif">{wf.pillar.text}</span>
              <span className="dots" aria-label={`${ws}星`}>{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < ws ? 'f' : ''} />)}</span>
            </button>
          ))}
        </nav>
        <button className="btn btn-quiet btn-wide gap-top" disabled={isToday} onClick={() => setView(today())}>{isToday ? '正在看今天' : '回到今天'}</button>
      </section>

      {/* ── 择日 ── */}
      <section className="block">
        <h3 className="label">择日</h3>
        <p className="soft">有件事要定日子？选一件，从今天起往后 60 天里挑。</p>
        <div className="zr-ev" role="group" aria-label="选事情">
          {EVENTS.map((e) => <button key={e.id} className={ev === e.id ? 'on' : ''} aria-pressed={ev === e.id} onClick={() => setEv(ev === e.id ? null : e.id)}>{e.name}</button>)}
        </div>
        {zr && (
          <div className="zr">
            <h4 className="sub-label">{zr.e.name}最好的日子</h4>
            {zr.best.length ? zr.best.map((p) => (
              <button key={+p.date} className="zr-day" onClick={() => setView(p.date)}>
                <span className="zr-date serif">{p.date.getMonth() + 1}月{p.date.getDate()}日<small>周{WEEK[p.date.getDay()]} · {p.o.pillar.text}</small></span>
                <span className="zr-why">{p.good.join('；')}{p.bad.length ? <em>　小心：{p.bad.join('；')}</em> : null}</span>
              </button>
            )) : <p className="soft">这 60 天没有特别合适的，挑个平稳日就行。</p>}
            {zr.avoid.length > 0 && <>
              <h4 className="sub-label">尽量避开</h4>
              {zr.avoid.map((p) => (
                <button key={+p.date} className="zr-day is-bad" onClick={() => setView(p.date)}>
                  <span className="zr-date serif">{p.date.getMonth() + 1}月{p.date.getDate()}日<small>周{WEEK[p.date.getDay()]} · {p.o.pillar.text}</small></span>
                  <span className="zr-why">{p.bad.join('；')}</span>
                </button>
              ))}
            </>}
            <p className="soft f-hint gap-top">怎么挑的：先看通书古法——黄历宜忌、建除（破日不用）、值神黄道黑道，由 lunar-javascript 按《协纪辨方书》算出；再看你的盘——日干喜忌、流日宫位、四化、冲不冲你日支。古法是传统规则，按盘的加减分是本 App 自己定的。</p>
          </div>
        )}
      </section>

      {/* ── 对答案 ── */}
      <section className="block">
        <h3 className="label">对答案</h3>
        {key > todayKey ? <p className="soft">到了这一天再来对答案。</p> : (
          <>
            <p>{isToday ? '今天' : '这一天'}的运势准吗？</p>
            <div className="verdict3" role="group" aria-label="准不准">
              {VERDICTS.map(([n, t]) => <button key={t} className={`pill${v === n ? ' on' : ''}`} aria-pressed={v === n} onClick={() => setVerdict(n)}>{t}</button>)}
            </div>
            {(v === 0 || v === 0.5) && (
              <div className="dir-ask">
                <span>实际比说的</span>
                {([[1, '更好'], [-1, '更差']] as const).map(([n, t]) => <button key={t} className={dv === n ? 'on' : ''} aria-pressed={dv === n} onClick={() => setDir(n)}>{t}</button>)}
              </div>
            )}
          </>
        )}
        <p className="soft f-hint gap-top">{vals.length ? `已经对了 ${vals.length} 天答案，准确率 ${acc}%（一半算半个）` : '还没对过答案'}</p>
        <h4 className="sub-label">对你最灵的规律</h4>
        {rules.best.length ? (
          <ol className="rules">
            {rules.best.map((s) => <li key={s.key}><b className="serif">{s.key}</b><span>{s.n} 天里准 {Math.round(accOf(s) * 100)}%</span></li>)}
          </ol>
        ) : <p className="soft">每条规律至少碰上 3 次才看得出灵不灵。多对几天答案，这里就会列出对你最准的三条；「不准」时再点一下实际更好还是更差，往后的星级会照你的情况调。</p>}
        {rules.worst.length > 0 && <p className="soft gap-top">对你不太灵的：{rules.worst.map((s) => `${s.key}（准 ${Math.round(accOf(s) * 100)}%）`).join('、')}</p>}
      </section>

      {/* ── 欧洲进度、英语打卡 ── */}
      <EuropeView data={data} update={update} />
      <EnglishView data={data} update={update} />
      <p className="credit">
        纹样图片：<a href="https://github.com/dososo/chinese-traditional-patterns" target="_blank" rel="noreferrer">dososo/chinese-traditional-patterns</a>（CC BY-NC 4.0，有裁剪）<br />
        回纹角：enhaopang-dot/chinese-patterns（MIT） · 书法字：马善政（OFL） · 滑动：Lenis（MIT）
      </p>
    </div>
  )
}
