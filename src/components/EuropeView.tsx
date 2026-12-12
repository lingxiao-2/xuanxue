import { useState } from 'react'
import { daysSince, fmtMoney, fmtWan, fromKey } from '../lib/log'
import type { AppData, Europe } from '../lib/store'

type Update = (fn: (d: AppData) => AppData) => void
const num = (v: string) => Number(v.replace(/[,，\s]/g, ''))

/** 去欧洲：雅思备考天数 + 去欧洲的钱攒到哪了（攒了多少、目标都自己填） */
export function EuropeView({ data, update }: { data: AppData; update: Update }) {
  const e = data.europe
  const setE = (fn: (x: Europe) => Europe) => update((d) => ({ ...d, europe: fn(d.europe) }))
  const [today] = useState(() => new Date())
  // 正在输入时用草稿，离开输入框再按存下的数显示
  const [savedDraft, setSavedDraft] = useState<string | null>(null)
  const [goalDraft, setGoalDraft] = useState<string | null>(null)

  const n = e.ieltsStart ? daysSince(e.ieltsStart, today) : 0
  const start = e.ieltsStart ? fromKey(e.ieltsStart) : null
  const saved = e.saved
  const pct = saved === null ? 0 : Math.max(0, Math.min(100, (saved / e.goal) * 100))

  const onSaved = (v: string) => {
    const t = v.replace(/[^\d.,，]/g, '')
    setSavedDraft(t)
    if (!t.trim()) setE((x) => ({ ...x, saved: null }))
    else if (Number.isFinite(num(t))) setE((x) => ({ ...x, saved: num(t) }))
  }
  const onGoal = (v: string) => {
    const t = v.replace(/[^\d.,，]/g, '')
    setGoalDraft(t)
    if (Number.isFinite(num(t)) && num(t) > 0) setE((x) => ({ ...x, goal: num(t) }))
  }

  return (
    <>
      <section className="block first">
        <h3 className="label">雅思备考</h3>
        <p className="ck-streak serif">{Math.max(0, n)}<small>天</small></p>
        <p className="soft">
          {!start ? '填上开始备考的日子，天数会每天自己往上加。'
            : n >= 1 ? `从 ${start.getMonth() + 1} 月 ${start.getDate()} 日开始，今天是第 ${n} 天。`
              : `离开始备考还有 ${1 - n} 天。`}
        </p>
        <label className="f-row" style={{ marginTop: 16 }}><span>开始备考</span><input className="field" type="date" value={e.ieltsStart} onChange={(ev) => setE((x) => ({ ...x, ieltsStart: ev.target.value }))} /></label>
      </section>

      <section className="block">
        <h3 className="label">去欧洲的钱</h3>
        <p className="sv-total serif"><small>¥</small>{saved === null ? '—' : fmtMoney(saved)}</p>
        <p className="sv-gap">
          {saved === null ? '在下面填上已经攒了多少。'
            : saved >= e.goal ? <>已经攒够「{fmtWan(e.goal)}」了</>
              : <>离 {fmtWan(e.goal)} 还差 <b>{fmtMoney(e.goal - saved)}</b>，攒到了 <b>{pct < 1 && pct > 0 ? '不到 1' : Math.floor(pct)}%</b></>}
        </p>
        <div className="sv-bar" role="progressbar" aria-valuemin={0} aria-valuemax={e.goal} aria-valuenow={saved ?? 0} aria-label="去欧洲的钱攒到哪了">
          <i style={{ width: `${pct}%` }} />
          <span className={saved !== null && saved >= e.goal ? 'reached' : ''} style={{ left: '100%' }}><em>{fmtWan(e.goal)}</em></span>
        </div>
        <label className="f-row"><span>已经攒了</span><input className="field" inputMode="decimal" placeholder="0" value={savedDraft ?? (saved === null ? '' : String(saved))} onChange={(ev) => onSaved(ev.target.value)} onBlur={() => setSavedDraft(null)} /></label>
        <label className="f-row"><span>目标</span><input className="field" inputMode="decimal" value={goalDraft ?? String(e.goal)} onChange={(ev) => onGoal(ev.target.value)} onBlur={() => setGoalDraft(null)} /></label>
        <p className="soft f-hint">目标先按两年读书大约 17 万到 22 万填了 20 万，可以改。</p>
      </section>
    </>
  )
}
