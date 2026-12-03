import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { addDays, dayKey, dietSummary, lastDays, MEAL_TAGS } from '../lib/log'
import { newId, type AppData, type MealEntry, type MealSlot, type MealTag } from '../lib/store'
import { UndoToast } from './UndoToast'

type Update = (fn: (d: AppData) => AppData) => void
const SLOTS: MealSlot[] = ['早餐', '午餐', '晚餐', '加餐']
const guessSlot = (h: number): MealSlot => (h < 10 ? '早餐' : h < 15 ? '午餐' : h < 21 ? '晚餐' : '加餐')
const TAG_LABEL = Object.fromEntries(MEAL_TAGS.map((t) => [t.id, t.label])) as Record<MealTag, string>

export function DietView({ data, update }: { data: AppData; update: Update }) {
  const [today] = useState(() => new Date())
  const [day, setDay] = useState(today)
  const [slot, setSlot] = useState<MealSlot>(() => guessSlot(today.getHours()))
  const [text, setText] = useState('')
  const [tags, setTags] = useState<MealTag[]>([])
  const [undo, setUndo] = useState<MealEntry | null>(null)

  const key = dayKey(day)
  const isToday = key === dayKey(today)
  const meals = data.meals.filter((m) => m.date === key).sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot))
  const toggle = (t: MealTag) => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])
  const add = () => {
    if (!text.trim()) return
    update((d) => ({ ...d, meals: [...d.meals, { id: newId(), date: key, slot, text: text.trim(), tags }] }))
    setText('')
    setTags([])
  }
  const remove = (m: MealEntry) => {
    update((d) => ({ ...d, meals: d.meals.filter((x) => x.id !== m.id) }))
    setUndo(m)
  }

  const week = lastDays(today, 7).map((d) => {
    const ms = data.meals.filter((m) => m.date === dayKey(d))
    return { d, n: ms.length, has: (t: MealTag) => ms.some((m) => m.tags.includes(t)) }
  })

  return (
    <>
      <section className="block first">
        <div className="row-between">
          <h3 className="label">{isToday ? '今天' : `${day.getMonth() + 1}月${day.getDate()}日`}吃得怎么样</h3>
          <div className="mswitch">
            <button className="ghost-btn" aria-label="前一天" onClick={() => setDay(addDays(day, -1))}><ChevronLeft size={18} strokeWidth={1.4} /></button>
            <button className="ghost-btn" aria-label="后一天" disabled={isToday} onClick={() => setDay(addDays(day, 1))}><ChevronRight size={18} strokeWidth={1.4} /></button>
          </div>
        </div>
        <p className="diet-sum serif">{dietSummary(meals)}</p>
        {meals.length > 0 && (
          <ul className="meals">
            {meals.map((m) => (
              <li key={m.id}>
                <span className="ml-slot">{m.slot}</span>
                <span className="ml-main">
                  <span>{m.text}</span>
                  {m.tags.length > 0 && <small>{m.tags.map((t) => TAG_LABEL[t]).join(' · ')}</small>}
                </span>
                <button className="ghost-btn" aria-label={`删除${m.slot}：${m.text}`} onClick={() => remove(m)}><Trash2 size={15} strokeWidth={1.4} /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="block">
        <h3 className="label">记一餐</h3>
        <div className="seg seg-wide" role="radiogroup" aria-label="哪一餐">
          {SLOTS.map((s) => <button key={s} role="radio" aria-checked={slot === s} className={slot === s ? 'on' : ''} onClick={() => setSlot(s)}>{s}</button>)}
        </div>
        <input className="field" placeholder="一句话：吃了什么" maxLength={50} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <div className="chips pills">
          {MEAL_TAGS.map((t) => <button key={t.id} aria-pressed={tags.includes(t.id)} className={`pill ${tags.includes(t.id) ? 'on' : ''}${t.id === 'carb' || t.id === 'heavy' ? ' warn' : ''}`} onClick={() => toggle(t.id)}>{t.label}</button>)}
        </div>
        <button className="btn btn-primary btn-wide" disabled={!text.trim()} onClick={add}>记下</button>
        <p className="soft f-hint gap-top">不算卡路里，只看有没有吃到该吃的。</p>
      </section>

      <section className="block">
        <h3 className="label">最近 7 天</h3>
        <table className="dweek">
          <thead><tr><th /><th>蛋白质</th><th>蔬菜</th><th>水果</th></tr></thead>
          <tbody>
            {week.map(({ d, n, has }) => (
              <tr key={dayKey(d)}>
                <th>{dayKey(d) === dayKey(today) ? '今天' : `${d.getMonth() + 1}.${d.getDate()}`}</th>
                {n === 0 ? <td colSpan={3} className="soft">没记</td> : (['protein', 'veg', 'fruit'] as const).map((t) => <td key={t}>{has(t) ? <i className="yes" aria-label="有" /> : <span className="no" aria-label="没有">缺</span>}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {undo && <UndoToast key={undo.id} text={`删了${undo.slot}`} onUndo={() => { update((d) => ({ ...d, meals: [...d.meals, undo] })); setUndo(null) }} onClose={() => setUndo(null)} />}
    </>
  )
}
