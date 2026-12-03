import { useState } from 'react'
import { candleParts, candles, DEFAULT_WEIGHTS, WEIGHT_LABEL, type Candle, type KWeights } from '../lib/kline'
import type { Profile } from '../lib/profile'
import type { AppData } from '../lib/store'

type Update = (fn: (d: AppData) => AppData) => void
const KEYS: (keyof KWeights)[] = ['bazi', 'zwds', 'vedic', 'year']
const bucket = (y: number) => Math.floor(y / 5) * 5

export function KLineView({ data, update, profile }: { data: AppData; update: Update; profile: Profile }) {
  const w = data.klineWeights
  const [now] = useState(() => new Date())
  const [otherId, setOtherId] = useState<string | null>(null)
  const [sel, setSel] = useState<number | null>(null)
  const other = data.profiles.find((p) => p.id === otherId && p.id !== profile.id)

  const a = candles(profile, w)
  const b = other ? candles(other, w) : []
  const slots = [...new Set([...a, ...b].map((c) => bucket(c.from)))].sort((x, y) => x - y)
  const byA = new Map(a.map((c) => [bucket(c.from), c]))
  const byB = new Map(b.map((c) => [bucket(c.from), c]))

  const W = 340
  const H = 210
  const L = 28
  const R = 6
  const T = 10
  const B = 22
  const slotW = (W - L - R) / slots.length
  const xs = (i: number) => L + i * slotW
  const ys = (v: number) => T + (1 - v / 100) * (H - T - B)
  const nowSlot = slots.indexOf(bucket(now.getFullYear()))
  const bodyW = Math.max(3, Math.min(14, slotW * (other ? 0.36 : 0.6)))

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    setSel(Math.max(0, Math.min(slots.length - 1, Math.floor((x - L) / slotW))))
  }

  const draw = (c: Candle | undefined, cx: number, hollow: boolean) => {
    if (!c) return null
    const up = c.close >= c.open
    const top = ys(Math.max(c.open, c.close))
    const h = Math.max(1.5, Math.abs(ys(c.open) - ys(c.close)))
    return (
      <g className={`kc ${up ? 'up' : 'down'}${hollow ? ' hollow' : ''}`}>
        <line x1={cx} x2={cx} y1={ys(c.high)} y2={ys(c.low)} />
        <rect x={cx - bodyW / 2} y={top} width={bodyW} height={h} rx={1} />
      </g>
    )
  }

  const s = sel !== null ? slots[sel] : null
  const ca = s !== null ? byA.get(s) : undefined
  const cb = s !== null ? byB.get(s) : undefined
  const by = Number(profile.birth.date.slice(0, 4))
  const setW = (k: keyof KWeights, v: number) => update((d) => ({ ...d, klineWeights: { ...d.klineWeights, [k]: v } }))
  const missing = KEYS.filter((k) => k !== 'year' && !a.some((c) => c.years.some((y) => y.parts[k])))

  return (
    <>
      <section className="block first">
        <h3 className="label">{profile.name}的人生 K 线</h3>
        {data.profiles.length > 1 && (
          <div className="filters" role="radiogroup" aria-label="叠加对照">
            <button role="radio" aria-checked={!other} className={`pill ${!other ? 'on' : ''}`} onClick={() => setOtherId(null)}>只看自己</button>
            {data.profiles.filter((p) => p.id !== profile.id).map((p) => (
              <button key={p.id} role="radio" aria-checked={other?.id === p.id} className={`pill ${other?.id === p.id ? 'on' : ''}`} onClick={() => setOtherId(p.id)}>叠加 {p.name}</button>
            ))}
          </div>
        )}
        <div className="k-legend">
          <span><i className="kl up" />涨（五年里收比开高）</span>
          <span><i className="kl down" />跌</span>
          {other && <span><i className="kl solid" />{profile.name}　<i className="kl hol" />{other.name}</span>}
        </div>
        {[profile, other].filter((p): p is Profile => !!p && p.xi.length === 0 && p.ji.length === 0).map((p) => (
          <p key={p.id} className="soft f-hint">{p.name}还没设喜用神和忌神，八字那两项都算 0，线会比较平。到「我的」里编辑档案设好再看。</p>
        ))}
        <figure className="chart kchart">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`人生K线，每5年一根，${a.map((c) => `${c.from}到${c.to}年 开${c.open} 收${c.close}`).join('；')}`}
            onPointerDown={pick} onPointerMove={(e) => (e.buttons || e.pointerType === 'mouse') && pick(e)}>
            {[25, 50, 75].map((v) => (
              <g key={v} className="ch-grid">
                <line x1={L} x2={W - R} y1={ys(v)} y2={ys(v)} strokeDasharray={v === 50 ? undefined : '2 3'} />
                <text x={L - 5} y={ys(v)} dy="0.35em" textAnchor="end">{v === 50 ? '平' : v}</text>
              </g>
            ))}
            {nowSlot >= 0 && (
              <g className="k-now">
                <rect x={xs(nowSlot)} y={T} width={slotW} height={H - T - B} />
                <text x={xs(nowSlot) + slotW / 2} y={H - B - 4} textAnchor="middle">现在</text>
              </g>
            )}
            {sel !== null && <rect className="k-sel" x={xs(sel)} y={T} width={slotW} height={H - T - B} />}
            {slots.map((sl, i) => {
              const cx = xs(i) + slotW / 2
              return (
                <g key={sl}>
                  {other ? <>{draw(byA.get(sl), cx - bodyW * 0.65, false)}{draw(byB.get(sl), cx + bodyW * 0.65, true)}</> : draw(byA.get(sl), cx, false)}
                  {sl % 10 === 0 && <text className="ch-x" x={cx} y={H - 6} textAnchor="middle">{String(sl).slice(2)}′</text>}
                </g>
              )
            })}
          </svg>
        </figure>
        <div className="k-read" aria-live="polite">
          {s === null ? <p className="soft">按一根蜡烛看那五年怎么算出来的。横轴是年份（10′ = 2010 年）。</p> : (
            <>
              <p className="k-title"><b className="serif">{s}–{s + 4}</b>{ca && <span className="soft">　{Math.max(1, s - by + 1)}–{s + 4 - by + 1} 岁</span>}</p>
              {ca ? <CandleDetail c={ca} name={other ? profile.name : undefined} /> : <p className="soft">{profile.name}这几年不在范围里。</p>}
              {other && (cb ? <CandleDetail c={cb} name={other.name} /> : <p className="soft">{other.name}这几年不在范围里。</p>)}
            </>
          )}
        </div>
      </section>

      <section className="block">
        <h3 className="label">怎么算的</h3>
        <ol className="k-algo">
          <li>每一年算一个 0–100 的运势值，50 是平。五年一根蜡烛：开 = 第一年，收 = 最后一年，高低 = 五年里最高最低。</li>
          <li><b>八字大运</b>：大运干支五行为喜 +1、为忌 −1。一步十年，前五年看天干为主（七成），后五年看地支为主。</li>
          <li><b>紫微大限</b>：大限宫干起四化，落进大限命宫三方四正时，禄 +1、权科 +0.5、忌 −1；禄忌正落大限命宫再加减 0.5。</li>
          <li><b>印占大运</b>：主限星占七成、子限星占三成。木金 +1，水月 +0.5，太阳 0，火计 −0.5，土罗 −1；落 1、4、5、7、9、10 宫再 +0.5，落 6、8、12 宫 −0.5。</li>
          <li><b>八字流年</b>：流年干支在每日评分表里的分数，让同一步大运里的年份也有起伏。</li>
          <li>按下面的比例加权平均；缺哪一项（没导入）就不算，其余按比例放大。</li>
        </ol>
        <div className="k-weights">
          {KEYS.map((k) => (
            <label key={k} className={missing.includes(k) ? 'off' : ''}>
              <span>{WEIGHT_LABEL[k]}{missing.includes(k) && <small>（没导入，不算）</small>}</span>
              <input type="range" min={0} max={100} step={5} value={w[k]} onChange={(e) => setW(k, Number(e.target.value))} aria-label={`${WEIGHT_LABEL[k]}权重`} />
              <b>{w[k]}</b>
            </label>
          ))}
        </div>
        <button className="btn btn-quiet btn-wide" onClick={() => update((d) => ({ ...d, klineWeights: { ...DEFAULT_WEIGHTS } }))}>恢复默认比例</button>
      </section>
    </>
  )
}

function CandleDetail({ c, name }: { c: Candle; name?: string }) {
  const up = c.close >= c.open
  return (
    <div className="k-det">
      <p>
        {name && <b>{name}　</b>}
        开 {c.open} · 收 {c.close} · 高 {c.high} · 低 {c.low}
        <span className={`k-tag ${up ? 'up' : 'down'}`}>{up ? '涨' : '跌'}</span>
      </p>
      <ul>
        {candleParts(c).map((p) => (
          <li key={p.key}>
            <span className="k-pn">{WEIGHT_LABEL[p.key]}</span>
            <span className="k-bar" aria-hidden><i className={p.avg >= 0 ? 'pos' : 'neg'} style={{ width: `${Math.abs(p.avg) * 50}%`, [p.avg >= 0 ? 'left' : 'right']: '50%' }} /></span>
            <span className="k-pv">{p.avg >= 0 ? '+' : '−'}{Math.abs(p.avg).toFixed(2)}</span>
            <small>{p.notes.slice(0, 2).join('；')}{p.notes.length > 2 ? '…' : ''}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
