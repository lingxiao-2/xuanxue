import { ChevronLeft, ChevronRight, Plus, Settings2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { addDays, badMoodSpend, dayKey, fmtMoney, fmtWan, MOOD_LABEL, MOOD_LEVELS, monthlyBalance, savingsMarks, savingsTotal, spendByCategory } from '../lib/log'
import { INCOME_CATEGORIES, newId, SPEND_CATEGORIES, type AppData, type MoodLevel, type Savings, type SavingsEntry, type SavingsGoal } from '../lib/store'
import { HBars, LineChart } from './charts'
import { Sheet } from './Sheet'
import { UndoToast } from './UndoToast'

type Update = (fn: (d: AppData) => AppData) => void
const setSav = (update: Update, fn: (s: Savings) => Savings) => update((d) => ({ ...d, savings: fn(d.savings) }))

const monthOf = (d: Date) => dayKey(d).slice(0, 7)
const shiftMonth = (m: string, k: number) => {
  const [y, mo] = m.split('-').map(Number)
  return monthOf(new Date(y, mo - 1 + k, 1))
}
const mLabel = (m: string) => `${Number(m.slice(0, 4))} 年 ${Number(m.slice(5))} 月`

export function SavingsView({ data, update }: { data: AppData; update: Update }) {
  const s = data.savings
  const [today] = useState(() => new Date())
  const [adding, setAdding] = useState(false)
  const [setting, setSetting] = useState(false)
  const [month, setMonth] = useState(() => monthOf(today))
  const [undo, setUndo] = useState<{ e: SavingsEntry; i: number } | null>(null)
  const [showAll, setShowAll] = useState(false)

  const total = savingsTotal(s)
  const marks = savingsMarks(s)
  const top = Math.max(...marks, total)
  const next = s.goals.map((g) => g.amount).filter((a) => a > total).sort((a, b) => a - b)[0]
  const nextGoal = s.goals.find((g) => g.amount === next)

  const series = monthlyBalance(s, today)
  const cats = spendByCategory(s.entries, month)
  const bad = badMoodSpend(s.entries, month)
  const entries = [...s.entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
  const shown = showAll ? entries : entries.slice(0, 12)

  const remove = (e: SavingsEntry) => {
    const i = s.entries.findIndex((x) => x.id === e.id)
    setSav(update, (v) => ({ ...v, entries: v.entries.filter((x) => x.id !== e.id) }))
    setUndo({ e, i })
  }
  const restore = () => {
    if (!undo) return
    setSav(update, (v) => {
      const list = [...v.entries]
      list.splice(Math.min(undo.i, list.length), 0, undo.e)
      return { ...v, entries: list }
    })
    setUndo(null)
  }

  const lo = series.length ? Math.min(...series.map((p) => p.total)) : 0
  const hi = series.length ? Math.max(...series.map((p) => p.total), ...marks.filter((m) => m <= Math.max(...series.map((p) => p.total)) * 1.15)) : 1
  const step = niceStep((hi - lo) / 3 || hi / 3)
  const yMin = Math.max(0, Math.floor(lo / step) * step - (lo % step === 0 ? step : 0))
  const yMax = Math.ceil(hi / step) * step
  const ticks = Array.from({ length: Math.round((yMax - yMin) / step) + 1 }, (_, i) => yMin + i * step).map((v) => ({ v, label: fmtWan(v).replace(' ', '') }))

  return (
    <>
      <section className="block first sv-head">
        <div className="row-between">
          <h3 className="label">现在一共</h3>
          <button className="ghost-btn" aria-label="设置起始金额和目标" onClick={() => setSetting(true)}><Settings2 size={18} strokeWidth={1.4} /></button>
        </div>
        <p className="sv-total serif"><small>¥</small>{fmtMoney(total)}</p>
        <p className="sv-gap">
          {nextGoal ? <>离「{nextGoal.name || fmtWan(nextGoal.amount)}」还差 <b>{fmtMoney(nextGoal.amount - total)}</b></> : <>所有目标都达到了</>}
        </p>
        <div className="sv-bar" role="progressbar" aria-valuemin={0} aria-valuemax={top} aria-valuenow={Math.max(0, total)} aria-label="攒钱进度">
          <i style={{ width: `${Math.max(0, Math.min(100, (total / top) * 100))}%` }} />
          {marks.map((m) => (
            <span key={m} className={total >= m ? 'reached' : ''} style={{ left: `${(m / top) * 100}%` }}>
              <em>{fmtWan(m)}</em>
            </span>
          ))}
        </div>
        <p className="sv-hint"><span className="tag-red">运势</span>2027 年 9 月前是攒钱最顺的一段，2027 年秋到 2029 年重在守住。</p>
        <button className="btn btn-primary btn-wide" onClick={() => setAdding(true)}><Plus size={16} strokeWidth={1.6} /> 记一笔</button>
      </section>

      {series.length > 0 && (
        <section className="block">
          <h3 className="label">每月月底的总额</h3>
          <LineChart
            label={`每月月底总额，${series.map((p) => `${p.month} ${p.total}`).join('，')}`}
            points={series.map((p) => ({ x: `${Number(p.month.slice(5))}月`, y: p.total, tip: p.month }))}
            yMin={yMin}
            yMax={yMax}
            yTicks={ticks}
            refs={marks.map((m) => ({ v: m, label: `${fmtWan(m)} · ${s.goals.find((g) => g.amount === m)?.name || '里程碑'}`, strong: true }))}
            fmt={(p) => <>{mLabel(p.tip ?? '')}底 <b className="serif">¥{fmtMoney(p.y ?? 0)}</b></>}
            area
          />
        </section>
      )}

      <section className="block">
        <div className="row-between">
          <h3 className="label">{mLabel(month)}花在哪</h3>
          <div className="mswitch">
            <button className="ghost-btn" aria-label="上个月" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={18} strokeWidth={1.4} /></button>
            <button className="ghost-btn" aria-label="下个月" disabled={month >= monthOf(today)} onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={18} strokeWidth={1.4} /></button>
          </div>
        </div>
        {cats.length ? (
          <>
            <p className="sv-month">一共花了 <b className="serif">¥{fmtMoney(bad.all)}</b></p>
            <HBars rows={cats.map((c) => ({ name: c.category, value: c.amount }))} fmt={(n) => fmtMoney(n)} />
            <p className="sv-mood">
              {bad.count
                ? <>心情低落、难受的时候花了 <b>¥{fmtMoney(bad.bad)}</b>，占这个月花销的 <b>{bad.share}%</b>（{bad.count} 笔）。</>
                : '这个月没有在心情差的时候花钱。'}
            </p>
          </>
        ) : <p className="soft">这个月还没有花销记录。</p>}
      </section>

      <section className="block">
        <h3 className="label">明细</h3>
        {entries.length === 0 ? <p className="soft">还没记过。存进去记正数，花掉记负数。</p> : (
          <ul className="ledger">
            {shown.map((e) => (
              <li key={e.id}>
                <span className="lg-date">{e.date.slice(5).replace('-', '.')}</span>
                <span className="lg-main">
                  <span>{e.note || e.category}</span>
                  {(e.note || e.mood) && <small>{[e.note && e.category, e.mood && `心情${MOOD_LABEL[e.mood]}`].filter(Boolean).join(' · ')}</small>}
                </span>
                <span className={`lg-amt serif ${e.amount > 0 ? 'in' : ''}`}>{e.amount > 0 ? '+' : ''}{fmtMoney(e.amount)}</span>
                <button className="ghost-btn" aria-label={`删除 ${e.date} ${e.note || e.category}`} onClick={() => remove(e)}><Trash2 size={15} strokeWidth={1.4} /></button>
              </li>
            ))}
          </ul>
        )}
        {entries.length > 12 && <button className="btn btn-quiet btn-wide" onClick={() => setShowAll(!showAll)}>{showAll ? '收起' : `看全部 ${entries.length} 笔`}</button>}
      </section>

      {undo && <UndoToast key={undo.e.id} text={`删了一笔 ${fmtMoney(undo.e.amount)}`} onUndo={restore} onClose={() => setUndo(null)} />}
      {adding && <EntrySheet today={today} onClose={() => setAdding(false)} onSave={(e) => { setSav(update, (v) => ({ ...v, entries: [...v.entries, e] })); setAdding(false) }} />}
      {setting && <GoalSheet s={s} onClose={() => setSetting(false)} onSave={(start, goals) => { setSav(update, (v) => ({ ...v, start, goals })); setSetting(false) }} />}
    </>
  )
}

function niceStep(raw: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(raw, 1)))
  for (const k of [1, 2, 2.5, 5, 10]) if (k * p >= raw) return k * p
  return 10 * p
}

