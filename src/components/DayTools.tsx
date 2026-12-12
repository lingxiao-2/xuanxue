import { useMemo, useState } from 'react'
import { accOf, adjustedStars, calibrate, topRules } from '../lib/calibrate'
import { dayFortune } from '../lib/fortune'
import { addDays, parseYmd, ymd } from '../lib/ganzhi'
import type { AppData } from '../lib/store'
import { EVENTS, pickDays } from '../lib/zeri'

/* 从「今日」挪出来的三块：前后七天、择日（放在命盘）、对答案（放在我的）。
   代码和原来一样，只是看哪一天由外面传进来；点某一天就回到「今日」看那天。 */

type Update = (fn: (d: AppData) => AppData) => void
const WEEK = '日一二三四五六'
const VERDICTS: [number, string][] = [[1, '准'], [0.5, '一半'], [0, '不准']]
export const today = () => {
  const n = new Date()
  return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12)
}

function useMeCal(data: AppData) {
  const me = data.profiles.find((p) => p.isMe) ?? data.profiles[0]
  const cal = useMemo(() => calibrate(Object.entries(data.daily.verdict).map(([k, v]) => ({ o: dayFortune(me, parseYmd(k)), v, dir: data.daily.dir[k] }))), [me, data.daily.verdict, data.daily.dir])
  return { me, cal }
}

/** 前后七天：点一下回到「今日」看那天 */
export function DaysWeekView({ data, view, setView, goDay }: { data: AppData; view: Date; setView: (d: Date) => void; goDay: (d: Date) => void }) {
  const { me, cal } = useMeCal(data)
  const week = useMemo(() => [-3, -2, -1, 0, 1, 2, 3].map((k) => { const d = addDays(view, k); return { k, d, f: dayFortune(me, d) } }).map((w) => ({ ...w, s: adjustedStars(w.f, cal) })), [me, view, cal])
  const todayKey = ymd(today())
  const isToday = ymd(view) === todayKey
  return (
    <div className="today">
      <section className="block" data-in="1">
        <h3 className="label">前后七天</h3>
        <nav className="week" aria-label="前后七天">
          {week.map(({ k, d, f: wf, s: ws }) => (
            <button key={k} className={k === 0 ? 'on' : ''} aria-current={k === 0 ? 'date' : undefined} onClick={() => goDay(d)}>
              <span className="wk">{ymd(d) === todayKey ? '今' : `${d.getMonth() + 1}/${d.getDate()}`}</span>
              <span className="wg serif">{wf.pillar.text}</span>
              <span className="dots" aria-label={`${ws}星`}>{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < ws ? 'f' : ''} />)}</span>
            </button>
          ))}
        </nav>
        <p className="soft f-hint gap-top">点哪天就回到「今日」看那天的运势。</p>
        <button className="btn btn-quiet btn-wide gap-top" disabled={isToday} onClick={() => setView(today())}>{isToday ? '正在看今天' : '回到今天'}</button>
      </section>
    </div>
  )
}

/** 择日 */
export function ZeriPanel({ data, goDay }: { data: AppData; goDay: (d: Date) => void }) {
  const { me, cal } = useMeCal(data)
  const [ev, setEv] = useState<string | null>(null)
  const zr = useMemo(() => {
    const e = EVENTS.find((x) => x.id === ev)
    return e ? { e, ...pickDays(me, today(), e, cal) } : null
  }, [ev, me, cal])
  return (
    <div className="today">
      <section className="block" data-in="1">
        <h3 className="label">择日</h3>
        <p className="soft">有件事要定日子？选一件，从今天起往后 60 天里挑。</p>
        <div className="zr-ev" role="group" aria-label="选事情">
          {EVENTS.map((e) => <button key={e.id} className={ev === e.id ? 'on' : ''} aria-pressed={ev === e.id} onClick={() => setEv(ev === e.id ? null : e.id)}>{e.name}</button>)}
        </div>
        {zr && (
          <div className="zr">
            <h4 className="sub-label">{zr.e.name}最好的日子</h4>
            {zr.best.length ? zr.best.map((p) => (
              <button key={+p.date} className="zr-day" onClick={() => goDay(p.date)}>
                <span className="zr-date serif">{p.date.getMonth() + 1}月{p.date.getDate()}日<small>周{WEEK[p.date.getDay()]} · {p.o.pillar.text}</small></span>
                <span className="zr-why">{p.good.join('；')}{p.bad.length ? <em>　小心：{p.bad.join('；')}</em> : null}</span>
              </button>
            )) : <p className="soft">这 60 天没有特别合适的，挑个平稳日就行。</p>}
            {zr.avoid.length > 0 && <>
              <h4 className="sub-label">尽量避开</h4>
              {zr.avoid.map((p) => (
                <button key={+p.date} className="zr-day is-bad" onClick={() => goDay(p.date)}>
                  <span className="zr-date serif">{p.date.getMonth() + 1}月{p.date.getDate()}日<small>周{WEEK[p.date.getDay()]} · {p.o.pillar.text}</small></span>
                  <span className="zr-why">{p.bad.join('；')}</span>
                </button>
              ))}
            </>}
            <p className="soft f-hint gap-top">怎么挑的：先看通书古法——黄历宜忌、建除（破日不用）、值神黄道黑道，由 lunar-javascript 按《协纪辨方书》算出；再看你的盘——日干喜忌、流日宫位、四化、冲不冲你日支。古法是传统规则，按盘的加减分是本 App 自己定的。</p>
          </div>
        )}
      </section>
    </div>
  )
}

/** 对答案：对的是「今日」正在看的那一天 */
export function VerdictPanel({ data, update, view }: { data: AppData; update: Update; view: Date }) {
  const { cal } = useMeCal(data)
  const key = ymd(view)
  const todayKey = ymd(today())
  const isToday = key === todayKey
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
  return (
    <div className="today">
      <section className="block" data-in="1">
        <h3 className="label">对答案</h3>
        {key > todayKey ? <p className="soft">到了这一天再来对答案。</p> : (
          <>
            <p>{isToday ? '今天' : `${view.getMonth() + 1}月${view.getDate()}日`}的运势准吗？</p>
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
    </div>
  )
}
