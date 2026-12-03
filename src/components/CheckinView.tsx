import { Check, ChevronLeft, ChevronRight, GripVertical, Plus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { addDays, dayKey, dayPassed, dayRate, lastDays, monthGrid, PASS_RATE, streak } from '../lib/log'
import { newId, type AppData, type CheckItem, type Checkin } from '../lib/store'

type Update = (fn: (d: AppData) => AppData) => void
const WEEK = ['一', '二', '三', '四', '五', '六', '日']
const wd = (d: Date) => WEEK[(d.getDay() + 6) % 7]

export function CheckinView({ data, update }: { data: AppData; update: Update }) {
  const c = data.checkin
  const setC = (fn: (c: Checkin) => Checkin) => update((d) => ({ ...d, checkin: fn(d.checkin) }))
  const [today] = useState(() => new Date())
  const [day, setDay] = useState(today)
  const [editing, setEditing] = useState(false)
  const [cal, setCal] = useState(() => ({ y: today.getFullYear(), m: today.getMonth() }))
  const [pick, setPick] = useState<string | null>(null)

  const key = dayKey(day)
  const done = new Set(c.days[key] ?? [])
  const rate = dayRate(c, key)
  const isToday = key === dayKey(today)
  const toggle = (id: string) => setC((x) => {
    const cur = new Set(x.days[key] ?? [])
    if (cur.has(id)) cur.delete(id)
    else cur.add(id)
    return { ...x, days: { ...x.days, [key]: x.items.map((i) => i.id).filter((i) => cur.has(i)) } }
  })
  const st = streak(c, today)
  const week = lastDays(today, 7)
  const grid = monthGrid(cal.y, cal.m)
  const thisMonth = cal.y === today.getFullYear() && cal.m === today.getMonth()
  const doneN = c.items.filter((i) => done.has(i.id)).length

  return (
    <>
      <section className="block first">
        <div className="ck-top">
          <div>
            <p className="ck-streak serif">{st}<small>天</small></p>
            <p className="soft">连续达标（完成六成以上）</p>
          </div>
          <div className="ck-day">
            <button className="ghost-btn" aria-label="前一天" onClick={() => setDay(addDays(day, -1))}><ChevronLeft size={18} strokeWidth={1.4} /></button>
            <span>{isToday ? '今天' : `${day.getMonth() + 1}月${day.getDate()}日`}<small>周{wd(day)}</small></span>
            <button className="ghost-btn" aria-label="后一天" disabled={isToday} onClick={() => setDay(addDays(day, 1))}><ChevronRight size={18} strokeWidth={1.4} /></button>
          </div>
        </div>
        <p className={`ck-rate ${rate >= PASS_RATE - 1e-9 ? 'ok' : ''}`}>
          完成 {doneN}/{c.items.length}
          {rate >= PASS_RATE - 1e-9 ? <b> · 达标</b> : <span> · 再做 {Math.max(0, Math.ceil(c.items.length * PASS_RATE - 1e-9) - doneN)} 项就达标</span>}
        </p>
        {editing ? (
          <ItemEditor items={c.items} onChange={(items) => setC((x) => ({ ...x, items }))} onDone={() => setEditing(false)} />
        ) : (
          <>
            <ul className="ck-list">
              {c.items.map((i) => (
                <li key={i.id}>
                  <button aria-pressed={done.has(i.id)} className={done.has(i.id) ? 'on' : ''} onClick={() => toggle(i.id)}>
                    <span className="ck-box">{done.has(i.id) && <Check size={14} strokeWidth={2.2} />}</span>
                    <span>{i.name}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn btn-quiet btn-wide" onClick={() => setEditing(true)}>增删、排序</button>
          </>
        )}
      </section>

      <section className="block">
        <h3 className="label">最近 7 天</h3>
        <div className="ckw" role="img" aria-label={`最近 7 天完成率：${week.map((d) => `${d.getMonth() + 1}月${d.getDate()}日 ${Math.round(dayRate(c, dayKey(d)) * 100)}%`).join('，')}`}>
          <span className="ckw-line" style={{ bottom: `calc((100% - 14px) * ${PASS_RATE})` }}><em>六成</em></span>
          {week.map((d) => {
            const r = dayRate(c, dayKey(d))
            return (
              <div key={dayKey(d)} className={`ckw-col ${dayPassed(c, dayKey(d)) ? 'ok' : ''}`}>
                <span className="ckw-v">{r ? `${Math.round(r * 100)}` : ''}</span>
                <span className="ckw-bar"><i style={{ height: `${r * 100}%` }} /></span>
              </div>
            )
          })}
        </div>
        <div className="ckw-x">{week.map((d) => <span key={dayKey(d)}>{dayKey(d) === dayKey(today) ? '今' : wd(d)}</span>)}</div>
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
            const r = dayRate(c, k)
            const future = d > today
            const lvl = future || !r ? 0 : Math.min(4, Math.ceil(r * 4))
            return (
              <button key={k} className={`heat-c l${lvl}${dayPassed(c, k) ? ' ok' : ''}${pick === k ? ' sel' : ''}`} disabled={future}
                aria-label={`${d.getMonth() + 1}月${d.getDate()}日 完成 ${Math.round(r * 100)}%`}
                onClick={() => setPick(pick === k ? null : k)}>
                {d.getDate()}
              </button>
            )
          })}
        </div>
        <p className="heat-read">
          {pick ? <>{Number(pick.slice(5, 7))}月{Number(pick.slice(8))}日 完成 {Math.round(dayRate(c, pick) * 100)}%{dayPassed(c, pick) ? '，达标' : ''}<button className="link" onClick={() => { setDay(new Date(Number(pick.slice(0, 4)), Number(pick.slice(5, 7)) - 1, Number(pick.slice(8)))); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>去补记</button></> : <span className="soft">颜色越深做得越多，红圈是达标的日子。点一天看详情。</span>}
        </p>
      </section>
    </>
  )
}

/** 清单编辑：按住左边把手上下拖动排序；键盘可用上下方向键 */
function ItemEditor({ items, onChange, onDone }: { items: CheckItem[]; onChange: (x: CheckItem[]) => void; onDone: () => void }) {
  const [name, setName] = useState('')
  const [drag, setDrag] = useState<string | null>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return
    const x = [...items]
    const [it] = x.splice(from, 1)
    x.splice(to, 0, it)
    onChange(x)
  }
  const onMove = (e: React.PointerEvent) => {
    if (!drag || !listRef.current) return
    const rows = [...listRef.current.children] as HTMLElement[]
    const from = items.findIndex((i) => i.id === drag)
    let to = rows.findIndex((r) => {
      const b = r.getBoundingClientRect()
      return e.clientY < b.top + b.height / 2
    })
    if (to === -1) to = rows.length - 1
    else if (to > from) to -= 1
    move(from, to)
  }
  const add = () => {
    const n = name.trim()
    if (!n) return
    onChange([...items, { id: newId(), name: n }])
    setName('')
  }
  return (
    <>
      <ul className="ck-edit" ref={listRef} onPointerMove={onMove} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)}>
        {items.map((i, idx) => (
          <li key={i.id} className={drag === i.id ? 'dragging' : ''}>
            <button className="ghost-btn grip" aria-label={`拖动排序：${i.name}（也可用上下键）`}
              onPointerDown={(e) => { e.currentTarget.releasePointerCapture?.(e.pointerId); setDrag(i.id) }}
              onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); move(idx, idx + (e.key === 'ArrowUp' ? -1 : 1)) } }}>
              <GripVertical size={16} strokeWidth={1.4} />
            </button>
            <input className="field" value={i.name} maxLength={16} aria-label="项目名" onChange={(e) => onChange(items.map((x) => (x.id === i.id ? { ...x, name: e.target.value } : x)))} />
            <button className="ghost-btn" aria-label={`删掉 ${i.name}`} disabled={items.length <= 1} onClick={() => onChange(items.filter((x) => x.id !== i.id))}><Trash2 size={15} strokeWidth={1.4} /></button>
          </li>
        ))}
      </ul>
      <div className="row-gap ck-add">
        <input className="field" placeholder="加一项，比如：散步二十分钟" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="btn" disabled={!name.trim()} onClick={add}><Plus size={16} strokeWidth={1.4} /></button>
      </div>
      <button className="btn btn-primary btn-wide" onClick={() => { onChange(items.map((i) => ({ ...i, name: i.name.trim() || '未命名' }))); onDone() }}>好了</button>
    </>
  )
}
