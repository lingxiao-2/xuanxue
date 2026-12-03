/** 七政四余（Zhengyu Export For AI）：命度身度、本命行星、大限、格局 */
import { branchIndex } from '../ganzhi'
import { kv, nonEmpty, parseLngLat, parseStamp, section, splitSections, type BirthStamp, type ParseIssue, type ParseResult } from './common'

export interface ZhengyuStar {
  name: string
  /** 黄经 */
  lon: number
  /** 所在宫地支序号 */
  branch: number
  house: number
  xiu: string
  /** 入宿度数文字，如「13°17'」 */
  xiuDeg: string
  state?: string
}

export interface ZhengyuChart {
  birth?: BirthStamp
  lng?: number
  lat?: number
  ming?: { branch: number; xiu: string }
  shen?: { branch: number; xiu: string }
  stars: ZhengyuStar[]
  daxian: { palace: string; branch: number; ageFrom: number; ageTo: number; yearFrom: number; yearTo: number }[]
  geju: { good: string[]; bad: string[] }
}

const BR = '([子丑寅卯辰巳午未申酉戌亥])'

export function parseZhengyu(text: string): ParseResult<ZhengyuChart> {
  const secs = splitSections(text)
  const issues: ParseIssue[] = []
  const head = kv([...(secs.get('') ?? []), ...(secs.get('导言与设置') ?? [])])
  const ll = parseLngLat(head['经纬度'])

  const mingShen = section(secs, '命身', issues, (lines) => {
    const read = (k: string) => {
      const l = lines.find((x) => x.trim().startsWith(k))
      const m = l && new RegExp(`星座[:：]${BR}.*?星宿[:：](\\S+)`).exec(l)
      return m ? { branch: branchIndex(m[1]), xiu: m[2] } : undefined
    }
    return { ming: read('命度'), shen: read('身度') }
  }, { ming: undefined, shen: undefined }, false)

  const stars = section(secs, /本命行星/, issues, (lines) => nonEmpty(lines.flatMap((l) => {
    // 「太阳 黄经343.28° 星座:亥 宫:12 星宿:危 13°17' … 状态:旺」
    const m = new RegExp(`^\\s*(\\S+)\\s+黄经([\\d.]+)°\\s+星座[:：]${BR}\\s+宫[:：](\\d+)\\s+星宿[:：](\\S+)\\s+([\\d°']+)`).exec(l)
    if (!m) return []
    return [{ name: m[1], lon: Number(m[2]), branch: branchIndex(m[3]), house: Number(m[4]), xiu: m[5], xiuDeg: m[6], state: /状态[:：](\S+)/.exec(l)?.[1] }]
  }), '本命行星'), [])

  const daxian = section(secs, '大限表', issues, (lines) => nonEmpty(lines.flatMap((l) => {
    // 「1. 命宫(戌) 虚岁 1至13  2006至2018年」
    const m = new RegExp(`^\\s*\\d+\\.\\s*(\\S+?)\\(${BR}\\)\\s+虚岁\\s*(\\d+)至(\\d+)\\s+(\\d{4})至(\\d{4})`).exec(l)
    return m ? [{ palace: m[1], branch: branchIndex(m[2]), ageFrom: Number(m[3]), ageTo: Number(m[4]), yearFrom: Number(m[5]), yearTo: Number(m[6]) }] : []
  }), '大限'), [], false)

  const geju = section(secs, /格局/, issues, (lines) => {
    const g = kv(lines)
    const list = (s?: string) => (s ?? '').split(/[,，、]/).map((x) => x.trim()).filter(Boolean)
    return { good: list(g['喜格']), bad: list(g['忌格']) }
  }, { good: [], bad: [] }, false)

  return {
    data: { birth: parseStamp(head['出生时间']), lng: ll?.lng, lat: ll?.lat, ...mingShen, stars, daxian, geju },
    issues,
  }
}
