/** 紫微斗数（Zwds Export For AI）：四柱、命身宫、五行局、生年四化、十二宫、大限 */
import { branchIndex } from '../ganzhi'
import { lunarOf, PALACE_NAMES, type ZiweiChart, type ZiweiPalace } from '../ziwei'
import { kv, nonEmpty, parseLngLat, parseStamp, section, splitSections, type BirthStamp, type ParseIssue, type ParseResult } from './common'

export const MAJOR_STARS = ['紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军']

export interface ZwdsExport {
  birth?: BirthStamp
  gender?: 'female' | 'male'
  lng?: number
  lat?: number
  /** 年 月 日 时 */
  pillars?: [string, string, string, string]
  mingZhu?: string
  shenZhu?: string
  chart: ZiweiChart
  /** 宫名 → 格局 */
  geju: Record<string, string[]>
}

/** 「兄弟宫」→「兄弟」，「命宫」保持 */
export function normPalace(n: string) {
  const s = n.trim()
  if (s === '命宫' || s === '命') return '命宫'
  if (s === '仆役' || s === '仆役宫' || s === '奴仆宫') return '交友'
  if (s === '事业' || s === '事业宫') return '官禄'
  return s.replace(/宫$/, '')
}

export function parseZwds(text: string): ParseResult<ZwdsExport> {
  const secs = splitSections(text)
  const issues: ParseIssue[] = []
  const head = kv([...(secs.get('') ?? []), ...(secs.get('导言与基础信息') ?? [])])
  const ll = parseLngLat(head['经纬度'])
  const birth = parseStamp(head['出生时间'])
  const gender = head['性别'] === '男' ? 'male' : head['性别'] === '女' ? 'female' : undefined

  const pillars = section(secs, '四柱', issues, (lines) => {
    const t = lines.join(' ')
    const g = ['年', '月', '日', '时'].map((k) => new RegExp(`${k}[:：]\\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])`).exec(t)?.[1])
    if (g.some((x) => !x)) throw new Error('四柱不全')
    return g as [string, string, string, string]
  }, undefined)

  const ben = section(secs, '本命', issues, (lines) => {
    const t = lines.join('\n')
    const ming = /命宫[:：]\s*([子丑寅卯辰巳午未申酉戌亥])/.exec(t)?.[1]
    const shen = /身宫[:：]\s*([子丑寅卯辰巳午未申酉戌亥])/.exec(t)?.[1]
    if (!ming) throw new Error('没读到命宫')
    const hua = /四化[^:：]*[:：]\s*(\S+)\s+(\S+)\s+(\S+)\s+(\S+)/.exec(t)
    return {
      mingGong: branchIndex(ming),
      shenGong: shen ? branchIndex(shen) : undefined,
      mingZhu: /命主[:：]\s*(\S+)/.exec(t)?.[1],
      shenZhu: /身主[:：]\s*(\S+)/.exec(t)?.[1],
      wuxingJu: /五行局[:：]\s*(\S+)/.exec(t)?.[1],
      birthSihua: hua ? [hua[1], hua[2], hua[3], hua[4]] : undefined,
    }
  }, undefined)

  const daxian = section(secs, '大限一览', issues, (lines) => nonEmpty(lines.flatMap((l) => {
    // 「1. 己亥限 虚岁 3至12  起始年 2008  叠本命命宫」
    const m = /^\s*\d+\.\s*([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])限\s+虚岁\s*(\d+)\s*至\s*(\d+)(?:\s+起始年\s*(\d{4}))?/.exec(l)
    return m ? [{ ganzhi: m[1] + m[2], branch: branchIndex(m[2]), ageFrom: Number(m[3]), ageTo: Number(m[4]), startYear: m[5] ? Number(m[5]) : undefined }] : []
  }), '大限'), [], false)

  // 十二宫
  const palaces: ZiweiPalace[] = []
  const geju: Record<string, string[]> = {}
  const palaceKeys = [...secs.keys()].filter((k) => /^十二宫[·・.]/.test(k))
  if (!palaceKeys.length) issues.push({ section: '十二宫', message: '没找到十二宫各段' })
  for (const key of palaceKeys) {
    const name = normPalace(key.replace(/^十二宫[·・.]/, ''))
    try {
      const lines = secs.get(key)!
      const first = lines.find((l) => l.trim())
      const gz = first && /^\s*([甲乙丙丁戊己庚辛壬癸])([子丑寅卯辰巳午未申酉戌亥])/.exec(first)
      const p: ZiweiPalace = { branch: -1, ganzhi: gz ? gz[1] + gz[2] : undefined, name, majorStars: [], minorStars: [], brightness: {} }
      if (gz) p.branch = branchIndex(gz[2])
      for (const l of lines) {
        const g = /^\s*格局[:：]\s*(.*)$/.exec(l)
        if (g) { geju[name] = g[1].split(/[,，、]/).map((s) => s.trim()).filter(Boolean); continue }
        // 「- 太阳 亥 陷[可四化]」「- 孤辰 亥」
        const s = /^\s*-\s*(\S+)\s+([子丑寅卯辰巳午未申酉戌亥])(?:\s+([庙旺得利平不陷闲]+))?/.exec(l)
        if (!s) continue
        if (p.branch < 0) p.branch = branchIndex(s[2])
        ;(MAJOR_STARS.includes(s[1]) ? p.majorStars : p.minorStars).push(s[1])
        if (s[3]) p.brightness![s[1]] = s[3]
      }
      if (p.branch < 0) throw new Error('读不出这宫的地支')
      palaces.push(p)
    } catch (e) {
      issues.push({ section: key, message: e instanceof Error ? e.message : String(e) })
    }
  }
  // 缺的宫按命宫推出地支、宫名补空
  if (ben && palaces.length < 12) {
    for (let i = 0; i < 12; i++) {
      const branch = (ben.mingGong - i + 12) % 12
      if (!palaces.some((p) => p.branch === branch)) palaces.push({ branch, name: PALACE_NAMES[i], majorStars: [], minorStars: [] })
    }
    if (palaceKeys.length) issues.push({ section: '十二宫', message: `只读到 ${palaceKeys.length} 宫，其余按命宫位置补成空宫` })
  }
  palaces.sort((a, b) => a.branch - b.branch)
  if (ben?.shenGong !== undefined) for (const p of palaces) p.isBody = p.branch === ben.shenGong

  const lunar = birth ? lunarOf(new Date(`${birth.date}T12:00:00`)) : undefined
  const hourBranch = pillars ? branchIndex(pillars[3][1]) : 0
  const chart: ZiweiChart = {
    palaces,
    birthLunarMonth: lunar?.month ?? 1,
    birthHourBranch: hourBranch,
    birthSihua: ben?.birthSihua,
    mingGong: ben?.mingGong,
    shenGong: ben?.shenGong,
    wuxingJu: ben?.wuxingJu,
    daxian,
  }
  return {
    data: { birth, gender, lng: ll?.lng, lat: ll?.lat, pillars, mingZhu: ben?.mingZhu, shenZhu: ben?.shenZhu, chart, geju },
    issues,
  }
}
