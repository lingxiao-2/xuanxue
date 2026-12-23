import { Children, useEffect, useRef, useState, type ReactNode, type TouchEvent } from 'react'

/** 左右滑的卡片：一张一张吸附，下面有小圆点。手势不往外传，免得今日页跟着翻天 */
export function Swiper({ children, labels }: { children: ReactNode; labels?: string[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const items = Children.toArray(children).filter(Boolean)
  const stop = (e: TouchEvent) => e.stopPropagation()
  // 轨道高度跟着当前这张卡走，短卡片下面不留一大块空白
  const [h, setH] = useState<number>()
  useEffect(() => {
    const card = ref.current?.children[i] as HTMLElement | undefined
    if (!card) return
    const ro = new ResizeObserver(() => setH(card.offsetHeight))
    ro.observe(card)
    return () => ro.disconnect()
  }, [i, items.length])
  const go = (k: number) => {
    const el = ref.current
    if (el) el.scrollTo({ left: k * el.clientWidth, behavior: 'smooth' })
  }
  return (
    <div className="sw">
      {labels && (
        <div className="sw-tabs" role="tablist">
          {labels.map((l, k) => (
            <button key={l} role="tab" aria-selected={i === k} className={i === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>
          ))}
        </div>
      )}
      <div
        className="sw-track"
        ref={ref}
        style={{ height: h }}
        onTouchStart={stop}
        onTouchEnd={stop}
        onScroll={(e) => {
          const el = e.currentTarget
          setI(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
        }}
      >
        {items.map((c, k) => (
          <div key={k} className="sw-card" aria-hidden={i !== k}>{c}</div>
        ))}
      </div>
      {items.length > 1 && (
        <div className="sw-dots" aria-hidden>
          {items.map((_, k) => <button key={k} tabIndex={-1} className={i === k ? 'on' : ''} onClick={() => go(k)} />)}
        </div>
      )}
    </div>
  )
}
