import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Seal } from '../components/Seal'
import { dayFortune } from '../lib/fortune'
import { addDays, BRANCHES, STEMS, ymd } from '../lib/ganzhi'
import type { Profile } from '../lib/profile'
import { currentDasha } from '../lib/parsers/vedic'
import { PLANET_THEME } from '../lib/timeline'
import { lunarOf } from '../lib/ziwei'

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

export function TodayPage({ profile }: { profile: Profile }) {
  const [view, setView] = useState(today)
  const f = useMemo(() => dayFortune(profile, view), [profile, view])
  const lunar = useMemo(() => lunarOf(view), [view])
  const isToday = ymd(view) === ymd(today())
  const week = useMemo(
    () => [-3, -2, -1, 0, 1, 2, 3].map((k) => {
      const d = addDays(view, k)
      return { k, d, f: dayFortune(profile, d) }
    }),
    [profile, view],
  )

  const touch = useRef<{ x: number; y: number } | null>(null)
  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    const s = touch.current
    touch.current = null
    if (!s) return
    const dx = e.changedTouches[0].clientX - s.x
    const dy = e.changedTouches[0].clientY - s.y
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) setView((v) => addDays(v, dx < 0 ? 1 : -1))
  }

  const stem = STEMS[f.pillar.stem]
  const branch = BRANCHES[f.pillar.branch]
  const zw = f.ziwei
  const good = f.hours.filter((h) => h.kind === 'good')
  const caution = f.hours.find((h) => h.kind === 'caution')
  const dasha = profile.charts.vedic && !profile.baziZiweiOnly ? currentDasha(profile.charts.vedic, ymd(view)) : undefined
  const lord = (s: string) => s.replace('北交点', '罗睺').replace('南交点', '计都')

  return (
    <div className="today" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {/* ── 第一屏：黄历页 ── */}
      <section className="leaf" key={ymd(view)}>
        <div className="leaf-date">
          <button className="ghost-btn" aria-label="前一天" onClick={() => setView((v) => addDays(v, -1))}>
            <ChevronLeft size={18} strokeWidth={1.4} />
          </button>
          <div className="leaf-greg">
            <span>{view.getFullYear()}</span>
            <span className="dot" />
            <span>{CN_NUM[view.getMonth() + 1]}月{view.getDate()}日</span>
            <span className="dot" />
            <span>周{WEEK[view.getDay()]}</span>
          </div>
          <button className="ghost-btn" aria-label="后一天" onClick={() => setView((v) => addDays(v, 1))}>
            <ChevronRight size={18} strokeWidth={1.4} />
          </button>
        </div>

        <div className="leaf-body">
          <div className="leaf-lunar serif" aria-label={lunar.label}>
            <span>{lunar.yearGz}年</span>
            <span className="leaf-lunar-md">{lunar.monthCn}{lunar.dayCn}</span>
          </div>
          <h2 className="leaf-gz serif" aria-label={`${stem}${branch}日`}>
            <span>{stem}</span>
            <span>{branch}</span>
          </h2>
          <div className="leaf-seal">
            <Seal stars={f.stars} label={f.starLabel} />
          </div>
        </div>

        <p className="leaf-line serif">{f.summary}</p>
        <p className="leaf-meta">
          {stem} {fmt(f.stemScore)}
          <span className="sep">／</span>
          {branch} {fmt(f.branchScore)}
          {f.tags.length > 0 && <span className="sep">·</span>}
          {f.tags.join('　')}
        </p>
      </section>

      {/* ── 宜忌 ── */}
      <section className="block yiji">
        <div>
          <span className="yj-mark serif is-yi">宜</span>
          <p>{f.yi.split('，').map((t) => <span key={t}>{t}</span>)}</p>
        </div>
        <div>
          <span className="yj-mark serif">忌</span>
          <p>{f.ji.split('，').map((t) => <span key={t}>{t}</span>)}</p>
        </div>
      </section>

      {/* ── 会遇到什么事 ── */}
      <section className="block">
        <h3 className="label">今天会遇到</h3>
        <ol className="events">
          {f.events.map((e, i) => (
            <li key={i}>
              <span className="ev-no">{String(i + 1).padStart(2, '0')}</span>
              <span>{e}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* ── 吉时 ── */}
      <section className="block">
        <h3 className="label">时辰</h3>
        <div className="hours">
          {good.map((h) => (
            <div key={h.branch} className="hour">
              <b className="serif">{BRANCHES[h.branch]}</b>
              <span>{h.range}</span>
              <em>顺</em>
            </div>
          ))}
          {caution && (
            <div className="hour is-caution">
              <b className="serif">{BRANCHES[caution.branch]}</b>
              <span>{caution.range}</span>
              <em>留心</em>
            </div>
          )}
        </div>
      </section>

      {/* ── 幸运 ── */}
      <section className="block">
        <h3 className="label">幸运</h3>
        <div className="luck">
          <div className="luck-col">
            <div className="swatches">
              {f.luck.colors.map((c) => (
                <i key={c} title={c} className={c === f.luck.focusColor ? 'on' : ''} style={{ background: SWATCH[c] }} />
              ))}
            </div>
            <span className="luck-cap">{f.luck.colors.join(' ')}</span>
          </div>
          <div className="luck-col">
            <b className="serif">{f.luck.directions.join(' ')}</b>
            <span className="luck-cap">方位</span>
          </div>
          <div className="luck-col">
            <b className="num">{f.luck.numbers.join(' ')}</b>
            <span className="luck-cap">数字</span>
          </div>
        </div>
        <p className="outfit">{f.luck.outfit}</p>
      </section>

      {/* ── 紫微流日 ── */}
      <section className="block">
        <h3 className="label">紫微流日</h3>
        {zw ? (
          <>
            <div className="zw">
              <div className="zw-gong">
                <b className="serif">{BRANCHES[zw.liuRi]}</b>
                <span>{zw.liuRiNatal ? zw.liuRiNatal.name : ''}</span>
              </div>
              <div className="zw-hua">
                {zw.hua.map((h) => (
                  <div key={h.kind} className={h.kind === '化禄' ? 'is-lu' : h.kind === '化忌' ? 'is-ji' : ''}>
                    <span className="zw-k serif">{h.kind.slice(1)}</span>
                    <span className="zw-s">{h.star}</span>
                    <span className="zw-p">{h.palace ? h.palace.name : '—'}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="zw-sum">{zw.summary}</p>
          </>
        ) : (
          <p className="soft">还没有导入 {profile.name} 的紫微盘。导入后这里会显示流日四化。</p>
        )}
      </section>

      {/* ── 印占大运 ── */}
      {dasha?.main && (
        <section className="block">
          <h3 className="label">印占大运</h3>
          <div className="vd-now">
            <div>
              <span>主限</span>
              <b className="serif">{lord(dasha.main.lord)}</b>
              <em>到 {dasha.main.end.replaceAll('-', '.')}</em>
            </div>
            {dasha.sub && (
              <div>
                <span>子限</span>
                <b className="serif">{lord(dasha.sub.lord)}</b>
                <em>到 {dasha.sub.end.replaceAll('-', '.')}</em>
              </div>
            )}
          </div>
          <p className="vd-theme">
            这几年的主题是{PLANET_THEME[dasha.main.lord] ?? '—'}
            {dasha.sub && <>；眼下这段偏{PLANET_THEME[dasha.sub.lord] ?? '—'}</>}。
          </p>
        </section>
      )}

      {/* ── 前后七天 ── */}
      <nav className="week" aria-label="前后七天">
        {week.map(({ k, d, f: wf }) => (
          <button key={k} className={k === 0 ? 'on' : ''} aria-current={k === 0 ? 'date' : undefined} onClick={() => setView(d)}>
            <span className="wk">{ymd(d) === ymd(today()) ? '今' : WEEK[d.getDay()]}</span>
            <span className="wg serif">{wf.pillar.text}</span>
            <span className="dots" aria-label={`${wf.stars}星`}>
              {Array.from({ length: 5 }, (_, i) => <i key={i} className={i < wf.stars ? 'f' : ''} />)}
            </span>
          </button>
        ))}
      </nav>

      {!isToday && (
        <button className="back-today" onClick={() => setView(today())}>回到今天</button>
      )}
    </div>
  )
}

const fmt = (n: number) => (n > 0 ? `+${n}` : n === 0 ? '±0' : `−${-n}`)
