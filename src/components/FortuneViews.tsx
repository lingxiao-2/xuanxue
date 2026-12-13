import { ChevronDown, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { monthLines, weekAhead, yearLines, type DayLine } from '../lib/forecast'
import { accuracy } from '../lib/history'
import { addDays, dayKey, fromKey } from '../lib/log'
import type { Profile } from '../lib/profile'
import { newId, pushRecord, type AppData, type ProphecyRecord } from '../lib/store'
import { VerdictButtons } from './divine-bits'

type Update = (fn: (d: AppData) => AppData) => void
const WEEK = '日一二三四五六'

export const Dots = ({ n }: { n: number }) => (
  <span className="dots" role="img" aria-label={`${n}星`}>{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < n ? 'f' : ''} />)}</span>
)

function DayRow({ d, children, now, onTap }: { d: Pick<DayLine, 'date' | 'gz' | 'stars' | 'label' | 'line'>; children?: React.ReactNode; now?: boolean; onTap?: () => void }) {
  const dt = fromKey(d.date)
  return (
    <li className={`fl-row${now ? ' now' : ''}`} {...(onTap ? { role: 'button', tabIndex: 0, style: { cursor: 'pointer' }, onClick: onTap, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap() } } } : {})}>
      <div className="fl-head">
        <span className="fl-when">{now ? '今天' : `${dt.getMonth() + 1}.${dt.getDate()}`}<small>周{WEEK[dt.getDay()]}</small></span>
        <span className="fl-gz serif">{d.gz}</span>
        <Dots n={d.stars} />
        <span className={`fl-lb s${d.stars}`}>{d.label}</span>
      </div>
      <p className="fl-line">{d.line}</p>
      {children}
    </li>
  )
}

