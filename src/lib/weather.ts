/**
 * 此刻的天气：Open-Meteo（免费、不用注册），位置只取到小数点后两位，半小时内用缓存
 */
export type WxKind = 'sun' | 'moon' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm'
export interface Wx { kind: WxKind; text: string; temp: number; at: number }

const GEO = 'xc-geo'
const WX = 'xc-wx'
const TTL = 30 * 60e3

const TEXT: [number[], string][] = [
  [[0], '晴'], [[1], '晴间少云'], [[2], '多云'], [[3], '阴'], [[45, 48], '雾'],
  [[51, 53, 55, 56, 57], '毛毛雨'], [[61, 80], '小雨'], [[63, 81], '中雨'], [[65, 82], '大雨'], [[66, 67], '冻雨'],
  [[71, 85], '小雪'], [[73], '中雪'], [[75, 86], '大雪'], [[77], '雪粒'], [[95, 96, 99], '雷雨'],
]

export function wxKind(code: number, isDay: boolean): WxKind {
  if (code >= 95) return 'storm'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 51) return 'rain'
  if (code === 45 || code === 48) return 'fog'
  if (!isDay) return 'moon'
  return code <= 1 ? 'sun' : 'cloud'
}
export const wxText = (code: number) => TEXT.find(([c]) => c.includes(code))?.[1] ?? '多云'

function read<T>(k: string): T | null {
  try { return JSON.parse(localStorage.getItem(k) || 'null') as T | null } catch { return null }
}
function write(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* 存不了就算了 */ }
}

function locate(): Promise<[number, number] | null> {
  const saved = read<[number, number]>(GEO)
  if (saved) return Promise.resolve(saved)
  if (!navigator.geolocation) return Promise.resolve(null)
  return new Promise((res) => navigator.geolocation.getCurrentPosition(
    (p) => { const g: [number, number] = [+p.coords.latitude.toFixed(2), +p.coords.longitude.toFixed(2)]; write(GEO, g); res(g) },
    () => res(null),
    { maximumAge: 6 * 3600e3, timeout: 15e3 },
  ))
}

export async function currentWeather(): Promise<Wx | null> {
  const c = read<Wx>(WX)
  if (c && Date.now() - c.at < TTL) return c
  const g = await locate()
  if (!g) return c
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${g[0]}&longitude=${g[1]}&current=temperature_2m,weather_code,is_day&timezone=auto`)
    const j = await r.json()
    const code = j.current.weather_code as number
    const kind = wxKind(code, j.current.is_day === 1)
    const w: Wx = { kind, text: kind === 'moon' && code <= 1 ? '晴夜' : wxText(code), temp: Math.round(j.current.temperature_2m), at: Date.now() }
    write(WX, w)
    return w
  } catch {
    return c
  }
}
