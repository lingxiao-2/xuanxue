import { ChevronLeft, ChevronRight, Undo2 } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Seal } from '../components/Seal'
import { dayFortune } from '../lib/fortune'
import { addDays, BRANCHES, STEMS, ymd } from '../lib/ganzhi'
import type { Profile } from '../lib/profile'
import { lunarOf } from '../lib/ziwei'

const WEEK = '日一二三四五六'
const CN_NUM = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二']
const today = () => {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12)
}

interface Props {
  profile: Profile
}

export function TodayPage({ profile }: Props) {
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

  return (
    <div className="today" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="almanac">
        <div className="almanac-top">
          <button className="icon-btn" aria-label="前一天" onClick={() => setView((v) => addDays(v, -1))}>
            <ChevronLeft size={22} strokeWidth={1.6} />
          </button>
          <div className="almanac-date">
            <div className="greg">
              <span className="serif">{CN_NUM[view.getMonth() + 1]}月</span>
              <b className="serif">{view.getDate()}</b>
              <span>周{WEEK[view.getDay()]}</span>
            </div>
            <div className="lunar">{lunar.label}{isToday ? ' · 今日' : ''}</div>
          </div>
          <button className="icon-btn" aria-label="后一天" onClick={() => setView((v) => addDays(v, 1))}>
            <ChevronRight size={22} strokeWidth={1.6} />
          </button>
        </div>

        <div className="hero" key={ymd(view)}>
          <div className="gz serif" aria-label={`${stem}${branch}日`}>
            <span>{stem}</span>
            <span>{branch}</span>
          </div>
          <div className="hero-side">
            <Seal stars={f.stars} label={f.starLabel} />
            <div className="score-line">
              <span>天干 {stem} {fmt(f.stemScore)}</span>
              <span>地支 {branch} {fmt(f.branchScore)}</span>
            </div>
          </div>
        </div>

        <p className="summary serif">{f.summary}</p>
        {f.tags.length > 0 && (
          <div className="tags">
            {f.tags.map((t) => <span key={t} className="tag">{t}</span>)}
          </div>
        )}

        <section className="events" aria-labelledby="ev-h">
          <div className="section-label" id="ev-h">会遇到什么事</div>
          <ol>
            {f.events.map((e, i) => (
              <li key={i}><span className="ev-no serif">{CN_NUM[i + 1]}</span><span>{e}</span></li>
            ))}
          </ol>
        </section>

        <div className="yiji">
          <div className="yi">
            <em className="serif">宜</em>
            <span>{f.yi}</span>
          </div>
          <div className="ji">
            <em className="serif">忌</em>
            <span>{f.ji}</span>
          </div>
        </div>

        <div className="section-label">吉时</div>
        <div className="hours">
          {f.hours.map((h) => (
            <div key={h.branch} className={`hour ${h.kind}`}>
              <b className="serif">{BRANCHES[h.branch]}时</b>
              <span>{h.range} 点</span>
              <i>{h.kind === 'good' ? '顺' : '留心'}</i>
            </div>
          ))}
        </div>
      </div>

      <section className="card luck-card">
        <header className="card-head">
          <h2 className="serif">今日幸运</h2>
          <span className="muted">按喜用{profile.xi.join('') || '（未设）'}</span>
        </header>
        <dl className="luck">
          <div>
            <dt>颜色</dt>
            <dd className="swatches">
              {f.luck.colors.map((c) => (
                <span key={c} className={c === f.luck.focusColor ? 'sw on' : 'sw'}>
                  <i style={{ background: SWATCH[c] ?? 'transparent' }} />{c}
                </span>
              ))}
            </dd>
          </div>
          <div>
            <dt>方位</dt>
            <dd className="serif big-dd">{f.luck.directions.join(' · ')}</dd>
          </div>
          <div>
            <dt>数字</dt>
            <dd className="serif big-dd">{f.luck.numbers.join(' · ')}</dd>
          </div>
        </dl>
        <p className="outfit"><b>穿搭</b>{f.luck.outfit}</p>
      </section>

      {zw ? (
        <section className="card ziwei-card">
          <header className="card-head">
            <h2 className="serif">紫微流日</h2>
            <span className="muted">{zw.stem}日四化</span>
          </header>
          <div className="liuri">
            <div className="liuri-gong">
              <span className="muted">流日命宫</span>
              <b className="serif">{BRANCHES[zw.liuRi]}</b>
              <span>{zw.liuRiNatal ? `本命${zw.liuRiNatal.name}` : ''}</span>
              {zw.liuRiNatal && zw.liuRiNatal.majorStars.length > 0 && (
                <span className="muted">{zw.liuRiNatal.majorStars.join(' ')}</span>
              )}
            </div>
            <ul className="hua">
              {zw.hua.map((h) => (
                <li key={h.kind} className={h.kind === '化忌' ? 'is-ji' : h.kind === '化禄' ? 'is-lu' : ''}>
                  <span className="hua-kind serif">{h.kind.slice(1)}</span>
                  <span className="hua-star">{h.star}</span>
                  <span className="hua-where">{h.palace ? `${h.palace.name} · ${BRANCHES[h.palace.branch]}` : '—'}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="ziwei-sum">{zw.summary}</p>
        </section>
      ) : (
        <section className="card muted">还没有导入 {profile.name} 的紫微盘，导入后这里会显示流日四化。</section>
      )}

      <nav className="week" aria-label="前后七天">
        {week.map(({ k, d, f: wf }) => (
          <button
            key={k}
            className={k === 0 ? 'on' : ''}
            aria-current={k === 0 ? 'date' : undefined}
            onClick={() => setView(d)}
          >
            <span className="wk">{ymd(d) === ymd(today()) ? '今' : WEEK[d.getDay()]}</span>
            <span className="wd">{d.getDate()}</span>
            <span className="wg serif">{wf.pillar.text}</span>
            <span className="dots" aria-label={`${wf.stars}星`}>
              {Array.from({ length: 5 }, (_, i) => <i key={i} className={i < wf.stars ? 'f' : ''} />)}
            </span>
          </button>
        ))}
      </nav>

      {!isToday && (
        <button className="back-today" onClick={() => setView(today())}>
          <Undo2 size={18} strokeWidth={1.6} /> 回到今天
        </button>
      )}
    </div>
  )
}

const SWATCH: Record<string, string> = {
  黑: '#111111', 深蓝: '#1d3557', 白: '#ffffff', 银: 'linear-gradient(135deg,#e9ebee,#a9adb3)', 绿: '#2f7d4a', 青: '#2b7a78',
  红: '#c62a1f', 紫: '#6b3fa0', 黄: '#e0b43a', 咖啡: '#6f4e37',
}

const fmt = (n: number) => (n > 0 ? `+${n}` : n === 0 ? '±0' : `−${-n}`)
