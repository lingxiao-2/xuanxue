import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { dayStars } from '../lib/fortune'
import { fmtAt } from '../lib/history'
import { lastDays, MOOD_LABEL, MOOD_LEVELS, moodByDay, starMoodCompare } from '../lib/log'
import { STAR_LABEL } from '../lib/scoring'
import { newId, type AppData, type MoodEntry, type MoodLevel, type MoodTag } from '../lib/store'
import { LineChart } from './charts'
import { UndoToast } from './UndoToast'

type Update = (fn: (d: AppData) => AppData) => void
const TAGS: MoodTag[] = ['性格观察', '心理状态']
const moodWord = (v: number) => MOOD_LABEL[Math.round(v) as MoodLevel]

export function MoodView({ data, update }: { data: AppData; update: Update }) {
  const me = data.profiles.find((p) => p.isMe) ?? data.profiles[0]
  const [today] = useState(() => new Date())
  const [level, setLevel] = useState<MoodLevel | null>(null)
  const [text, setText] = useState('')
  const [tags, setTags] = useState<MoodTag[]>([])
  const [span, setSpan] = useState<14 | 30>(14)
  const [fLevel, setFLevel] = useState<MoodLevel | null>(null)
  const [fTag, setFTag] = useState<MoodTag | null>(null)
  const [undo, setUndo] = useState<MoodEntry | null>(null)

  const save = () => {
    if (!level) return
    update((d) => ({ ...d, moods: [{ id: newId(), at: new Date().toISOString(), level, text: text.trim(), tags }, ...d.moods] }))
    setLevel(null)
    setText('')
    setTags([])
  }
  const remove = (m: MoodEntry) => {
    update((d) => ({ ...d, moods: d.moods.filter((x) => x.id !== m.id) }))
    setUndo(m)
  }

  const days = lastDays(today, span)
  const byDay = moodByDay(data.moods, days)
  const rows = byDay.map((r, i) => ({ ...r, date: days[i], stars: dayStars(me, days[i]) }))
  const cmp = starMoodCompare(rows)
  const recorded = rows.filter((r) => r.avg !== null).reverse()
  const list = data.moods.filter((m) => (!fLevel || m.level === fLevel) && (!fTag || m.tags.includes(fTag)))

  return (
    <>
      <section className="block first">
        <h3 className="label">现在心情怎么样</h3>
        <div className="mood-pick" role="radiogroup" aria-label="心情">
          {MOOD_LEVELS.map((m) => (
            <button key={m} role="radio" aria-checked={level === m} className={`mood-b m${m}${level === m ? ' on' : ''}`} onClick={() => setLevel(m)}>
              <i aria-hidden />{MOOD_LABEL[m]}
            </button>
          ))}
        </div>
        <textarea className="field area" rows={3} maxLength={500} placeholder="想写几句就写几句（可不写）" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="chips pills">
          {TAGS.map((t) => <button key={t} aria-pressed={tags.includes(t)} className={`pill ${tags.includes(t) ? 'on' : ''}`} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</button>)}
        </div>
        <button className="btn btn-primary btn-wide" disabled={!level} onClick={save}>记下</button>
        <p className="soft f-hint gap-top">一天可以记好几次。标上「性格观察」「心理状态」的，以后可以单独翻出来看。</p>
      </section>

      <section className="block">
        <div className="row-between">
          <h3 className="label">心情曲线</h3>
          <div className="seg" role="radiogroup" aria-label="看多少天">
            {([14, 30] as const).map((n) => <button key={n} role="radio" aria-checked={span === n} className={span === n ? 'on' : ''} onClick={() => setSpan(n)}>{n} 天</button>)}
          </div>
        </div>
        {recorded.length ? (
          <LineChart
            label={`最近 ${span} 天每天的平均心情`}
            points={rows.map((r) => ({ x: `${r.date.getMonth() + 1}.${r.date.getDate()}`, y: r.avg, tip: r.key }))}
            yMin={1}
            yMax={5}
            yTicks={MOOD_LEVELS.map((v) => ({ v, label: MOOD_LABEL[v] }))}
            fmt={(p) => {
              const r = rows.find((x) => x.key === p.tip)
              return <>{p.x} · 心情{p.y === null ? '没记' : <b>{moodWord(p.y)}</b>}{r && <> · 运势{STAR_LABEL[r.stars]}（{r.stars} 星）</>}</>
            }}
          />
        ) : <p className="soft">这段时间还没记心情。</p>}
      </section>

      <section className="block">
        <h3 className="label">运势和心情对照</h3>
        {cmp.hiN && cmp.loN ? (
          <p className="cmp">
            运势四五星的 {cmp.hiN} 天，平均心情 <b>{moodWord(cmp.hi!)}</b>（{cmp.hi}）；
            一二星的 {cmp.loN} 天，平均心情 <b>{moodWord(cmp.lo!)}</b>（{cmp.lo}）。
            {cmp.hi! - cmp.lo! >= 0.8 ? '星级高的日子心情明显更好，运势对你挺准。' : cmp.hi! - cmp.lo! >= 0.3 ? '有点对得上，再多记一阵看看。' : '目前看星级和心情关系不大。'}
          </p>
        ) : <p className="soft">高星和低星的日子都记过心情以后，这里会算出对不对得上。</p>}
        {recorded.length > 0 && (
          <ul className="sm-rows">
            {recorded.slice(0, 10).map((r) => (
              <li key={r.key}>
                <span className="sm-d">{r.date.getMonth() + 1}.{r.date.getDate()}</span>
                <span className="sm-s"><span className="dots" aria-hidden>{Array.from({ length: 5 }, (_, i) => <i key={i} className={i < r.stars ? 'f' : ''} />)}</span>{STAR_LABEL[r.stars]}</span>
                <span className="sm-m">{moodWord(r.avg!)}{r.count > 1 && <small> · {r.count} 次</small>}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="block">
        <h3 className="label">心情记录</h3>
        <div className="filters" role="group" aria-label="筛选">
          <button aria-pressed={!fLevel && !fTag} className={`pill ${!fLevel && !fTag ? 'on' : ''}`} onClick={() => { setFLevel(null); setFTag(null) }}>全部</button>
          {MOOD_LEVELS.map((m) => <button key={m} aria-pressed={fLevel === m} className={`pill ${fLevel === m ? 'on' : ''}`} onClick={() => setFLevel(fLevel === m ? null : m)}>{MOOD_LABEL[m]}</button>)}
          {TAGS.map((t) => <button key={t} aria-pressed={fTag === t} className={`pill ${fTag === t ? 'on' : ''}`} onClick={() => setFTag(fTag === t ? null : t)}>{t}</button>)}
        </div>
        {list.length ? (
          <ul className="moods">
            {list.slice(0, 60).map((m) => (
              <li key={m.id}>
                <div className="md-head">
                  <span className={`md-lv m${m.level}`}><i aria-hidden />{MOOD_LABEL[m.level]}</span>
                  <span className="md-at">{fmtAt(m.at)} · 运势{dayStars(me, new Date(m.at))}星</span>
                  <button className="ghost-btn" aria-label="删除这条" onClick={() => remove(m)}><Trash2 size={15} strokeWidth={1.4} /></button>
                </div>
                {m.text && <p className="md-text">{m.text}</p>}
                {m.tags.length > 0 && <p className="md-tags">{m.tags.map((t) => <span key={t}>{t}</span>)}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="soft">{data.moods.length ? '没有符合筛选的记录。' : '还没记过。'}</p>}
      </section>
      {undo && <UndoToast key={undo.id} text="删了一条心情" onUndo={() => { update((d) => ({ ...d, moods: [undo, ...d.moods].sort((a, b) => b.at.localeCompare(a.at)) })); setUndo(null) }} onClose={() => setUndo(null)} />}
    </>
  )
}
