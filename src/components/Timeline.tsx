import { useEffect, useRef } from 'react'
import { segAt, type TLRow } from '../lib/timeline'

const PX = 9 // 每年宽度

export function Timeline({ rows, from, to, now }: { rows: TLRow[]; from: number; to: number; now: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const x = (y: number) => (y - from) * PX
  const width = x(to)
  useEffect(() => {
    const el = ref.current
    if (el) el.scrollLeft = Math.max(0, (now - from) * PX - el.clientWidth * 0.35)
  }, [from, now])
  const decades: number[] = []
  for (let y = Math.ceil(from / 10) * 10; y <= to; y += 10) decades.push(y)

  return (
    <>
      <div className="tl-now-list">
        {rows.map((r) => {
          const s = segAt(r, now)
          return (
            <div key={r.key}>
              <span>{r.label}</span>
              <b className="serif">{s ? s.text : '—'}</b>
            </div>
          )
        })}
      </div>
      <div className="tl" ref={ref}>
        <div className="tl-inner" style={{ width }}>
          <div className="tl-axis">
            {decades.map((y) => <span key={y} style={{ left: x(y) }}>{y}</span>)}
          </div>
          {rows.map((r) => (
            <div key={r.key} className="tl-row" aria-label={r.label}>
              {r.segs.map((s, i) => {
                const left = x(Math.max(s.from, from))
                const w = x(Math.min(s.to, to)) - left
                if (w <= 0) return null
                const cur = now >= s.from && now < s.to
                return (
                  <div key={i} className={cur ? 'tl-seg on' : 'tl-seg'} style={{ left, width: w }} title={`${r.label} ${s.text}`}>
                    {w > 22 && <span className="serif">{s.text}</span>}
                  </div>
                )
              })}
            </div>
          ))}
          <div className="tl-now" style={{ left: x(now) }}><span>现在</span></div>
        </div>
      </div>
    </>
  )
}
