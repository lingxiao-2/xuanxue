/** 西占（Western Export For AI）：行星、宫头、相位 */
import { bullet, kv, nonEmpty, parseDeg, parseLngLat, parseStamp, section, splitSections, type BirthStamp, type ParseIssue, type ParseResult } from './common'

export const SIGNS = ['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯', '水瓶', '双鱼'] as const

export interface WesternPlanet {
  name: string
  /** 1–12，白羊 = 1 */
  sign: number
  house: number
  /** 星座内度数 */
  deg: number
  retro: boolean
  /** 耀升 / 陷落 / 相害 / 入庙 等 */
  dignity?: string
}

export interface WesternAspect {
  a: string
  b: string
  /** 合 / 六合 / 刑 / 拱 / 冲 / 其他 */
  type: string
  orb: number
}

export interface WesternChart {
  birth?: BirthStamp
  lng?: number
  lat?: number
  houseSystem?: string
  zodiac?: string
  planets: WesternPlanet[]
  cusps: { house: number; sign: number; deg: number }[]
  aspects: WesternAspect[]
}

const signIndex = (s: string) => SIGNS.findIndex((x) => s.startsWith(x)) + 1

export function parseWestern(text: string): ParseResult<WesternChart> {
  const secs = splitSections(text)
  const issues: ParseIssue[] = []
  const head = { ...kv(secs.get('导言与设置')), ...kv(secs.get('')) }
  const set = kv(secs.get('重要设置'))
  const ll = parseLngLat(head['经纬度'])

  const planets = section(secs, /本命\s*·\s*行星/, issues, (lines) => nonEmpty(lines.map(bullet).filter((x): x is string => !!x).map(planetLine).filter((x): x is WesternPlanet => !!x), '行星'), [])
  const cusps = section(secs, /本命\s*·\s*宫位/, issues, (lines) => nonEmpty(lines.map(bullet).filter((x): x is string => !!x).map(cuspLine).filter((x): x is WesternChart['cusps'][number] => !!x), '宫头'), [], false)
  const aspects = section(secs, /本命\s*·\s*主要相位/, issues, (lines) => lines.map(bullet).filter((x): x is string => !!x).map(aspectLine).filter((x): x is WesternAspect => !!x), [], false)

  return {
    data: {
      birth: parseStamp(head['出生时间']),
      lng: ll?.lng,
      lat: ll?.lat,
      houseSystem: set['宫制'],
      zodiac: set['黄道'],
      planets,
      cusps,
      aspects,
    },
    issues,
  }
}

// 「太阳 双鱼座 第12宫 度数:13°17'」「水星 双鱼座 第12宫 [逆行] 度数:26°49' 陷落」
function planetLine(s: string): WesternPlanet | null {
  const m = /^(\S+)\s+(\S+?)座\s+第(\d+)宫\s*(\[逆行\])?\s*度数[:：]\s*([\d°']+)\s*(.*)$/.exec(s)
  if (!m) return null
  const sign = signIndex(m[2])
  if (!sign) return null
  return { name: m[1], sign, house: Number(m[3]), deg: parseDeg(m[5]), retro: !!m[4], dignity: m[6] || undefined }
}

// 「第1宫 宫头白羊座 度数:19°50'」
function cuspLine(s: string) {
  const m = /^第(\d+)宫\s+宫头(\S+?)座\s+度数[:：]\s*([\d°']+)/.exec(s)
  if (!m) return null
  return { house: Number(m[1]), sign: signIndex(m[2]), deg: parseDeg(m[3]) }
}

// 「太阳 六合 月亮 容许:5°07'」
function aspectLine(s: string): WesternAspect | null {
  const m = /^(\S+)\s+(\S+)\s+(\S+)\s+容许[:：]\s*([\d°']+)/.exec(s)
  if (!m) return null
  return { a: m[1], type: m[2], b: m[3], orb: parseDeg(m[4]) }
}
