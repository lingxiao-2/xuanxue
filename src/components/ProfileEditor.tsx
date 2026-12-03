import { RefreshCw, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ELEMENTS, type Element } from '../lib/ganzhi'
import { KIND_LABEL, type ExportKind } from '../lib/parsers'
import { applyImport, birthMismatch, reparse, type Profile } from '../lib/profile'
import { ImportPanel } from './ImportPanel'
import { Confirm, Sheet } from './Sheet'

const KINDS: ExportKind[] = ['bazi', 'zwds', 'western', 'vedic', 'zhengyu']

export function ProfileEditor({ initial, isNew, onSave, onDelete, onClose, focus }: {
  initial: Profile
  /** 打开时滚到哪一段（首次引导用） */
  focus?: 'birth' | 'xi' | 'import'
  isNew: boolean
  onSave: (p: Profile) => void
  onDelete?: () => void
  onClose: () => void
}) {
  const [p, setP] = useState(initial)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focus) root.current?.querySelector(`[data-sec="${focus}"]`)?.scrollIntoView({ block: 'start' })
  }, [focus])
  const [confirmDel, setConfirmDel] = useState(false)
  const [note, setNote] = useState('')
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setP((x) => ({ ...x, [k]: v }))

  const toggleEl = (which: 'xi' | 'ji', e: Element) => {
    setP((x) => {
      const other = which === 'xi' ? 'ji' : 'xi'
      const has = x[which].includes(e)
      return { ...x, [which]: has ? x[which].filter((y) => y !== e) : [...x[which], e], [other]: x[other].filter((y) => y !== e) }
    })
  }

  const imported = KINDS.filter((k) => p.charts[k])
  const mismatch = birthMismatch(p)
  const valid = p.name.trim() && /^\d{4}-\d{2}-\d{2}$/.test(p.birth.date) && /^\d{2}:\d{2}$/.test(p.birth.time)

  return (
    <Sheet
      title={isNew ? '新建档案' : `编辑 · ${initial.name}`}
      onClose={onClose}
      footer={
        <>
          {onDelete && !p.isMe && (
            <button className="btn btn-quiet" aria-label="删除档案" onClick={() => setConfirmDel(true)}><Trash2 size={16} strokeWidth={1.4} /></button>
          )}
          <span className="grow" />
          <button className="btn" onClick={onClose}>取消</button>
          <button className="btn btn-primary" disabled={!valid} onClick={() => onSave({ ...p, name: p.name.trim() })}>保存</button>
        </>
      }
    >
      <div ref={root} className="pe-root">
      <section className="form" data-sec="birth">
        <label className="f-row">
          <span>称呼</span>
          <input className="field" value={p.name} maxLength={16} placeholder="比如：室友小林" onChange={(e) => set('name', e.target.value)} />
        </label>
        <div className="f-row">
          <span>性别</span>
          <div className="seg" role="radiogroup" aria-label="性别">
            {(['female', 'male'] as const).map((g) => (
              <button key={g} role="radio" aria-checked={p.birth.gender === g} className={p.birth.gender === g ? 'on' : ''} onClick={() => set('birth', { ...p.birth, gender: g })}>
                {g === 'female' ? '女' : '男'}
              </button>
            ))}
          </div>
        </div>
        <div className="f-2">
          <label className="f-row">
            <span>出生日期</span>
            <input className="field" type="date" value={p.birth.date} onChange={(e) => set('birth', { ...p.birth, date: e.target.value })} />
          </label>
          <label className="f-row">
            <span>时间</span>
            <input className="field" type="time" value={p.birth.time} onChange={(e) => set('birth', { ...p.birth, time: e.target.value })} />
          </label>
        </div>
        <label className="f-row">
          <span>出生地</span>
          <input className="field" value={p.place ?? ''} maxLength={30} placeholder="可不填" onChange={(e) => set('place', e.target.value || undefined)} />
        </label>
        <div className="f-2">
          <label className="f-row">
            <span>经度</span>
            <input className="field" inputMode="decimal" value={p.lng ?? ''} placeholder="117.77" onChange={(e) => set('lng', numOrUndef(e.target.value))} />
          </label>
          <label className="f-row">
            <span>纬度</span>
            <input className="field" inputMode="decimal" value={p.lat ?? ''} placeholder="35.91" onChange={(e) => set('lat', numOrUndef(e.target.value))} />
          </label>
        </div>
        <label className="check">
          <input type="checkbox" checked={p.timeRectified} onChange={(e) => set('timeRectified', e.target.checked)} />
          <span>已做过生时校正</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={p.baziZiweiOnly} onChange={(e) => set('baziZiweiOnly', e.target.checked)} />
          <span>只看八字和紫微<small>出生时间不准时打开，西占、印占、七政对时间更敏感</small></span>
        </label>
      </section>

      <section className="form" data-sec="xi">
        <h3 className="label">喜用与忌神</h3>
        <p className="soft f-hint">按命盘自己判断后选。评分表、幸运色都由这里推出来。</p>
        {(['xi', 'ji'] as const).map((w) => (
          <div className="f-row" key={w}>
            <span>{w === 'xi' ? '喜用' : '忌'}</span>
            <div className="chips">
              {ELEMENTS.map((e) => (
                <button key={e} aria-pressed={p[w].includes(e)} className={`chip serif ${p[w].includes(e) ? (w === 'xi' ? 'on' : 'on-ji') : ''}`} onClick={() => toggleEl(w, e)}>{e}</button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="form" data-sec="import">
        <h3 className="label">导入命盘</h3>
        {imported.length > 0 && (
          <div className="have">
            <span className="soft">已有：{imported.map((k) => KIND_LABEL[k]).join('、')}</span>
            <button className="link" onClick={() => { setP(reparse(p)); setNote('已用存着的原文重新解析') }}>
              <RefreshCw size={13} strokeWidth={1.6} /> 重新解析
            </button>
          </div>
        )}
        {mismatch && <p className="warn-line">{mismatch}，请核对。</p>}
        {note && <p className="soft" role="status">{note}</p>}
        <ImportPanel
          fillDefault={isNew || imported.length === 0}
          onApply={(r, fill) => {
            setP((x) => applyImport(x, r, fill))
            setNote(`已读入 ${r.found.map((k) => KIND_LABEL[k]).join('、')}，记得点保存`)
          }}
        />
      </section>
      </div>

      {confirmDel && onDelete && (
        <Confirm
          title="删除档案"
          danger
          okText="删除"
          message={<>确定删除「{initial.name}」？这个人的命盘和导入的原文都会一起删掉。</>}
          onOk={onDelete}
          onCancel={() => setConfirmDel(false)}
        />
      )}
    </Sheet>
  )
}

function numOrUndef(s: string) {
  if (!s.trim()) return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}
