/** 壁纸：几张按禅意色卡画的预设，也能用手机里的照片。只存在这台手机的浏览器里，不进备份。 */
export type WallId = 'stone' | 'mist' | 'lotus' | 'forest' | 'blush' | 'night' | 'photo'

const KEY = 'xc-wall'
const PHOTO = 'xc-wall-photo'
const EVT = 'xc-wall'

const svg = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`
const NOISE = svg(`<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .3 0 0 0 0 .3 0 0 0 0 .3 0 0 0 .08 0'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>`)
const MIST = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 800' preserveAspectRatio='xMidYMax slice'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#E3E0DA'/><stop offset='1' stop-color='#B0ABA3'/></linearGradient><linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#F5F5F4' stop-opacity='0'/><stop offset='.6' stop-color='#F5F5F4' stop-opacity='.7'/><stop offset='1' stop-color='#F5F5F4' stop-opacity='0'/></linearGradient></defs><rect width='400' height='800' fill='url(#s)'/><path d='M0 520 C50 480 90 490 130 460 C170 430 200 450 240 425 C280 400 320 430 360 415 L400 405 V800 H0Z' fill='#8D8B84' opacity='.55'/><path d='M0 580 C40 555 80 565 120 545 C160 525 200 545 240 530 C280 515 320 540 400 520 V800 H0Z' fill='#636257' opacity='.75'/><rect y='520' width='400' height='110' fill='url(#m)'/><path d='M0 650 C40 630 80 640 120 625 C170 608 220 632 270 618 C320 604 360 622 400 612 V800 H0Z' fill='#30352C'/><g fill='#30352C'><path d='M300 622 l12 -70 l12 70z M318 626 l10 -52 l10 52z M60 640 l9 -44 l9 44z M76 642 l11 -60 l11 60z'/></g><path d='M0 700 C80 684 160 702 240 692 C310 684 360 696 400 690 V800 H0Z' fill='#191B19'/></svg>`)
const LOTUS = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 800' preserveAspectRatio='xMidYMax slice'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ECD9E2'/><stop offset='1' stop-color='#E3E0DA'/></linearGradient><linearGradient id='p' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#C97F8C'/><stop offset='1' stop-color='#F5F5F4'/></linearGradient></defs><rect width='400' height='800' fill='url(#s)'/><g transform='translate(290 700)' opacity='.55'><path d='M0 6 C-26 -26 -64 -52 -96 -56 C-88 -20 -44 4 0 6Z' fill='url(#p)'/><path d='M0 6 C26 -26 64 -52 96 -56 C88 -20 44 4 0 6Z' fill='url(#p)'/><path d='M0 6 C-18 -36 -38 -74 -58 -92 C-30 -84 -8 -44 0 6Z' fill='url(#p)'/><path d='M0 6 C18 -36 38 -74 58 -92 C30 -84 8 -44 0 6Z' fill='url(#p)'/><path d='M0 6 C-16 -40 -16 -88 0 -112 C16 -88 16 -40 0 6Z' fill='url(#p)'/></g><ellipse cx='110' cy='760' rx='120' ry='26' fill='#8D8B84' opacity='.35'/></svg>`)
const FOREST = svg(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 800' preserveAspectRatio='xMidYMax slice'><defs><linearGradient id='s' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#636257'/><stop offset='.55' stop-color='#30352C'/><stop offset='1' stop-color='#191B19'/></linearGradient><linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#B0ABA3' stop-opacity='0'/><stop offset='.6' stop-color='#B0ABA3' stop-opacity='.35'/><stop offset='1' stop-color='#B0ABA3' stop-opacity='0'/></linearGradient></defs><rect width='400' height='800' fill='url(#s)'/><rect y='430' width='400' height='140' fill='url(#m)'/><g fill='#191B19'><path d='M20 640 l16 -110 l16 110z M52 650 l12 -80 l12 80z M96 640 l18 -130 l18 130z M150 655 l12 -70 l12 70z M200 645 l17 -120 l17 120z M252 652 l13 -88 l13 88z M300 640 l18 -136 l18 136z M350 650 l13 -96 l13 96z'/><rect y='640' width='400' height='160'/></g></svg>`)

export const WALLS: { id: Exclude<WallId, 'photo'>; name: string; css: string }[] = [
  { id: 'stone', name: '石灰纸', css: `${NOISE}, #B0ABA3` },
  { id: 'mist', name: '雾山', css: `${MIST} center bottom / cover no-repeat, #B0ABA3` },
  { id: 'lotus', name: '莲池', css: `${LOTUS} center bottom / cover no-repeat, #E3E0DA` },
  { id: 'forest', name: '墨林', css: `${FOREST} center bottom / cover no-repeat, #191B19` },
  // 给玻璃卡片配的两张：几团柔光，玻璃透过去最好看
  { id: 'blush', name: '粉雾', css: 'radial-gradient(60% 40% at 18% 22%, #F2C6D3 0%, transparent 70%), radial-gradient(55% 38% at 85% 40%, #D9CBEA 0%, transparent 70%), radial-gradient(70% 45% at 40% 85%, #F6DCCB 0%, transparent 70%), radial-gradient(40% 30% at 80% 90%, #C97F8C 0%, transparent 70%), #EFE7E6' },
  { id: 'night', name: '夜湖', css: 'radial-gradient(55% 38% at 20% 20%, #83507F 0%, transparent 70%), radial-gradient(60% 40% at 88% 45%, #3D5288 0%, transparent 70%), radial-gradient(70% 45% at 35% 88%, #94405F 0%, transparent 70%), #141318' },
]

const read = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }

export function getWall(): { id: WallId; photo: string | null } {
  const photo = read(PHOTO)
  const id = (read(KEY) as WallId | null) ?? 'stone'
  if (id === 'photo' && !photo) return { id: 'stone', photo: null }
  return { id: WALLS.some((w) => w.id === id) || id === 'photo' ? id : 'stone', photo }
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
    if (read(KEY) === 'photo') localStorage.setItem(KEY, 'stone')
  } catch { /* 删不了就算了 */ }
  ping()
}

export function onWallChange(fn: () => void) {
  window.addEventListener(EVT, fn)
  window.addEventListener('storage', fn)
  return () => { window.removeEventListener(EVT, fn); window.removeEventListener('storage', fn) }
}
