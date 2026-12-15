/** 壁纸：只留一张莲池，其余用手机里自己的照片。只存在这台手机的浏览器里，不进备份。 */
export type WallId = 'lotus' | 'photo'

const KEY = 'xc-wall'
const PHOTO = 'xc-wall-photo'
const EVT = 'xc-wall'

import { lotus } from './lotusArt'

const svg = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`
// 莲池：照她的色卡，上面桃粉、下面青瓷，莲花用豆沙玫瑰到桃粉
const LOTUS = svg(lotus())

export const WALLS: { id: Exclude<WallId, 'photo'>; name: string; css: string }[] = [
  { id: 'lotus', name: '莲池', css: `${LOTUS} center bottom / cover no-repeat, #EDE8E6` },
]

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }

export function getWall(): { id: WallId; photo: string | null } {
  const photo = read(PHOTO)
  // 以前选过、现在删掉的预设（石灰纸、雾山等）一律落到莲池；自己的照片不受影响
  const id = read(KEY)
  if (id === 'photo' && photo) return { id: 'photo', photo }
  return { id: 'lotus', photo }
}

export function wallCss(id: WallId, photo: string | null): string {
  if (id === 'photo' && photo) return `url("${photo}") center / cover no-repeat, #B0ABA3`
  return (WALLS.find((w) => w.id === id) ?? WALLS[0]).css
}

const ping = () => window.dispatchEvent(new Event(EVT))

export function setWall(id: WallId) {
  try { localStorage.setItem(KEY, id) } catch { /* 存不了就只在这次生效 */ }
  ping()
}

/** 把照片缩到长边 1440 像素以内存起来；存不下时报错 */
export async function savePhoto(file: File): Promise<void> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image()
      i.onload = () => ok(i)
      i.onerror = () => bad(new Error('这张图打不开，换一张试试'))
      i.src = url
    })
    const k = Math.min(1, 1440 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.round(img.naturalWidth * k)
    c.height = Math.round(img.naturalHeight * k)
    c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
    let data = c.toDataURL('image/jpeg', 0.82)
    if (data.length > 1_800_000) data = c.toDataURL('image/jpeg', 0.6)
    try {
      localStorage.setItem(PHOTO, data)
      localStorage.setItem(KEY, 'photo')
    } catch {
      throw new Error('照片太大存不下，换一张小一点的')
    }
    ping()
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function removePhoto() {
  try {
    localStorage.removeItem(PHOTO)
    if (read(KEY) === 'photo') localStorage.setItem(KEY, 'lotus')
  } catch { /* 删不了就算了 */ }
  ping()
}

export function onWallChange(fn: () => void) {
  window.addEventListener(EVT, fn)
  window.addEventListener('storage', fn)
  return () => { window.removeEventListener(EVT, fn); window.removeEventListener('storage', fn) }
}
