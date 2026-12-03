import { useEffect, useRef } from 'react'

/** 删除后底部出现「撤销」，8 秒后自己消失（换一条删除会重新计时：外面用 key 区分） */
export function UndoToast({ text, onUndo, onClose }: { text: string; onUndo: () => void; onClose: () => void }) {
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })
  useEffect(() => {
    const t = setTimeout(() => close.current(), 8000)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="toast" role="status">
      <span>{text}</span>
      <button onClick={onUndo}>撤销</button>
    </div>
  )
}
