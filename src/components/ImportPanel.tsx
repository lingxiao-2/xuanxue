import { Check, FileUp, TriangleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import { importText, KIND_LABEL, type ExportKind, type ImportResult } from '../lib/parsers'

const KINDS: ExportKind[] = ['bazi', 'zwds', 'western', 'vedic', 'zhengyu']
const BIG = 20000
const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} KB`

/** 上传 .txt 或粘贴文本 → 自动识别 → 显示每种盘读到了什么、哪段出了问题 */
export function ImportPanel({ onApply, fillDefault }: { onApply: (r: ImportResult, fillBirth: boolean) => void; fillDefault: boolean }) {
  // 输入框里只放手打/小段文字；大文件和大段粘贴直接解析，不塞进输入框（几百 KB 会卡）
  const [text, setText] = useState('')
  const [loaded, setLoaded] = useState('')
  const [result, setResult] = useState<ImportResult | null>(null)
  const [fill, setFill] = useState(fillDefault)
  const fileRef = useRef<HTMLInputElement>(null)

  const parse = (t: string) => setResult(t.trim() ? importText(t) : null)

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const parts = await Promise.all([...files].map((f) => f.text()))
    setText('')
    setLoaded([...files].map((f) => `${f.name}（${kb(f.size)}）`).join('、'))
    parse(parts.join('\n\n'))
  }

  const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const t = e.clipboardData.getData('text')
    if (t.length < BIG) return
    e.preventDefault()
    setText('')
    setLoaded(`粘贴的文本（${kb(new Blob([t]).size)}）`)
    parse(t)
  }

  const clear = () => { setText(''); setLoaded(''); setResult(null) }

  const issuesOf = (k: ExportKind | 'unknown') => result?.issues.filter((i) => i.kind === k) ?? []

  return (
    <div className="imp">
      <div className="imp-src">
        <button className="btn" onClick={() => fileRef.current?.click()}>
          <FileUp size={16} strokeWidth={1.4} /> 选 .txt 文件
        </button>
        <input ref={fileRef} type="file" accept=".txt,text/plain" multiple hidden onChange={(e) => { void onFiles(e.target.files); e.target.value = '' }} />
        {loaded && <span className="imp-file">已读入 {loaded}</span>}
        {(loaded || text) && <button className="link" onClick={clear}>清空</button>}
      </div>
      <textarea
        className="field imp-text"
        placeholder={'或者把导出的文字整段粘贴到这里\n可以一次贴好几种：八字、紫微、西占、印占、七政四余'}
        value={text}
        onPaste={onPaste}
        onChange={(e) => {
          const t = e.target.value
          if (t.length >= BIG) { setText(''); setLoaded(`粘贴的文本（${kb(new Blob([t]).size)}）`) } else { setText(t); setLoaded('') }
          parse(t)
        }}
        rows={6}
      />

      {result && (
        <div className="imp-res" aria-live="polite">
          <ul>
            {KINDS.map((k) => {
              const found = result.found.includes(k)
              const iss = issuesOf(k)
              return (
                <li key={k} className={found ? (iss.length ? 'warn' : 'ok') : 'none'}>
                  <span className="imp-k">{KIND_LABEL[k]}</span>
                  <span className="imp-st">
                    {!found ? '没有' : iss.length ? <><TriangleAlert size={14} strokeWidth={1.6} /> 部分读到</> : <><Check size={14} strokeWidth={1.8} /> 已读到</>}
                  </span>
                  {found && <span className="imp-sum">{summary(result, k)}</span>}
                  {iss.map((i, n) => (
                    <span key={n} className="imp-issue">「{i.issue.section}」{i.issue.message}</span>
                  ))}
                </li>
              )
            })}
            {issuesOf('unknown').map((i, n) => (
              <li key={`u${n}`} className="warn">
                <span className="imp-k">{i.issue.section}</span>
                <span className="imp-st">{i.issue.message}</span>
              </li>
            ))}
          </ul>
          {result.found.length > 0 && (
            <>
              <label className="check">
                <input type="checkbox" checked={fill} onChange={(e) => setFill(e.target.checked)} />
                <span>用导出里的出生时间、性别和经纬度更新档案</span>
              </label>
              <button className="btn btn-primary btn-wide" onClick={() => { onApply(result, fill); clear() }}>
                导入 {result.found.map((k) => KIND_LABEL[k]).join('、')}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function summary(r: ImportResult, k: ExportKind): string {
  switch (k) {
    case 'bazi': return r.bazi ? `${r.bazi.pillars.map((p) => p.ganzhi).join(' ')}，大运 ${r.bazi.dayun.length} 步` : ''
    case 'zwds': {
      const z = r.zwds
      if (!z) return ''
      const n = z.chart.palaces.filter((p) => p.majorStars.length || p.minorStars.length).length
      return `${n} 宫有星，大限 ${z.chart.daxian?.length ?? 0} 步${z.chart.wuxingJu ? `，${z.chart.wuxingJu}局` : ''}`
    }
    case 'western': return r.western ? `${r.western.planets.length} 颗星，${r.western.aspects.length} 个相位` : ''
    case 'vedic': return r.vedic ? `D1 ${r.vedic.planets.length} 颗星，大运 ${r.vedic.dasha.length} 段，Yoga ${r.vedic.yogas.length} 个` : ''
    case 'zhengyu': return r.zhengyu ? `${r.zhengyu.stars.length} 颗星，大限 ${r.zhengyu.daxian.length} 步` : ''
  }
}
