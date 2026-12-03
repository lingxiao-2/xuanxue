/** 把八字评分、紫微流日、吉时组合成某一天的运势 */
import { paipan, type BaziChart } from './bazi'
import { dayEvents } from './events'
import { BRANCHES, dayPillar, HOUR_RANGES, mod, STEM_ELEMENT } from './ganzhi'
import { dayLuck, type DayLuck } from './lucky'
import type { Profile } from './profile'
import { buildScoreTable, STAR_LABEL, starsFromScore, type ScoreTable } from './scoring'
import { liuRi, type LiuRiResult } from './ziwei'

export interface HourMark { branch: number; range: string; kind: 'good' | 'caution' }

export interface DayFortune {
  pillar: ReturnType<typeof dayPillar>
  stemScore: number
  branchScore: number
  total: number
  stars: 1 | 2 | 3 | 4 | 5
  starLabel: string
  summary: string
  yi: string
  ji: string
  tags: string[]
  hours: HourMark[]
  ziwei?: LiuRiResult
  events: string[]
  luck: DayLuck
}

/** 吉时：按地支分排序，去掉冲日支的时辰，取最高两个；冲日支的标「留心」 */
export function luckyHours(table: ScoreTable, dayBranch: number): HourMark[] {
  const clash = mod(dayBranch + 6, 12)
  const good = BRANCHES.map((_, i) => i)
    .filter((i) => i !== clash)
    .sort((a, b) => table.branches[b].score - table.branches[a].score || a - b)
    .slice(0, 2)
    .sort((a, b) => a - b)
  return [
    ...good.map((b) => ({ branch: b, range: HOUR_RANGES[b], kind: 'good' as const })),
    { branch: clash, range: HOUR_RANGES[clash], kind: 'caution' as const },
  ]
}

const cache = new WeakMap<Profile, { bazi: BaziChart; table: ScoreTable; key: string }>()

export function chartsOf(p: Profile) {
  const key = JSON.stringify([p.birth, p.xi, p.ji])
  const hit = cache.get(p)
  if (hit && hit.key === key) return hit
  const bazi = paipan(p.birth)
  const table = buildScoreTable({ dayStem: bazi.dayStem, branches: bazi.branches, xi: p.xi, ji: p.ji })
  const v = { bazi, table, key }
  cache.set(p, v)
  return v
}

/** 只要星级时用这个，省掉流日命宫等计算 */
export function dayStars(p: Profile, d: Date) {
  const { table } = chartsOf(p)
  const pillar = dayPillar(d)
  return starsFromScore(table.stems[pillar.stem].score + table.branches[pillar.branch].score)
}

export function dayFortune(p: Profile, d: Date): DayFortune {
  const { bazi, table } = chartsOf(p)
  const pillar = dayPillar(d)
  const s = table.stems[pillar.stem]
  const b = table.branches[pillar.branch]
  const total = s.score + b.score
  const stars = starsFromScore(total)
  let zw: LiuRiResult | undefined
  if (p.ziwei) {
    // 斗君用档案里的农历生月和生时自动算
    const chart = { ...p.ziwei, birthLunarMonth: bazi.lunarMonth, birthHourBranch: bazi.hourBranch }
    zw = liuRi(chart, d, pillar.stem)
  }
  return {
    pillar,
    stemScore: s.score,
    branchScore: b.score,
    total,
    stars,
    starLabel: STAR_LABEL[stars],
    summary: `${s.text}；${b.text}。`,
    yi: `${s.yi}，${b.yi}`,
    ji: `${s.ji}，${b.ji}`,
    tags: [...s.tags, ...b.tags],
    hours: luckyHours(table, pillar.branch),
    ziwei: zw,
    events: dayEvents(s, b, zw),
    luck: dayLuck(p.xi, p.ji, pillar.stem, pillar.branch, STEM_ELEMENT[bazi.dayStem]),
  }
}
