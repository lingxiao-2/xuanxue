import { ChevronRight, Plus } from 'lucide-react'
import { useState } from 'react'
import { ProfileEditor } from '../components/ProfileEditor'
import { KIND_LABEL, type ExportKind } from '../lib/parsers'
import { newProfile, type Profile } from '../lib/profile'
import type { AppData } from '../lib/store'

const KINDS: ExportKind[] = ['bazi', 'zwds', 'western', 'vedic', 'zhengyu']

export function MePage({ data, update }: { data: AppData; update: (fn: (d: AppData) => AppData) => void }) {
  const [editing, setEditing] = useState<{ p: Profile; isNew: boolean } | null>(null)

  const save = (p: Profile) => {
    update((d) => {
      const exists = d.profiles.some((x) => x.id === p.id)
      return { ...d, profiles: exists ? d.profiles.map((x) => (x.id === p.id ? p : x)) : [...d.profiles, p] }
    })
    setEditing(null)
  }
  const remove = (id: string) => {
    update((d) => {
      const profiles = d.profiles.filter((x) => x.id !== id)
      return { ...d, profiles, activeProfileId: d.activeProfileId === id ? profiles[0].id : d.activeProfileId }
    })
    setEditing(null)
  }

  return (
    <div className="page">
      <section className="block first">
        <h3 className="label">档案</h3>
        <ul className="plist">
          {data.profiles.map((p) => {
            const kinds = KINDS.filter((k) => p.charts[k])
            return (
              <li key={p.id}>
                <button onClick={() => setEditing({ p, isNew: false })}>
                  <span className="pl-name serif">{p.name}{p.isMe && <small>本人</small>}</span>
                  <span className="pl-meta">
                    {p.birth.date.replaceAll('-', '.')} {p.birth.time} · {p.birth.gender === 'female' ? '女' : '男'}
                    {p.xi.length > 0 && <> · 喜{p.xi.join('')}</>}
                  </span>
                  <span className="pl-kinds">
                    {kinds.length ? kinds.map((k) => <i key={k}>{KIND_LABEL[k]}</i>) : <em>还没导入命盘</em>}
                    {p.baziZiweiOnly && <em>只看八字紫微</em>}
                    {p.importIssues.length > 0 && <em className="warn">{p.importIssues.length} 处没读全</em>}
                  </span>
                  <ChevronRight className="pl-go" size={16} strokeWidth={1.4} />
                </button>
              </li>
            )
          })}
        </ul>
        <button className="btn btn-wide add" onClick={() => setEditing({ p: newProfile(), isNew: true })}>
          <Plus size={16} strokeWidth={1.4} /> 添加档案
        </button>
        <p className="soft f-hint">新建时可以直接导入导出文件，出生时间会自动填好。攒钱、打卡、心情只记在「我」名下。</p>
      </section>

      {editing && (
        <ProfileEditor
          initial={editing.p}
          isNew={editing.isNew}
          onSave={save}
          onDelete={editing.isNew ? undefined : () => remove(editing.p.id)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
