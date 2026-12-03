import { Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Hexagram as Hex } from '../lib/meihua'
import { accuracy, fmtAt } from '../lib/history'
import type { Verdict } from '../lib/store'

/** 六爻图：从上往下画，阳爻一整条、阴爻两段；动爻标红 */
export function Hexagram({ hex, moving, size = 'md' }: { hex: Hex; moving?: number; size?: 'sm' | 'md' }) {
  return (
    <div className={`hex hex-${size}`} role="img" aria-label={hex.name}>
      {[5, 4, 3, 2, 1, 0].map((i) => (
        <span key={i} className={`${hex.lines[i] ? 'yang' : 'yin'}${moving === i + 1 ? ' mv' : ''}`}>
          <i /><i />
        </span>
      ))}
    </div>
  )
}

/** 准 / 不准 */
export function VerdictButtons({ value, onChange }: { value: Verdict; onChange: (v: Verdict) => void }) {
  return (
    <span className="vd-btns" role="group" aria-label="应验了吗">
      <button aria-pressed={value === true} className={value === true ? 'on' : ''} onClick={() => onChange(value === true ? null : true)}>准</button>
      <button aria-pressed={value === false} className={value === false ? 'on off' : ''} onClick={() => onChange(value === false ? null : false)}>不准</button>
    </span>
  )
}

export function HistoryList<T extends { id: string; at: string; question: string; accurate: Verdict }>({ items, render, onVerdict, onOpen, onRemove }: {
  items: T[]
  render: (r: T) => ReactNode
  onVerdict: (id: string, v: Verdict) => void
  onOpen?: (r: T) => void
  onRemove: (id: string) => void
}) {
  const acc = accuracy(items)
  if (!items.length) return <p className="soft">还没有记录。每次起卦都会自动存下来（最多 50 条），过后可以回来标准不准。</p>
  return (
    <>
      <p className="acc">
        {acc.rate === null ? '还没标过准不准' : <>标了 {acc.marked} 次，准 {acc.hit} 次，<b className="serif">{acc.rate}%</b></>}
        <span className="soft"> · 共 {items.length} 条</span>
      </p>
      <ul className="hist">
        {items.map((r) => (
          <li key={r.id}>
            <button className="hist-main" onClick={() => onOpen?.(r)} disabled={!onOpen}>
              <span className="hist-date">{fmtAt(r.at)}</span>
              <span className="hist-q">{r.question || '（没写问题）'}</span>
              <span className="hist-r">{render(r)}</span>
            </button>
            <div className="hist-act">
              <VerdictButtons value={r.accurate} onChange={(v) => onVerdict(r.id, v)} />
              <button className="ghost-btn" aria-label="删除这条" onClick={() => onRemove(r.id)}><Trash2 size={15} strokeWidth={1.4} /></button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

