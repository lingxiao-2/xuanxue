/**
 * 今日页的推算（只给本人用）：
 * 星级 = 天干分 + 地支分 + 紫微流日分（日干化禄落流日命宫 +1，化忌落流日命宫 −1）。
 * 紫微流日：斗君 = 流年支 − (生月 − 1) + 生时，流月 = 斗君 + 农历月 − 1，流日 = 流月 + 农历日 − 1；
 * 日干四化看本命盘里那颗星落在哪一宫。
 */
import { BR, HUA, HUA_OVERRIDE, huaInPalace, PAL, ST } from '../data/today-text'
import { BRANCHES, dayPillar, HOUR_RANGES, mod, STEMS } from './ganzhi'
import { findStar, liuPalaces, SIHUA, type ZiweiChart } from './ziwei'

export const STAR_LABEL = ['', '需小心', '要留心', '平稳', '顺', '大吉']
const LEAD = ['', '今天是需要小心的一天，', '今天要多留心，', '今天整体平稳，', '今天整体是顺的，', '今天是大吉的一天，']

export interface HuaHit { kind: string; star: string; branch: number | null }

export function dayCalc(chart: ZiweiChart | undefined, d: Date) {
  const p = dayPillar(d)
  const lp = liuPalaces(d, chart?.birthLunarMonth ?? 2, chart?.birthHourBranch ?? 4)
  const hua: HuaHit[] | null = chart
    ? SIHUA[STEMS[p.stem]].map((star, j) => ({ kind: HUA[j][0], star, branch: findStar(chart, star)?.branch ?? null }))
    : null
  let zs = 0
  if (hua) hua.forEach((h, j) => { if (h.branch === lp.liuRi) zs += j === 0 ? 1 : j === 3 ? -1 : 0 })
  const sc = ST[p.stem].s + BR[p.branch].s + zs
  const stars = sc >= 3 ? 5 : sc >= 1 ? 4 : sc === 0 ? 3 : sc >= -2 ? 2 : 1
  return { pillar: p, lunar: lp.lunar, liuRi: lp.liuRi, liuYue: lp.liuYue, hua, sc, stars }
}

export type DayCalc = ReturnType<typeof dayCalc>

export function dayReading(f: DayCalc) {
  const S = ST[f.pillar.stem]
  const B = BR[f.pillar.branch]
  const hua = f.hua
  /** 某宫被四化 / 流日命宫碰到的分 */
  const hp = (b: number) => {
    if (!hua) return 0
    let v = 0
    hua.forEach((h, j) => { if (h.branch === b) v += HUA[j][2] })
    if (f.liuRi === b) v += 0.5
    return v
  }
  const bias = f.sc > 0 ? 0.5 : f.sc < 0 ? -0.5 : 0
  const s = f.pillar.stem
  const cats = ([['感情', 9], ['学业', 3], ['财运', 7], ['身体', 6], ['人际', 4]] as const).map(([n, b]) => {
    const v = 3 + bias + hp(b) + (n === '财运' && (s === 2 || s === 3 || s === 9) ? -0.5 : 0) + (n === '学业' && (s === 6 || s === 7) ? 0.5 : 0) + (n === '身体' ? B.s * 0.25 : 0)
    return { name: n, value: Math.round(Math.max(1, Math.min(5, v)) * 2) / 2 }
  })

  const events = [...B.ev]
  if (hua) {
    const lu = hua[0]
    const ji = hua[3]
    if (lu.branch !== null) events.push(`紫微看：${PAL[lu.branch].t}上会有一点好事（${lu.star}化禄）`)
    if (ji.branch !== null) events.push(`紫微看：${PAL[ji.branch].t}上容易有小状况（${ji.star}化忌），留个心`)
  }

  const hx = (b: number) => (hua ? huaInPalace(hua.flatMap((h, j) => (h.branch === b ? [j] : [])), PAL[b]) : '')
  const detail: [string, string][] = [
    ['感情', S.love + hx(9)],
    ['学业和做事', S.work + hx(3)],
    ['钱', S.money + hx(7)],
    ['身体', B.body + hx(6)],
    ['人际', (B.s > 0 ? '人缘不错，愿意帮你的人多。' : B.s < 0 ? '人际上容易有小摩擦，别太较真。' : '人际平平，按平常的节奏来。') + hx(4) + hx(10)],
  ]

  const clash = mod(f.pillar.branch + 6, 12)
  const good = [...Array(12).keys()].filter((h) => h !== clash && h >= 3).sort((a, b) => BR[b].s - BR[a].s).slice(0, 3).sort((a, b) => a - b)
  const hours = [
    ...good.map((h) => ({ branch: BRANCHES[h], range: HOUR_RANGES[h], good: true })),
    { branch: BRANCHES[clash], range: HOUR_RANGES[clash], good: false },
  ]

  const i = f.pillar.idx
  const lucky = {
    color: ['黑', '白', '银', '深蓝'][i % 4],
    number: [1, 6, 4, 9][i % 4],
    direction: ['北', '西', '西北', '北'][i % 4],
    attitude: f.stars >= 4 ? '适合主动出击' : f.stars === 3 ? '按部就班就好' : '今天宜守不宜攻',
  }

  const zw = hua
    ? {
        palace: PAL[f.liuRi],
        branch: BRANCHES[f.liuRi],
        hua: hua.map((h, j) => ({ ...h, palace: h.branch === null ? null : PAL[h.branch].n, text: h.branch === null ? '盘中未见此星。' : HUA_OVERRIDE[PAL[h.branch].n]?.[j] ?? HUA[j][1](PAL[h.branch].t) })),
      }
    : null

  return {
    starLabel: STAR_LABEL[f.stars],
    lead: LEAD[f.stars] + S.d.replace(/。$/, '') + '。' + B.d,
    cats,
    events,
    detail,
    zw,
    yi: [...S.yi, B.yi],
    ji: [...S.ji, B.ji],
    hours,
    lucky,
  }
}
