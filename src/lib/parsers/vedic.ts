/**
 * 印占（Vedic Export For AI）：只读 D1 主星、Jaimini Karakas、SAV、Vimsottari 主限/子限、Yogas、Arudha。
 * 其它几十个分盘和表直接跳过——文件可能有几百 KB。
 */
import { bullet, kv, nonEmpty, parseDeg, parseLngLat, parseStamp, section, splitSections, type BirthStamp, type ParseIssue, type ParseResult } from './common'

export const VEDIC_PLANET_CN: Record<string, string> = {
  Sun: '太阳', Moon: '月亮', Mercury: '水星', Venus: '金星', Mars: '火星', Jupiter: '木星', Saturn: '土星',
  Uranus: '天王星', Neptune: '海王星', Pluto: '冥王星', Asc: '上升', NorthNode: '罗睺', SouthNode: '计都',
}
export const RASI_CN = ['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯', '水瓶', '双鱼'] as const

export interface VedicPlanet {
  /** 英文名，如 Sun */
  name: string
  sign: number
  house: number
  deg: number
  retro: boolean
  nakshatra: string
  pada: number
  /** 宿主 */
  lord?: string
}

export interface DashaPeriod {
  lord: string
  /** YYYY-MM-DD */
  start: string
  end: string
}

export interface VedicChart {
  birth?: BirthStamp
  lng?: number
  lat?: number
  ayanamsa?: string
  /** 月宿，如「胃宿 (Bharani)」 */
  moonNakshatra?: { cn: string; en?: string; pada?: number }
  planets: VedicPlanet[]
  karakas: { code: string; role: string; planet: string; degree: number }[]
  /** SAV 1–12 宫 */
  sav: number[]
  dasha: (DashaPeriod & { subs: DashaPeriod[] })[]
  yogas: { name: string; en?: string; tags: string[]; desc: string }[]
  arudha: { key: string; sign: number; house: number }[]
}

const KARAKA_CODE: Record<string, string> = {
  'Atma Karaka': 'AK', 'Amatya Karaka': 'AmK', 'Bhratri Karaka': 'BK', 'Matri Karaka': 'MK',
  'Pitri Karaka': 'PiK', 'Putra Karaka': 'PK', 'Gnati Karaka': 'GK', 'Dara Karaka': 'DK',
}

