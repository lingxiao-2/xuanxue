import { ImagePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { removePhoto, savePhoto, setWall, wallCss, WALLS } from '../lib/wallpaper'
import { useWall } from './ZenWall'

/** 我的 → 壁纸：点一张就换，也能用手机里的照片 */
export function WallpaperPicker() {
  const w = useWall()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pick = async (f: File | undefined) => {
    if (fileRef.current) fileRef.current.value = ''
    if (!f) return
    setBusy(true)
    try {
      await savePhoto(f)
      setMsg('换好了。')
    } catch (e) {
      setMsg((e as Error).message)
    }
    setBusy(false)
  }
  return (
    <section className="block">
      <h3 className="label">壁纸</h3>
      <div className="wall-grid" role="group" aria-label="选壁纸">
        {WALLS.map((x) => (
          <button key={x.id} aria-pressed={w.id === x.id} className={w.id === x.id ? 'on' : ''} onClick={() => { setWall(x.id); setMsg('') }}>
            <i style={{ background: x.css }} />
            <span>{x.name}</span>
          </button>
        ))}
        {w.photo && (
          <button aria-pressed={w.id === 'photo'} className={w.id === 'photo' ? 'on' : ''} onClick={() => { setWall('photo'); setMsg('') }}>
            <i style={{ background: wallCss('photo', w.photo) }} />
            <span>我的照片</span>
          </button>
        )}
      </div>
      <div className="wall-acts">
        <button className="btn" onClick={() => fileRef.current?.click()} disabled={busy}>
          <ImagePlus size={16} strokeWidth={1.4} /> {busy ? '处理中……' : w.photo ? '换一张照片' : '用手机里的照片'}
        </button>
        {w.photo && (
          <button className="btn btn-quiet" onClick={() => { removePhoto(); setMsg('照片删掉了。') }}>
            <Trash2 size={15} strokeWidth={1.4} /> 删掉照片
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {msg && <p className="set-msg" role="status">{msg}</p>}
      <p className="soft f-hint gap-top">壁纸只存在这台手机上，不进备份。</p>
    </section>
  )
}
