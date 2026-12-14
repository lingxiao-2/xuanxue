import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** 页内底部弹层（不用 alert / confirm） */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      prev?.focus()
    }
  }, [onClose])
  // 放到 body 下面：纸片有阴影和微微倾斜，弹层留在纸片里会被框住
  return createPortal(
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} onClick={(e) => e.stopPropagation()}>
        <header className="sheet-head">
          <h2 className="serif">{title}</h2>
          <button className="ghost-btn" aria-label="关闭" onClick={onClose}><X size={18} strokeWidth={1.4} /></button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer && <footer className="sheet-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}

/** 二次确认 */
export function Confirm({ title, message, danger, okText = '确定', onOk, onCancel }: {
  title: string; message: ReactNode; danger?: boolean; okText?: string; onOk: () => void; onCancel: () => void
}) {
  return (
    <Sheet
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button className="btn" onClick={onCancel}>取消</button>
          <button className={danger ? 'btn btn-danger' : 'btn btn-primary'} onClick={onOk}>{okText}</button>
        </>
      }
    >
      <p className="sheet-msg">{message}</p>
    </Sheet>
  )
}
