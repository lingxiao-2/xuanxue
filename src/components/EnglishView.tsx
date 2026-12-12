import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { dayKey, englishStreak, monthGrid } from '../lib/log'
import type { AppData } from '../lib/store'

type Update = (fn: (d: AppData) => AppData) => void
const WEEK = ['一', '二', '三', '四', '五', '六', '日']

/** 英语打卡：练完点一下；日历里点哪天就补卡或取消那天 */
export function EnglishView({ data, update }: { data: AppData; update: Update }) {
  const days = data.english.days
  const [today] = useState(() => new Date())
  const [cal, setCal] = useState(() => ({ y: today.getFullYear(), m: today.getMonth() }))
  const done = new Set(days)
  const tk = dayKey(today)
  const toggle = (k: string) => update((d) => {
    const cur = new Set(d.english.days)
    if (cur.has(k)) cur.delete(k)
    else cur.add(k)
    return { ...d, english: { days: [...cur].sort() } }
  })
  const grid = monthGrid(cal.y, cal.m)
  const thisMonth = cal.y === today.getFullYear() && cal.m === today.getMonth()

  return (
    <>
      <section className="block">
        <h3 className="label">英语打卡</h3>
        <div className="ck-top">
          <div>
            <p className="ck-streak serif">{englishStreak(days, today)}<small>天</small></p>
            <p className="soft">连续打卡（周日没练不算断）</p>
          </div>
          <div>
            <p className="ck-streak serif">{done.size}<small>天</small></p>
            <p className="soft">累计</p>
          </div>
        </div>
        <ul className="ck-list" style={{ marginTop: 16 }}>
          <li>
            <button aria-pressed={done.has(tk)} className={done.has(tk) ? 'on' : ''} onClick={() => toggle(tk)}>
              <span className="ck-box">{done.has(tk) && <Check size={14} strokeWidth={2.2} />}</span>
              <span>{done.has(tk) ? '今天练过英语了' : '今天练完英语，点一下打卡'}</span>
            </button>
          </li>
        </ul>
      </section>

      <section className="block">
        <div className="row-between">
          <h3 className="label">{cal.y} 年 {cal.m + 1} 月</h3>
          <div className="mswitch">
            <button className="ghost-btn" aria-label="上个月" onClick={() => setCal(({ y, m }) => (m === 0 ? { y: y - 1, m: 11 } : { y, m: m - 1 }))}><ChevronLeft size={18} strokeWidth={1.4} /></button>
            <button className="ghost-btn" aria-label="下个月" disabled={thisMonth} onClick={() => setCal(({ y, m }) => (m === 11 ? { y: y + 1, m: 0 } : { y, m: m + 1 }))}><ChevronRight size={18} strokeWidth={1.4} /></button>
          </div>
        </div>
        <div className="heat">
          {WEEK.map((w) => <span key={w} className="heat-h">{w}</span>)}
          {grid.map((d, i) => {
            if (!d) return <span key={`e${i}`} />
            const k = dayKey(d)
            const on = done.has(k)
            return (
              <button key={k} className={`heat-c ${on ? 'l4' : 'l0'}`} disabled={d > today} aria-pressed={on}
                aria-label={`${d.getMonth() + 1}月${d.getDate()}日 ${on ? '练过，点一下取消' : '没打卡，点一下补卡'}`}
                onClick={() => toggle(k)}>
                {d.getDate()}
              </button>
            )
          })}
        </div>
        <p className="heat-read"><span className="soft">红色是练过英语的日子。点哪天就给那天补卡，再点一下取消。</span></p>
      </section>
    </>
  )
}

/** 「今日」页上的英语打卡：只有一行按钮和连续天数；日历在「我的」里 */
export function EnglishQuick({ data, update }: { data: AppData; update: Update }) {
  const days = data.english.days
  const [today] = useState(() => new Date())
  const tk = dayKey(today)
  const on = days.includes(tk)
  const toggle = () => update((d) => {
    const cur = new Set(d.english.days)
    if (cur.has(tk)) cur.delete(tk)
    else cur.add(tk)
    return { ...d, english: { days: [...cur].sort() } }
  })
  return (
    <section className="block">
      <h3 className="label">英语打卡 · 连续 {englishStreak(days, today)} 天</h3>
      <ul className="ck-list">
        <li>
          <button aria-pressed={on} className={on ? 'on' : ''} onClick={toggle}>
            <span className="ck-box">{on && <Check size={14} strokeWidth={2.2} />}</span>
            <span>{on ? '今天练过英语了' : '今天练完英语，点一下打卡'}</span>
          </button>
        </li>
      </ul>
    </section>
  )
}
