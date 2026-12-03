/** 倾斜的朱砂圆印：内圈 1–5 颗星 + 一句评语 */
export function Seal({ stars, label }: { stars: number; label: string }) {
  const pts = (n: number) => {
    // 星星排成一条微弧
    const r = 44
    return Array.from({ length: n }, (_, i) => {
      const a = ((i - (n - 1) / 2) * 15 * Math.PI) / 180
      return { x: 60 + r * Math.sin(a), y: 92 - r * Math.cos(a) }
    })
  }
  return (
    <div className="seal" role="img" aria-label={`${stars} 星，${label}`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <filter id="seal-rough">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="2.4" />
          </filter>
        </defs>
        <g filter="url(#seal-rough)">
          <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" strokeWidth="4.5" />
          <circle cx="60" cy="60" r="48" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </g>
        <g>
          {pts(stars).map((p, i) => (
            <path key={i} d={star(p.x, p.y, 6.4)} fill="currentColor" />
          ))}
          <text x="60" y="84" textAnchor="middle" className="seal-text">{label}</text>
        </g>
      </svg>
    </div>
  )
}

function star(cx: number, cy: number, r: number) {
  const p: string[] = []
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r
    const a = (Math.PI / 5) * i - Math.PI / 2
    p.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`)
  }
  return `M${p.join('L')}Z`
}
