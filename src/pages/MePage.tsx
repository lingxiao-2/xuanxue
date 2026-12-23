import { ChevronRight, Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { EnglishView } from '../components/EnglishView'
import { EuropeView } from '../components/EuropeView'
import { ProfileEditor } from '../components/ProfileEditor'
import { WallpaperPicker } from '../components/WallpaperPicker'
import { Confirm } from '../components/Sheet'
import { Swiper } from '../components/Swiper'
import { KIND_LABEL, type ExportKind } from '../lib/parsers'
import { newProfile, type Profile } from '../lib/profile'
import { backupText, emptyData, parseBackup, type AppData } from '../lib/store'

const KINDS: ExportKind[] = ['bazi', 'zwds', 'western', 'vedic', 'zhengyu']

export function MePage({ data, update }: { data: AppData; update: (fn: (d: AppData) => AppData) => void }) {
  const [editing, setEditing] = useState<{ p: Profile; isNew: boolean } | null>(null)
  const [pending, setPending] = useState<{ data: AppData; name: string } | null>(null)
  const [clearing, setClearing] = useState(false)
  const [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const exportBackup = async () => {
    const d = new Date()
    const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
    const file = new File([backupText(data)], `玄澈每日簿-备份-${stamp}.json`, { type: 'application/json' })
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: '玄澈每日簿备份' })
        setMsg('备份好了，存到「文件」或发给自己都行。')
        return
      } catch { /* 用户取消分享就不下载了 */ return }
    }
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMsg('备份文件已经下载。换手机或清了浏览器数据，用它就能恢复。')
  }
  const pickFile = async (f: File | undefined) => {
    if (!f) return
    try {
      setPending({ data: parseBackup(await f.text()), name: f.name })
    } catch (e) {
      setMsg(`没导入：${(e as Error).message}`)
    }
    if (fileRef.current) fileRef.current.value = ''
  }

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
      <Swiper labels={['去欧洲', '英语打卡']}>
        <EuropeView data={data} update={update} />
        <EnglishView data={data} update={update} />
      </Swiper>

      <div className="rows">
        <details className="row">
          <summary><span>档案</span><small>{data.profiles.map((p) => p.name).join('、')}</small></summary>
          <div className="row-body">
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
            <p className="soft f-hint">新建时可以直接导入导出文件，出生时间会自动填好。攒钱、打卡、心情只记在标着「本人」的档案名下。</p>
          </div>
        </details>
        <details className="row">
          <summary><span>壁纸</span></summary>
          <div className="row-body"><WallpaperPicker /></div>
        </details>
        <details className="row">
          <summary><span>数据备份</span><small>导出 · 导入</small></summary>
          <div className="row-body backup-block">
            <p className="backup-warn">你的档案和记录只存在这台手机里，不上传。<b>删掉主屏幕图标、清浏览器数据，记录就全没了。</b>定期导出一份备份存好，丢了能找回来。</p>
            <div className="backup-acts">
              <button className="btn btn-primary" onClick={exportBackup}><Download size={16} strokeWidth={1.4} /> 导出备份</button>
              <button className="btn" onClick={() => fileRef.current?.click()}><Upload size={16} strokeWidth={1.4} /> 导入恢复</button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
            </div>
            {msg && <p className="set-msg" role="status">{msg}</p>}
          </div>
        </details>
        <details className="row">
          <summary><span>更多</span><small>引导 · 清空 · 版本</small></summary>
          <div className="row-body">
            <ul className="set-list">
              <li><button onClick={() => update((d) => ({ ...d, guide: { done: false, steps: [false, false, false] } }))}><RotateCcw size={17} strokeWidth={1.4} /><span>重新看一遍引导</span></button></li>
              <li><button className="danger" onClick={() => setClearing(true)}><Trash2 size={17} strokeWidth={1.4} /><span>清空所有数据<small>档案、占卜记录、攒钱、打卡、心情全部删掉</small></span></button></li>
            </ul>
            <p className="soft f-hint gap-top ver">版本 {__APP_VERSION__} · 有新版本时，打开应用会自动更新</p>
          </div>
        </details>
      </div>

      {pending && (
        <Confirm
          title="导入备份"
          okText="导入并替换"
          message={<>「{pending.name}」里有 {pending.data.profiles.length} 个档案、{pending.data.savings.entries.length} 笔账、{pending.data.moods.length} 条心情、{pending.data.tarot.length + pending.data.meihua.length} 条占卜记录。<br />导入会替换掉现在手机上的全部数据，想留着的话先导出一份。</>}
          onCancel={() => setPending(null)}
          onOk={() => { const d = pending.data; update(() => ({ ...d, guide: { ...d.guide, done: true } })); setPending(null); setMsg('导入好了。') }}
        />
      )}
      {clearing && (
        <Confirm
          title="真的全部清空？"
          danger
          okText="清空，不留备份"
          message={<>这会删掉所有档案和记录，<b>删了找不回来</b>。<br />如果只是想换手机，用「导出备份」就行。</>}
          onCancel={() => setClearing(false)}
          onOk={() => { update(() => emptyData()); setClearing(false); setMsg('已经清空。') }}
        />
      )}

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
