import { useEffect, useLayoutEffect, useState } from 'react'
import { getWall, onWallChange, wallCss, type WallId } from '../lib/wallpaper'

/** 整个应用后面的壁纸 */
export function useWall() {
  const [w, setW] = useState(getWall)
  useEffect(() => onWallChange(() => setW(getWall())), [])
  return w
}

/** 预设壁纸哪张亮哪张暗：亮的配浅色玻璃，暗的配深色玻璃 */
const PRESET_TONE: Record<Exclude<WallId, 'photo'>, 'light' | 'dark'> = { stone: 'light', mist: 'light', lotus: 'light', forest: 'dark', blush: 'light', night: 'dark' }

/** 量一下照片的平均亮度（缩到 24×24 再算），暗就用深色玻璃 */
function photoTone(src: string): Promise<'light' | 'dark'> {
  return new Promise((ok) => {
    const img = new Image()
    img.onload = () => {
      try {
        const c = document.createElement('canvas')
        c.width = c.height = 24
        const g = c.getContext('2d')
        if (!g) return ok('light')
        g.drawImage(img, 0, 0, 24, 24)
        const d = g.getImageData(0, 0, 24, 24).data
        let sum = 0
        for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
        ok(sum / (d.length / 4) < 118 ? 'dark' : 'light')
      } catch { ok('light') }
    }
    img.onerror = () => ok('light')
    img.src = src
  })
}

const setTone = (t: 'light' | 'dark') => {
  document.documentElement.dataset.tone = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#141315' : '#E9E6E2')
}

export function ZenWall() {
  const w = useWall()
  useLayoutEffect(() => {
    if (w.id !== 'photo' || !w.photo) { setTone(PRESET_TONE[w.id as Exclude<WallId, 'photo'>] ?? 'light'); return }
    let live = true
    const cached = localStorage.getItem('xc-wall-tone')
    if (cached === 'light' || cached === 'dark') setTone(cached)
    photoTone(w.photo).then((t) => {
      if (!live) return
      setTone(t)
      try { localStorage.setItem('xc-wall-tone', t) } catch { /* 存不了下次再量 */ }
    })
    return () => { live = false }
  }, [w.id, w.photo])
  return <div className="zen-wall" aria-hidden style={{ background: wallCss(w.id, w.photo) }} />
}
