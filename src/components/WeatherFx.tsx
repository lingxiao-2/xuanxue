import { useEffect, useRef } from 'react'
import type { WxKind } from '../lib/weather'

/** 画上跟着此刻天气落墨雨、飘雪、透金光、起薄雾，夜里换月色 */
export function WeatherFx({ kind }: { kind: WxKind }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const cv = ref.current
    const ctx = cv?.getContext('2d')
    if (!cv || !ctx) return
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let W = 0, H = 0
    const size = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0) }
    size()
    const rnd = (a: number, b: number) => a + Math.random() * (b - a)
    const n = { rain: 70, storm: 110, snow: 55, sun: 22, moon: 40, cloud: 4, fog: 5 }[kind]
    const ps = Array.from({ length: n }, () => ({ x: rnd(0, 1), y: rnd(0, 1), s: rnd(0.4, 1), p: rnd(0, Math.PI * 2) }))
    let t0 = performance.now(), raf = 0
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - t0) / 1000); t0 = now
      ctx.clearRect(0, 0, W, H)
      if (kind === 'rain' || kind === 'storm') {
        ctx.strokeStyle = 'rgba(31,47,77,.55)'; ctx.lineCap = 'round'
        for (const q of ps) {
          q.y += dt * (0.9 + q.s * 0.8); q.x -= dt * 0.12
          if (q.y > 1.05) { q.y = -0.05; q.x = rnd(0, 1.15) }
          ctx.lineWidth = 0.8 + q.s * 0.8
          ctx.beginPath(); ctx.moveTo(q.x * W, q.y * H); ctx.lineTo(q.x * W + 4 * q.s, q.y * H - 20 * q.s); ctx.stroke()
        }
      } else if (kind === 'snow') {
        for (const q of ps) {
          q.y += dt * 0.06 * (0.5 + q.s); q.p += dt; q.x += Math.sin(q.p) * dt * 0.02
          if (q.y > 1.03) { q.y = -0.03; q.x = rnd(0, 1) }
          const r = 1.2 + q.s * 2.4
          ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.shadowColor = 'rgba(31,47,77,.35)'; ctx.shadowBlur = 3
          ctx.beginPath(); ctx.arc(q.x * W, q.y * H, r, 0, Math.PI * 2); ctx.fill()
        }
        ctx.shadowBlur = 0
      } else if (kind === 'sun') {
        const k = 0.5 + 0.5 * Math.sin(now / 2400)
        const g = ctx.createRadialGradient(W * 0.72, H * 0.18, 0, W * 0.72, H * 0.18, W * 0.75)
        g.addColorStop(0, `rgba(242,190,69,${0.22 + k * 0.1})`); g.addColorStop(1, 'rgba(242,190,69,0)')
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
        for (const q of ps) {
          q.y -= dt * 0.015 * q.s; q.p += dt * 0.8
          if (q.y < -0.02) { q.y = 1.02; q.x = rnd(0, 1) }
          ctx.fillStyle = `rgba(216,178,90,${0.35 + 0.35 * Math.sin(q.p)})`
          ctx.beginPath(); ctx.arc(q.x * W + Math.sin(q.p) * 6, q.y * H, 1 + q.s * 1.6, 0, Math.PI * 2); ctx.fill()
        }
      } else if (kind === 'moon') {
        ctx.fillStyle = 'rgba(20,30,58,.4)'; ctx.fillRect(0, 0, W, H)
        const mx = W * 0.76, my = H * 0.2, mr = W * 0.07
        const g = ctx.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 4)
        g.addColorStop(0, 'rgba(255,241,193,.4)'); g.addColorStop(1, 'rgba(255,241,193,0)')
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = '#fff6da'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill()
        for (const q of ps) {
          q.p += dt * (0.6 + q.s)
          ctx.fillStyle = `rgba(255,246,218,${0.25 + 0.6 * Math.abs(Math.sin(q.p))})`
          ctx.fillRect(q.x * W, q.y * H * 0.6, 1.3, 1.3)
        }
      } else {
        for (const q of ps) {
          q.x += dt * 0.012 * (0.5 + q.s); if (q.x > 1.4) q.x = -0.4
          const cx = q.x * W, cy = (kind === 'fog' ? 0.35 + q.y * 0.6 : 0.15 + q.y * 0.5) * H, r = W * (0.3 + q.s * 0.25)
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
          g.addColorStop(0, `rgba(250,248,244,${kind === 'fog' ? 0.7 : 0.55})`); g.addColorStop(1, 'rgba(250,248,244,0)')
          ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2)
        }
      }
      if (!still && !document.hidden) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    const vis = () => { if (!document.hidden && !still) { t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) } }
    document.addEventListener('visibilitychange', vis)
    window.addEventListener('resize', size)
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); window.removeEventListener('resize', size) }
  }, [kind])
  return <canvas ref={ref} className="wx-fx" aria-hidden />
}
