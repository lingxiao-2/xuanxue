/** 八字（Bazi Export For AI）：真太阳时、四柱（十神/藏干/神煞）、起运、大运。用来和本地排盘互相核对。 */
import { kv, nonEmpty, parseLngLat, parseStamp, section, splitSections, type BirthStamp, type ParseIssue, type ParseResult } from './common'

export interface BaziPillarExport {
  ganzhi: string
  stemShishen?: string
  branchShishen?: string
  hidden: string[]
  shensha: string[]
  kongwang?: string
}

export interface BaziExport {
  birth?: BirthStamp
  gender?: 'female' | 'male'
  lng?: number
  lat?: number
  /** 真太阳时修正后的时间 */
  solarTime?: BirthStamp
  /** 年 月 日 时 */
  pillars: BaziPillarExport[]
  /** 起运年、月，如 2015、7 */
  qiyun?: { year: number; month: number }
  dayun: (BaziPillarExport & { startYear: number })[]
}

const GZ = '([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])'

function pillarBody(gz: string, rest: string): BaziPillarExport {
  const get = (k: string) => new RegExp(`${k}[:：](\\S+)`).exec(rest)?.[1]
  return {
    ganzhi: gz,
    stemShishen: get('干'),
    branchShishen: get('支'),
    hidden: (get('藏') ?? '').split('/').filter(Boolean),
    shensha: (get('神煞') ?? '').split(/[,，]/).filter(Boolean),
    kongwang: get('空亡'),
  }
}

export function parseBazi(text: string): ParseResult<BaziExport> {
  const secs = splitSections(text)
  const issues: ParseIssue[] = []
  const head = kv([...(secs.get('') ?? []), ...(secs.get('导言与基础信息') ?? [])])
  const ll = parseLngLat(head['经纬度'])

  const pillars = section(secs, '四柱', issues, (lines) => {
    const out: BaziPillarExport[] = []
    for (const k of ['年柱', '月柱', '日柱', '时柱']) {
      const l = lines.find((x) => x.trim().startsWith(k))
      const m = l && new RegExp(`${k}[:：]\\s*${GZ}(.*)$`).exec(l)
      if (!m) throw new Error(`没读到${k}`)
      out.push(pillarBody(m[1], m[2]))
    }
    return out
  }, [])

  let qiyun: BaziExport['qiyun']
  const dayun = section(secs, '大运', issues, (lines) => {
    const q = lines.map((l) => /起运[:：]\s*(\d{4})年(\d{1,2})月/.exec(l)).find(Boolean)
    if (q) qiyun = { year: Number(q[1]), month: Number(q[2]) }
    return nonEmpty(lines.flatMap((l) => {
      const m = new RegExp(`^\\s*\\[\\d+\\]\\s*${GZ}(.*?)起运年[:：]\\s*(\\d{4})`).exec(l)
      return m ? [{ ...pillarBody(m[1], m[2]), startYear: Number(m[3]) }] : []
    }), '大运')
  }, [], false)

  return {
    data: {
      birth: parseStamp(head['出生时间']),
      gender: head['性别'] === '男' ? 'male' : head['性别'] === '女' ? 'female' : undefined,
      lng: ll?.lng,
      lat: ll?.lat,
      solarTime: parseStamp(head['真太阳时修正']),
      pillars,
      qiyun,
      dayun,
    },
    issues,
  }
}
