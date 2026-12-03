import { useId, useState, type ReactNode } from 'react'

/**
 * 折线图：单条线，墨色 2px；参考线是发丝虚线带文字；手指按住或移动会出现竖线和读数。
 * 空值（没记的日子）断开不连。
 */
export function LineChart({ points, yMin, yMax, yTicks, refs = [], fmt, height = 168, label, area }: {
  points: { x: string; y: number | null; tip?: string }[]
  yMin: number
  yMax: number
  yTicks: { v: number; label: string }[]
  refs?: { v: number; label: string; strong?: boolean }[]
  fmt: (p: { x: string; y: number | null; tip?: string }) => ReactNode
  height?: number
  label: string
  area?: boolean
}) {
  const [sel, setSel] = useState<number | null>(null)
  const gid = useId()
  const W = 340
  const L = 40
  const R = 10
  const T = 12
  const B = 22
  const n = points.length
  const xs = (i: number) => (n <= 1 ? L + (W - L - R) / 2 : L + (i * (W - L - R)) / (n - 1))
  const ys = (v: number) => T + (1 - (v - yMin) / (yMax - yMin || 1)) * (height - T - B)

  const segs: string[] = []
  let cur = ''
  points.forEach((p, i) => {
    if (p.y === null) { if (cur) segs.push(cur); cur = ''; return }
    cur += `${cur ? 'L' : 'M'}${xs(i).toFixed(1)},${ys(p.y).toFixed(1)}`
  })
  if (cur) segs.push(cur)
  const solo = points.map((p, i) => ({ p, i })).filter(({ p, i }) => p.y !== null && points[i - 1]?.y == null && points[i + 1]?.y == null)

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W
    const i = Math.round(((x - L) / (W - L - R)) * (n - 1))
    setSel(Math.max(0, Math.min(n - 1, i)))
  }
  const every = Math.max(1, Math.ceil(n / 6))
  const s = sel !== null ? points[sel] : null

  return (
    <figure className="chart">
      <p className="chart-read" aria-live="polite">{s ? fmt(s) : <span className="soft">手指按在图上看每个点</span>}</p>
      <svg
        viewBox={`0 0 ${W} ${height}`}
        role="img"
        aria-label={label}
        onPointerDown={pick}
        onPointerMove={(e) => (e.buttons || e.pointerType === 'mouse') && pick(e)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && setSel(null)}
      >
        {yTicks.map((t) => (
          <g key={t.v} className="ch-grid">
            <line x1={L} x2={W - R} y1={ys(t.v)} y2={ys(t.v)} />
            <text x={L - 6} y={ys(t.v)} dy="0.35em" textAnchor="end">{t.label}</text>
          </g>
        ))}
        {refs.filter((r) => r.v >= yMin && r.v <= yMax).map((r) => (
          <g key={r.v} className={`ch-ref${r.strong ? ' strong' : ''}`}>
            <line x1={L} x2={W - R} y1={ys(r.v)} y2={ys(r.v)} />
            <text x={L + 4} y={ys(r.v) - 4}>{r.label}</text>
          </g>
        ))}
        {area && segs.length === 1 && points[0].y !== null && points[n - 1].y !== null && (
          <>
            <defs>
              <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity=".10" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`${segs[0]}L${xs(n - 1)},${height - B}L${xs(0)},${height - B}Z`} fill={`url(#${gid})`} stroke="none" />
          </>
        )}
        {segs.map((d) => <path key={d} className="ch-line" d={d} />)}
        {solo.map(({ p, i }) => <circle key={i} className="ch-dot" cx={xs(i)} cy={ys(p.y as number)} r={3} />)}
        {points.map((p, i) => (i % every === 0 || i === n - 1) && (n - 1 - i >= every / 2 || i === n - 1) ? (
          <text key={i} className="ch-x" x={xs(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{p.x}</text>
        ) : null)}
        {sel !== null && (
          <g className="ch-cross">
            <line x1={xs(sel)} x2={xs(sel)} y1={T} y2={height - B} />
            {s?.y != null && <circle cx={xs(sel)} cy={ys(s.y)} r={4.5} />}
          </g>
        )}
      </svg>
    </figure>
  )
}

/** 横条：分类花销这类「谁多谁少」。数值写在条后面，颜色只用墨色。 */
export function HBars({ rows, fmt }: { rows: { name: string; value: number }[]; fmt: (n: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1)
  return (
    <ul className="hbars">
      {rows.map((r) => (
        <li key={r.name}>
          <span className="hb-name">{r.name}</span>
          <span className="hb-track"><i style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} /></span>
          <span className="hb-v">{fmt(r.value)}</span>
        </li>
      ))}
    </ul>
  )
}