const num = (v: string) => Number(v.replace(/[,，\s]/g, ''))

function EntrySheet({ today, onSave, onClose }: { today: Date; onSave: (e: SavingsEntry) => void; onClose: () => void }) {
  const [dir, setDir] = useState<'out' | 'in'>('out')
  const [amt, setAmt] = useState('')
  const [date, setDate] = useState(() => dayKey(today))
  const [cat, setCat] = useState(SPEND_CATEGORIES[0])
  const [note, setNote] = useState('')
  const [mood, setMood] = useState<MoodLevel | undefined>()
  const cats = dir === 'out' ? SPEND_CATEGORIES : INCOME_CATEGORIES
  const n = num(amt)
  const ok = Number.isFinite(n) && n > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date)
  const switchDir = (d: 'out' | 'in') => { setDir(d); setCat((d === 'out' ? SPEND_CATEGORIES : INCOME_CATEGORIES)[0]) }
  const save = () => ok && onSave({ id: newId(), date, amount: Math.round((dir === 'out' ? -n : n) * 100) / 100, note: note.trim(), category: cat, mood: dir === 'out' ? mood : undefined })

  return (
    <Sheet title="记一笔" onClose={onClose} footer={<><button className="btn" onClick={onClose}>取消</button><button className="btn btn-primary" disabled={!ok} onClick={save}>记下</button></>}>
      <div className="seg seg-wide" role="radiogroup" aria-label="存入还是花掉">
        <button role="radio" aria-checked={dir === 'out'} className={dir === 'out' ? 'on' : ''} onClick={() => switchDir('out')}>花掉</button>
        <button role="radio" aria-checked={dir === 'in'} className={dir === 'in' ? 'on' : ''} onClick={() => switchDir('in')}>存入</button>
      </div>
      <label className="f-row"><span>金额</span><input className="field amt serif" inputMode="decimal" placeholder="0" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d.,，]/g, ''))} autoFocus /></label>
      <label className="f-row"><span>日期</span><input className="field" type="date" value={date} max={dayKey(addDays(today, 0))} onChange={(e) => setDate(e.target.value)} /></label>
      <div className="f-row top">
        <span>分类</span>
        <div className="chips">{cats.map((c) => <button key={c} aria-pressed={cat === c} className={`pill ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c}</button>)}</div>
      </div>
      <label className="f-row"><span>备注</span><input className="field" maxLength={40} placeholder="买了什么 / 哪来的钱" value={note} onChange={(e) => setNote(e.target.value)} /></label>
      {dir === 'out' && (
        <div className="f-row top">
          <span>当时心情</span>
          <div className="chips">
            {MOOD_LEVELS.map((m) => <button key={m} aria-pressed={mood === m} className={`pill ${mood === m ? 'on' : ''}`} onClick={() => setMood(mood === m ? undefined : m)}>{MOOD_LABEL[m]}</button>)}
          </div>
        </div>
      )}
    </Sheet>
  )
}

function GoalSheet({ s, onSave, onClose }: { s: Savings; onSave: (start: number, goals: SavingsGoal[]) => void; onClose: () => void }) {
  const [start, setStart] = useState(String(s.start))
  const [goals, setGoals] = useState(s.goals.map((g) => ({ ...g, v: String(g.amount) })))
  const valid = Number.isFinite(num(start)) && goals.length > 0 && goals.every((g) => num(g.v) > 0)
  const save = () => valid && onSave(num(start), goals.map(({ id, name, v }) => ({ id, name: name.trim(), amount: num(v) })).sort((a, b) => a.amount - b.amount))
  return (
    <Sheet title="起始金额和目标" onClose={onClose} footer={<><button className="btn" onClick={onClose}>取消</button><button className="btn btn-primary" disabled={!valid} onClick={save}>保存</button></>}>
      <label className="f-row"><span>起始金额</span><input className="field" inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value.replace(/[^\d.,，-]/g, ''))} /></label>
      <p className="soft f-hint">开始记账时手上已经有的钱。</p>
      <h3 className="label sm">目标</h3>
      {goals.map((g, i) => (
        <div key={g.id} className="goal-row">
          <input className="field" placeholder="名字（可不写）" maxLength={12} value={g.name} onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
          <input className="field" inputMode="decimal" aria-label="目标金额" value={g.v} onChange={(e) => setGoals(goals.map((x, j) => (j === i ? { ...x, v: e.target.value.replace(/[^\d.,，]/g, '') } : x)))} />
          <button className="ghost-btn" aria-label="删掉这个目标" disabled={goals.length === 1} onClick={() => setGoals(goals.filter((_, j) => j !== i))}><Trash2 size={15} strokeWidth={1.4} /></button>
        </div>
      ))}
      <button className="btn btn-wide add" onClick={() => setGoals([...goals, { id: newId(), name: '', amount: 0, v: '' }])}><Plus size={16} strokeWidth={1.4} /> 加一个目标</button>
    </Sheet>
  )
}