export function parseVedic(text: string): ParseResult<VedicChart> {
  const secs = splitSections(text)
  const issues: ParseIssue[] = []
  const introLines = [...(secs.get('') ?? []), ...(secs.get('导言与基础信息') ?? [])]
  const head = kv(introLines)
  const ll = parseLngLat(head['经纬度'])

  const planets = section(secs, /^分盘 D1\b/, issues, (lines) => {
    const out: VedicPlanet[] = []
    let inMain = false
    for (const l of lines) {
      if (/^主星[:：]/.test(l.trim())) { inMain = true; continue }
      if (!inMain) continue
      const b = bullet(l)
      if (b === null) break // 「虚点(Upagrahas):」等后续小节
      const p = planetLine(b)
      if (p) out.push(p)
    }
    return nonEmpty(out, 'D1 主星')
  }, [])

  // 月宿：优先读五支历的 Nakshatra 行，其次用 D1 月亮的星宿
  let moonNakshatra: VedicChart['moonNakshatra']
  const nk = introLines.map((l) => /Nakshatra[:：]\s*(\S+)\s*(?:\(([^)]+)\))?/.exec(l)).find(Boolean)
  const moon = planets.find((p) => p.name === 'Moon')
  if (nk) moonNakshatra = { cn: nk[1], en: nk[2], pada: moon?.pada }
  else if (moon) moonNakshatra = { cn: moon.nakshatra, pada: moon.pada }

  const karakas = section(secs, /^Ja[im]+ini Karakas/, issues, (lines) =>
    nonEmpty(lines.map(bullet).flatMap((b) => {
      const m = b && /^([A-Za-z]+ Karaka)[:：]\s*(\w+)\s*\(degree\s*([\d.]+)/.exec(b)
      return m ? [{ code: KARAKA_CODE[m[1]] ?? m[1], role: m[1], planet: m[2], degree: Number(m[3]) }] : []
    }), 'Karaka'), [])

  const sav = section(secs, /^Ashtakavarga \(BAV \+ SAV\)/, issues, (lines) => {
    const l = lines.find((x) => /^\s*SAV[:：]/.test(x))
    const nums = l ? l.replace(/^\s*SAV[:：]/, '').trim().split(/\s+/).map(Number) : []
    if (nums.length !== 12 || nums.some(Number.isNaN)) throw new Error('SAV 不是 12 个数字')
    return nums
  }, [], false)

  const dasha = section(secs, /^Vimsottari/, issues, (lines) => {
    const out: VedicChart['dasha'] = []
    for (const l of lines) {
      const main = /^\s*-\s*(\S+)\s*主限[:：]\s*(\d{4}-\d{2}-\d{2})\S*\s.*?至\s*(\d{4}-\d{2}-\d{2})/.exec(l)
      if (main) {
        out.push({ lord: main[1], start: main[2], end: main[3], subs: [] })
        continue
      }
      const sub = /^\s*子限[:：]\s*(.+)$/.exec(l)
      if (sub && out.length) {
        for (const part of sub[1].split(/[；;]/)) {
          const m = /^\s*(\S+?)\((\d{4}-\d{2}-\d{2})-(\d{4}-\d{2}-\d{2})\)/.exec(part)
          if (m) out[out.length - 1].subs.push({ lord: m[1], start: m[2], end: m[3] })
        }
      }
    }
    return nonEmpty(out, '主限')
  }, [])

  const yogas = section(secs, /^Yogas \(D1\)/, issues, (lines) =>
    lines.map(bullet).flatMap((b) => {
      const m = b && /^(.+?)\s*(?:\(([^)]+)\))?\s*(?:\[([^\]]*)\])?\s*[:：]\s*(.*)$/.exec(b)
      return m ? [{ name: m[1].trim(), en: m[2], tags: m[3] ? m[3].split('/') : [], desc: m[4] }] : []
    }), [], false)

  const arudha = section(secs, /^Arudha \(D1\)/, issues, (lines) =>
    lines.map(bullet).flatMap((b) => {
      const m = b && /^(\w+)[:：]\s*星座\s*(\d+)\s*[，,]\s*宫位\s*(\d+)/.exec(b)
      return m ? [{ key: m[1], sign: Number(m[2]), house: Number(m[3]) }] : []
    }), [], false)

  return {
    data: {
      birth: parseStamp(head['出生时间']),
      lng: ll?.lng,
      lat: ll?.lat,
      ayanamsa: head['岁差名'],
      moonNakshatra,
      planets,
      karakas,
      sav,
      dasha,
      yogas,
      arudha,
    },
    issues,
  }
}

// 「Sun 星座:11 宫位:12 度数:19°20' 星宿:危宿 Pada:4 宿主:NorthNode」，可带 [逆行]
function planetLine(s: string): VedicPlanet | null {
  const m = /^(\w+)\s+星座[:：](\d+)\s+宫位[:：](\d+)\s*(\[逆行\])?\s*度数[:：]([\d°']+)\s+星宿[:：](\S+)\s+Pada[:：](\d)(?:\s+宿主[:：](\S+))?/.exec(s)
  if (!m) return null
  return {
    name: m[1], sign: Number(m[2]), house: Number(m[3]), retro: !!m[4], deg: parseDeg(m[5]),
    nakshatra: m[6], pada: Number(m[7]), lord: m[8],
  }
}

/** 某天所在的主限、子限 */
export function currentDasha(v: VedicChart, day: string) {
  const main = v.dasha.find((d) => day >= d.start && day < d.end)
  const sub = main?.subs.find((d) => day >= d.start && day < d.end)
  return { main, sub }
}
