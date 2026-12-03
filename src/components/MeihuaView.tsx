import { useState } from 'react'
import { BRANCHES, hourToBranch } from '../lib/ganzhi'
import { castByNumbers, castByTime, monthBranchOf, TRIGRAMS, type MeihuaResult, type Posture } from '../lib/meihua'
import type { AppData, MeihuaRecord } from '../lib/store'
import { newId, pushRecord } from '../lib/store'
import { Hexagram, HistoryList } from './divine-bits'

const pad = (n: number) => String(n).padStart(2, '0')
const localInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`

function compute(input: MeihuaRecord['input']): MeihuaResult {
  return input.kind === 'time'
    ? castByTime(new Date(input.at), input.posture)
    : castByNumbers(input.a, input.b, { hourBranch: input.hourBranch, monthBranch: input.monthBranch, posture: input.posture })
}

export function MeihuaView({ data, update }: { data: AppData; update: (fn: (d: AppData) => AppData) => void }) {
  const [mode, setMode] = useState<'time' | 'number'>('time')
  const [when, setWhen] = useState(() => localInput(new Date()))
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [withHour, setWithHour] = useState(false)
  const [question, setQuestion] = useState('')
  const [posture, setPosture] = useState<Posture | undefined>()
  const [cur, setCur] = useState<{ rec: MeihuaRecord; res: MeihuaResult } | null>(null)

  const na = Number(a)
  const nb = Number(b)
  const okNum = Number.isInteger(na) && Number.isInteger(nb) && na > 0 && nb > 0
  const okTime = !Number.isNaN(new Date(when).getTime())

  const cast = () => {
    const now = new Date()
    const input: MeihuaRecord['input'] = mode === 'time'
      ? { kind: 'time', at: new Date(when).toISOString(), posture }
      : { kind: 'number', a: na, b: nb, hourBranch: withHour ? hourToBranch(now.getHours()) : undefined, monthBranch: monthBranchOf(now), posture }
    const res = compute(input)
    const rec: MeihuaRecord = { id: newId(), at: now.toISOString(), question: question.trim(), input, ben: res.ben.name, bian: res.bian.name, verdict: res.verdict, accurate: null }
    update((d) => ({ ...d, meihua: pushRecord(d.meihua, rec) }))
    setCur({ rec, res })
  }

  const r = cur?.res
  return (
    <>
      <section className="block first">
        <h3 className="label">梅花易数</h3>
        <input className="field" placeholder="要问的事（可不写）" maxLength={60} value={question} onChange={(e) => setQuestion(e.target.value)} />
        <div className="seg seg-wide" role="radiogroup" aria-label="起卦方式">
          <button role="radio" aria-checked={mode === 'time'} className={mode === 'time' ? 'on' : ''} onClick={() => setMode('time')}>时间起卦</button>
          <button role="radio" aria-checked={mode === 'number'} className={mode === 'number' ? 'on' : ''} onClick={() => setMode('number')}>报数起卦</button>
        </div>
        {mode === 'time' ? (
          <div className="f-row">
            <span>起卦时间</span>
            <div className="row-gap">
              <input className="field" type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
              <button className="link" onClick={() => setWhen(localInput(new Date()))}>现在</button>
            </div>
          </div>
        ) : (
          <>
            <div className="f-2">
              <label className="f-row"><span>第一个数（上卦）</span><input className="field" inputMode="numeric" value={a} placeholder="随口报一个" onChange={(e) => setA(e.target.value.replace(/\D/g, ''))} /></label>
              <label className="f-row"><span>第二个数（下卦）</span><input className="field" inputMode="numeric" value={b} placeholder="再报一个" onChange={(e) => setB(e.target.value.replace(/\D/g, ''))} /></label>
            </div>
            <label className="check">
              <input type="checkbox" checked={withHour} onChange={(e) => setWithHour(e.target.checked)} />
              <span>动爻加上现在的时辰数<small>报数属先天卦，一般不加；只有按后天端法时才勾</small></span>
            </label>
          </>
        )}
        <div className="f-row">
          <span>起卦时</span>
          <div className="seg" role="radiogroup" aria-label="起卦时的状态">
            {(['行', '立', '坐', '卧'] as const).map((x) => (
              <button key={x} role="radio" aria-checked={posture === x} className={posture === x ? 'on' : ''} onClick={() => setPosture(posture === x ? undefined : x)}>{x}</button>
            ))}
          </div>
        </div>
        <p className="soft f-hint">可不选。走着起卦应期按卦数减半，坐着、躺着按倍数，站着按本数。</p>
        <button className="btn btn-primary btn-wide" disabled={mode === 'time' ? !okTime : !okNum} onClick={cast}>起卦</button>
      </section>

      {r && cur && (
        <section className="block mh" key={cur.rec.id}>
          {cur.rec.question && <p className="tq serif">「{cur.rec.question}」</p>}
          <p className="soft mh-src">
            {r.method === 'time' ? `年 ${r.numbers[0]} + 月 ${r.numbers[1]} + 日 ${r.numbers[2]}，时 ${r.numbers[3]}` : `报数 ${r.numbers.slice(0, 2).join('、')}${r.numbers[2] ? `，加时辰 ${r.numbers[2]}` : ''}`}
            ，{r.moving} 爻动
          </p>
          <div className="mh-main">
            <figure>
              <Hexagram hex={r.ben} moving={r.moving} />
              <figcaption><b className="serif">{r.ben.name}</b><span>本卦 · 现在</span></figcaption>
            </figure>
            <span className="mh-arrow" aria-hidden>→</span>
            <figure>
              <Hexagram hex={r.bian} />
              <figcaption><b className="serif">{r.bian.name}</b><span>变卦 · 结果</span></figcaption>
            </figure>
          </div>
          <div className="mh-side">
            {([['互卦 · 过程', r.hu], ['错卦 · 反面', r.cuo], ['综卦 · 换位看', r.zong]] as const).map(([t, h]) => (
              <figure key={t}>
                <Hexagram hex={h} size="sm" />
                <figcaption><b className="serif">{h.name}</b><span>{t}</span></figcaption>
              </figure>
            ))}
          </div>

          <div className="ty">
            <div>
              <span>体 · 自己</span>
              <b className="serif">{TRIGRAMS[r.ti].name}{TRIGRAMS[r.ti].element}</b>
            </div>
            <div>
              <span>用 · 事情</span>
              <b className="serif">{TRIGRAMS[r.yong].name}{TRIGRAMS[r.yong].element}</b>
            </div>
            <div className={`ty-v v-${r.verdict}`}>
              <span>{r.relation}</span>
              <b className="serif">{r.verdict}</b>
            </div>
          </div>
          <dl className="kvs">
            {r.monthBranch !== undefined && <><dt>月令</dt><dd>{BRANCHES[r.monthBranch]}月，体卦{TRIGRAMS[r.ti].element}{r.tiWang}</dd></>}
            <dt>快慢</dt><dd>{r.relation}，应期{r.yingqi.speed}</dd>
            <dt>时间窗口</dt><dd>{r.yingqi.window}<small>（卦数 {r.ben.upper + 1}+{r.ben.lower + 1}{cur.rec.input.posture ? `，${cur.rec.input.posture}着起卦折算为 ${r.yingqi.n}` : ''}）</small></dd>
            <dt>应在</dt><dd>{r.yingqi.key.map((k) => <span key={k.element} className="yq-k">逢{k.branches.split('').join('、')}日或月<small>（{k.why}）</small></span>)}</dd>
            <dt>本卦</dt><dd>{r.ben.text}</dd>
            <dt>互卦</dt><dd>{r.hu.text}</dd>
            <dt>变卦</dt><dd>{r.bian.text}</dd>
          </dl>
          <p className="rd-sum">{r.summary}</p>
        </section>
      )}

      <section className="block">
        <h3 className="label">梅花记录</h3>
        <HistoryList
          items={data.meihua}
          onOpen={(rec) => { setCur({ rec, res: compute(rec.input) }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
          render={(x) => `${x.ben} → ${x.bian} · ${x.verdict}`}
          onVerdict={(id, v) => update((d) => ({ ...d, meihua: d.meihua.map((x) => (x.id === id ? { ...x, accurate: v } : x)) }))}
          onRemove={(id) => update((d) => ({ ...d, meihua: d.meihua.filter((x) => x.id !== id) }))}
        />
      </section>
    </>
  )
}