/* ── 每天：前三天、今天、往后七天；点一下回到「今日」看那天 ── */
export function WeekView({ data, update, profile, goDay }: { data: AppData; update: Update; profile: Profile; goDay?: (d: Date) => void }) {
  const [today] = useState(() => new Date())
  const start = addDays(today, 1)
  const lines = weekAhead(profile, start)
  const shown = [...weekAhead(profile, addDays(today, -3)).slice(0, 4), ...lines]
  const tap = goDay && profile.isMe ? goDay : undefined
  const [open, setOpen] = useState<string | null>(null)
  const mine = data.prophecy.filter((r) => r.profileId === profile.id)
  const saved = mine.some((r) => r.days[0]?.date === lines[0].date)
  const acc = accuracy(mine.flatMap((r) => r.days))
  const todayKey = dayKey(today)

  const save = () => {
    const rec: ProphecyRecord = { id: newId(), at: new Date().toISOString(), profileId: profile.id, profileName: profile.name, days: lines.map((l) => ({ ...l, accurate: null })) }
    update((d) => ({ ...d, prophecy: pushRecord(d.prophecy, rec) }))
  }
  const mark = (id: string, date: string, v: boolean | null) =>
    update((d) => ({ ...d, prophecy: d.prophecy.map((r) => (r.id === id ? { ...r, days: r.days.map((x) => (x.date === date ? { ...x, accurate: v } : x)) } : r)) }))

  return (
    <>
      <section className="block first">
        <h3 className="label">{profile.name}前三天到往后七天</h3>
        <ul className="fl">{shown.map((l) => <DayRow key={l.date} d={l} now={l.date === todayKey} onTap={tap ? () => { const t = fromKey(l.date); t.setHours(12); tap(t) } : undefined} />)}</ul>
        {tap && <p className="soft f-hint gap-top">点哪天就回到「今日」看那天的运势。</p>}
        <p className="soft f-hint gap-top">「存下这份预言」存的是往后七天。</p>
        <button className="btn btn-primary btn-wide" disabled={saved} onClick={save}>{saved ? '这一份已经存过了' : '存下这份预言'}</button>
        <p className="soft f-hint gap-top">存下以后，每过一天回来点「准 / 不准」，准确率会算进「记录 · 准确率」。</p>
      </section>

      <section className="block">
        <h3 className="label">存过的预言</h3>
        {mine.length === 0 ? <p className="soft">还没存过。</p> : (
          <>
            <p className="acc">{acc.rate === null ? '还没标过准不准' : <>标了 {acc.marked} 天，准 {acc.hit} 天，<b className="serif">{acc.rate}%</b></>}</p>
            <ul className="pro-list">
              {mine.map((r) => {
                const a = accuracy(r.days)
                const isOpen = open === r.id
                const pending = r.days.filter((x) => x.date < todayKey && x.accurate === null).length
                return (
                  <li key={r.id}>
                    <button className="pro-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)}>
                      <span>{r.days[0].date.slice(5).replace('-', '.')} – {r.days[r.days.length - 1].date.slice(5).replace('-', '.')}</span>
                      <span className="soft">{a.rate !== null ? `准 ${a.rate}%` : ''}{pending ? `${a.rate !== null ? ' · ' : ''}${pending} 天待标` : ''}</span>
                      <ChevronDown size={16} strokeWidth={1.4} className={isOpen ? 'rot' : ''} />
                    </button>
                    {isOpen && (
                      <>
                        <ul className="fl">
                          {r.days.map((x) => (
                            <DayRow key={x.date} d={x}>
                              <div className="fl-vd">
                                {x.date <= todayKey ? <VerdictButtons value={x.accurate} onChange={(v) => mark(r.id, x.date, v)} /> : <span className="soft">还没到</span>}
                              </div>
                            </DayRow>
                          ))}
                        </ul>
                        <button className="btn btn-quiet btn-wide" onClick={() => update((d) => ({ ...d, prophecy: d.prophecy.filter((x) => x.id !== r.id) }))}><Trash2 size={15} strokeWidth={1.4} /> 删掉这一份</button>
                      </>
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>
    </>
  )
}

/* ── 每月运势 ── */
export function MonthView({ profile }: { profile: Profile }) {
  const [now] = useState(() => new Date())
  const [year, setYear] = useState(now.getFullYear())
  const rows = monthLines(profile, year)
  return (
    <section className="block first">
      <div className="row-between">
        <h3 className="label">{year} 年每月</h3>
        <div className="mswitch">
          <button className="ghost-btn" aria-label="上一年" onClick={() => setYear(year - 1)}><ChevronLeft size={18} strokeWidth={1.4} /></button>
          <button className="ghost-btn" aria-label="下一年" onClick={() => setYear(year + 1)}><ChevronRight size={18} strokeWidth={1.4} /></button>
        </div>
      </div>
      <p className="soft f-hint">按八字流月干支看，换月以节气为准（每月 4–8 号左右）。有印占的话附上当月子限。</p>
      <ul className="fl">
        {rows.map((m) => (
          <li key={m.month} className={`fl-row${year === now.getFullYear() && m.month === now.getMonth() + 1 ? ' now' : ''}`}>
            <div className="fl-head">
              <span className="fl-when">{m.month}月<small>{m.jie}</small></span>
              <span className="fl-gz serif">{m.gz}</span>
              <Dots n={m.stars} />
              <span className={`fl-lb s${m.stars}`}>{m.label}</span>
            </div>
            <p className="fl-line">{m.line}</p>
            {m.dasha && <p className="fl-sub">印占：{m.dasha}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ── 流年 ── */
export function YearView({ profile }: { profile: Profile }) {
  const [now] = useState(() => new Date())
  const rows = yearLines(profile, now.getFullYear(), 10)
  const by = Number(profile.birth.date.slice(0, 4))
  return (
    <section className="block first">
      <h3 className="label">往后十年</h3>
      <p className="soft f-hint">八字看流年干支，紫微看流年命宫落在本命哪一宫，以及这一年的四化。</p>
      <ul className="fl">
        {rows.map((y) => (
          <li key={y.year} className={`fl-row${y.year === now.getFullYear() ? ' now' : ''}`}>
            <div className="fl-head">
              <span className="fl-when">{y.year}<small>{y.year - by + 1} 岁</small></span>
              <span className="fl-gz serif">{y.gz}</span>
              <Dots n={y.stars} />
              <span className={`fl-lb s${y.stars}`}>{y.label}</span>
            </div>
            <p className="fl-line">{y.bazi}</p>
            {y.ziwei && <p className="fl-line">{y.ziwei.line}</p>}
            {y.ziwei && (
              <p className="fl-hua">
                {y.ziwei.hua.map((h) => <span key={h.kind} className={h.kind === '化禄' ? 'lu' : h.kind === '化忌' ? 'ji' : ''}>{h.kind.slice(1)}·{h.star}<em>{h.palace ?? '—'}</em></span>)}
              </p>
            )}
            {y.dayun && <p className="fl-sub">{y.dayun}</p>}
          </li>
        ))}
      </ul>
      {!profile.ziwei && <p className="soft">导入紫微盘后会加上流年命宫和四化。</p>}
    </section>
  )
}
