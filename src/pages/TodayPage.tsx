import { ChevronLeft, ChevronRight } from 'lucide-react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react'
import { VerdictPanel } from '../components/DayTools'
import { EnglishQuick } from '../components/EnglishView'
import { Swiper } from '../components/Swiper'
import { pickColor } from '../data/colors'
import { pickPoem } from '../data/poems'
import { GUANYIN } from '../data/guanyin'
import { pickKaodian } from '../data/kaodian'
import { specialDay } from '../data/special'
import { QIAN } from '../data/today-text'
import { adjustedStars, calibrate } from '../lib/calibrate'
import { dayCalc, dayReading } from '../lib/daily'
import { STAR_LABEL } from '../lib/scoring'
import { dayFortune } from '../lib/fortune'
import { addDays, BRANCHES, parseYmd, ymd } from '../lib/ganzhi'
import type { AppData } from '../lib/store'

type Update = (fn: (d: AppData) => AppData) => void
const WEEK = '日一二三四五六'
const MONTH_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const CN_NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
const today = () => {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12)
}
const SWATCH: Record<string, string> = {
  黑: '#141414', 深蓝: '#1d3557', 白: '#ffffff', 银: 'linear-gradient(135deg,#eef0f2,#a4a9b0)', 绿: '#2f7d4a', 青: '#2b7a78',
  红: '#c62a1f', 紫: '#6b3fa0', 黄: '#e0b43a', 咖啡: '#6f4e37',
}
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function TodayPage({ data, update, view, setView }: { data: AppData; update: Update; view: Date; setView: Dispatch<SetStateAction<Date>> }) {
  const me = data.profiles.find((p) => p.isMe) ?? data.profiles[0]
  const chart = me.ziwei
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

  const special = useMemo(() => specialDay(view, me.birth?.date), [view, me.birth?.date])
  const dayNo = Math.floor(Date.UTC(view.getFullYear(), view.getMonth(), view.getDate()) / 864e5)
  const poem = pickPoem(dayNo)
  const kp = pickKaodian(dayNo)
  const color = pickColor(me.xi, dayNo)
  const stars = '★★★★★'.slice(0, shownStars) + '☆☆☆☆☆'.slice(0, 5 - shownStars)
  const starLabel = STAR_LABEL[shownStars]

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
        const gold = ['#922756', '#C97F8C', '#E7B4D0', '#F5F5F4', '#E3E0DA']
        const base = { particleCount: 45, spread: 70, angle: 270, startVelocity: 6, gravity: 0.35, decay: 0.96, drift: 0, ticks: 320, scalar: 0.55, colors: gold, shapes: ['circle', 'square'], zIndex: 40, disableForReducedMotion: true }
        confetti({ ...base, position: { x: 25, y: -5 } })
        confetti({ ...base, position: { x: 75, y: -5 } })
        setTimeout(() => alive && confetti({ ...base, particleCount: 30, position: { x: 50, y: -5 } }), 500)
      }).catch(() => {})
    }, 900)
    return () => { alive = false; clearTimeout(t) }
  }, [lucky, key])

  /* 各段进入视野时写出来 */
  const rootRef = useRef<HTMLDivElement>(null)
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
    // 手机上用系统自己的滚动：接管手指滑动在 iPhone 上会让底栏跟着晃
    if (still || !matchMedia('(pointer: fine)').matches) return () => io?.disconnect()
    let lenis: Lenis | undefined
    let raf = 0
    try {
      lenis = new Lenis({ lerp: 0.08, smoothWheel: true })
      const loop = (t: number) => { lenis?.raf(t); raf = requestAnimationFrame(loop) }
      raf = requestAnimationFrame(loop)
    } catch {
      lenis = undefined
    }
    return () => {
      io?.disconnect()
      cancelAnimationFrame(raf)
      lenis?.destroy()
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
  /* 以前求的老签（q）照旧显示；从现在起求的是观音灵签（g） */
  const q = data.daily.qian[key]
  const g = data.daily.gy[key]
  const [shaking, setShaking] = useState(false)
  const draw = () => {
    if (!isToday || q !== undefined || g !== undefined || shaking) return
    setShaking(true)
    setTimeout(() => {
      const n = Math.floor(Math.random() * GUANYIN.length)
      update((d) => (d.daily.qian[todayKey] !== undefined || d.daily.gy[todayKey] !== undefined ? d : { ...d, daily: { ...d.daily, gy: { ...d.daily.gy, [todayKey]: n } } }))
      setShaking(false)
    }, reduced() ? 0 : 900)
  }

  const stem = f.pillar.text[0]
  const branch = f.pillar.text[1]
  const lunar = f.lunar
  const dayOfYear = Math.round((Date.UTC(view.getFullYear(), view.getMonth(), view.getDate()) - Date.UTC(view.getFullYear(), 0, 0)) / 864e5)

  return (
    <div className="today" style={{ '--tint': color[1] } as CSSProperties} ref={rootRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {/* ── 顶上：日期、干支、今日一句（直接压在壁纸上，没有卡片） ── */}
      <header className="gl-head">
        <div className="gl-kick">
          <span>No. {dayOfYear} · {view.getFullYear()}</span>
          <div className="gl-nav">
            <button className="ghost-btn" aria-label="前一天" onClick={() => setView((x) => addDays(x, -1))}><ChevronLeft size={17} strokeWidth={1.2} /></button>
            <button className="ghost-btn" aria-label="后一天" onClick={() => setView((x) => addDays(x, 1))}><ChevronRight size={17} strokeWidth={1.2} /></button>
          </div>
        </div>
        <div className="gl-date">
          <b className="gl-day">{view.getDate()}</b>
          <div className="gl-meta">
            <span className="gl-month">{MONTH_EN[view.getMonth()]}</span>
            <span className="gl-greg">{isToday && '今天 · '}{CN_NUM[view.getMonth() + 1]}月 · 周{WEEK[view.getDay()]}</span>
          </div>
        </div>
        <p className="leaf-gz gl-gz serif">{stem}{branch}日<small>农历{lunar.monthCn}{lunar.dayCn}</small></p>
        <figure className="gl-poem" aria-label={`今日一句：${poem[0]}。${poem[2]}《${poem[1]}》`}>
          <blockquote className="serif">{poem[0]}</blockquote>
          <figcaption>{poem[2]}《{poem[1]}》</figcaption>
        </figure>
      </header>

      {/* ── 今日运势：八字的星级、总评、会遇到的事、五项，紫微流日合在一起 ── */}
      <section className="block lead-block">
        <h3 className="label" data-en="01 / Fortune">今日运势</h3>
        <p className="hero-m"><b aria-label={`${shownStars}星`}>{stars}</b> {starLabel}</p>
        <p className="leaf-line serif">{o.summary}</p>
        <h3 className="label sm">今天会遇到的事</h3>
        <ol className="events">
          {o.events.map((e, i) => <li key={i}><span className="ev-no">{String(i + 1).padStart(2, '0')}</span><span>{e}</span></li>)}
        </ol>
        {/* 五项：点哪一项，就在下面展开那一项的细说 */}
        <div className="fbars gap-top">
          {r.cats.map((c, i) => (
            <details key={c.name} className="fbar-d">
              <summary className={`fbar${c.value === Math.max(...r.cats.map((x) => x.value)) ? ' is-top' : ''}`}>
                <span>{c.name}</span>
                <span className="fbar-t" role="img" aria-label={`${c.name} ${c.value} 分（满分 5）`}><i style={{ width: `${(c.value / 5) * 100}%` }} /></span>
                <span className="fbar-n">{c.value.toFixed(1)}</span>
              </summary>
              <p className="fbar-x">{r.detail[i]?.[1]}</p>
            </details>
          ))}
        </div>
        <p className="soft f-hint gap-top">点哪一项，看那一项的细说。</p>
        <h3 className="label sm">紫微流日</h3>
        {r.zw ? (
          <p className="zw2-head"><b className="serif">{r.zw.branch}</b>流日命宫走到本命{r.zw.palace.n}（{r.zw.palace.st}）</p>
        ) : <p className="soft">还没有导入紫微盘。</p>}
      </section>

      {/* ── 左右滑：宜忌、每日一签、今天学习、对答案 ── */}
      <Swiper labels={['宜忌', '每日一签', '今天学习', '对答案']}>
        {/* ── 宜忌 ── */}
        <section className="block yiji">
          <div><span className="yj-mark serif is-yi">宜</span><p>{o.yi.split('，').map((t) => <span key={t}>{t}</span>)}</p></div>
          <div><span className="yj-mark serif">忌</span><p>{o.ji.split('，').map((t) => <span key={t}>{t}</span>)}</p></div>
        </section>
        {/* ── 每日一签 ── */}
        <section className="block qian">
          <h3 className="label" data-en="03 / Oracle">每日一签</h3>
          {q === undefined && g === undefined ? (
            <div className="qx-ask">
              <div className={`qx-seal serif${shaking ? ' shake' : ''}`} aria-hidden>签</div>
              {isToday ? (
                <>
                  <p className="qx-hint">心里想着今天的事，每天只求一签</p>
                  <button className="btn btn-primary" onClick={draw} disabled={shaking}>{shaking ? '摇签中……' : '摇一摇，求一签'}</button>
                </>
              ) : (
                <p className="qx-hint">{key > todayKey ? '到了这一天再来求签' : '这一天没有求签'}</p>
              )}
            </div>
          ) : g !== undefined ? (
            <div className="qx-res" aria-live="polite">
              <p className="qx-meta"><span>观音灵签 · 第{g + 1}签</span><span className={`qx-lv lv-${GUANYIN[g].lv === '下' ? 'lo' : 'hi'}`}>{GUANYIN[g].lv}签</span></p>
              <h4 className="qx-title serif">{GUANYIN[g].title}</h4>
              <div className="qx-poem serif" aria-label={GUANYIN[g].poem.join('，')}>
                {GUANYIN[g].poem.map((l) => <span key={l}>{l}</span>)}
              </div>
              <p className="qx-bai">{GUANYIN[g].bai}</p>
              <dl className="qx-dl">
                <div><dt>事业</dt><dd>{GUANYIN[g].shiye}</dd></div>
                <div><dt>感情</dt><dd>{GUANYIN[g].ganqing}</dd></div>
                <div><dt>财运</dt><dd>{GUANYIN[g].caiyun}</dd></div>
              </dl>
            </div>
          ) : q !== undefined && (
            <div className="qx-res" aria-live="polite">
              <p className="qx-meta"><span>第{q + 1}签</span><span className={`qx-lv lv-${QIAN[q][0] === '下' ? 'lo' : 'hi'}`}>{QIAN[q][0]}签</span></p>
              <h4 className="qx-title serif">{QIAN[q][1]}</h4>
              <div className="qx-poem serif" aria-label={`${QIAN[q][2]}，${QIAN[q][3]}`}>
                <span>{QIAN[q][2]}</span>
                <span>{QIAN[q][3]}</span>
              </div>
              <p className="qx-bai">{QIAN[q][4]}</p>
            </div>
          )}
        </section>
        {/* ── 今天学习：专升本考点 + 英语打卡 ── */}
        <EnglishQuick data={data} update={update}>
          <p className="verse-kp"><b>专升本 · {kp[0]}</b>{kp[1]}</p>
        </EnglishQuick>
        {/* ── 对答案：看哪一天，就对哪一天的准不准 ── */}
        <VerdictPanel data={data} update={update} view={view} />
      </Swiper>

      {/* ── 展开看更多 ── */}
      <details className="more" onToggle={(e) => e.currentTarget.querySelectorAll<HTMLElement>('.block').forEach((b) => { b.dataset.in = '1' })}>
        <summary className="more-sum">展开看更多<small>八字紫微细说 · 时辰 · 幸运 · 干支农历</small></summary>
        {/* ── 八字和紫微的细说 ── */}
        <section className="block">
          <h3 className="label" data-en="Detail">八字紫微细说</h3>
          <div className="fdetail">
            <p>{r.lead.replace(/^今天[^，]*，/, '')}</p>
          </div>
          {r.zw && (
            <div className="zw2 gap-top">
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
          )}
        </section>

        {/* ── 时辰 ── */}
        <section className="block">
          <h3 className="label" data-en="Hours">时辰</h3>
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
          <h3 className="label" data-en="Luck">今日幸运</h3>
          <p className="hue-intro"><i className="yj-hue" style={{ background: color[1] }} />本命色 {color[0]}{color[3] ? `（${color[3].replace(/^\d[，,:：]\s*/, '')}）` : ''}，属{color[2]}</p>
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

        {/* ── 干支农历 ── */}
        <section className="block">
          <h3 className="label" data-en="Calendar">干支农历</h3>
          <p>{stem}{branch}日 · 农历{lunar.monthCn}{lunar.dayCn}{r.zw ? ` · 流日${r.zw.palace.n}` : ''}</p>
        </section>
      </details>

      <p className="credit">
        纹样图片：<a href="https://github.com/dososo/chinese-traditional-patterns" target="_blank" rel="noreferrer">dososo/chinese-traditional-patterns</a>（CC BY-NC 4.0，有裁剪）<br />
        回纹角：enhaopang-dot/chinese-patterns（MIT） · 书法字：马善政（OFL） · 滑动：Lenis（MIT）
      </p>
    </div>
  )
}
