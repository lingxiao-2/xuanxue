/**
 * 人生 K 线
 *
 * 每一年先算一个 0–100 的「运势值」，再按日历每 5 年一根蜡烛：
 *   开 = 这 5 年第一年的值，收 = 最后一年的值，高 / 低 = 5 年里最高 / 最低。
 *   收 ≥ 开 画红（涨），收 < 开 画绿（跌）。
 *
 * 年运势值 = 50 + 50 × 加权平均(各项分)，每项分都在 −1 … +1：
 *
 * ① 八字大运喜忌（默认权重 35）
 *    大运天干五行为喜 +1、为忌 −1、其余 0；地支同理。
 *    一步大运十年，前五年天干占 0.7、地支 0.3；后五年反过来（「天干管前五年，地支管后五年」）。
 *    起运前（童限）这一项不算。
 *
 * ② 紫微大限四化（默认权重 25）
 *    取这一年虚岁所在的大限，用大限宫干起四化，看四化星在本命盘落在哪一宫：
 *    落进大限命宫的三方四正（大限命宫、对宫、两个三合宫）时，
 *    化禄 +1、化权 +0.5、化科 +0.5、化忌 −1；
 *    化禄正落大限命宫再 +0.5，化忌正落大限命宫再 −0.5。合计 ÷ 2，限制在 −1 … +1。
 *    没导入带大限的紫微盘时这一项不算。
 *
 * ③ 印占大运主星吉凶（默认权重 25）
 *    取这一年 7 月 1 日所在的主限、子限。行星分 = 本性 + 落宫：
 *      本性：木星、金星 +1；水星、月亮 +0.5；太阳 0；火星、计都 −0.5；土星、罗睺 −1
 *      落宫：1、4、5、7、9、10 宫 +0.5；6、8、12 宫 −0.5；其余 0
 *    限制在 −1 … +1；这一项 = 主限 0.7 + 子限 0.3。
 *    没导入印占、或档案设了「只看八字紫微」时不算。
 *
 * ④ 八字流年（默认权重 15）
 *    流年干支在「今日评分表」里的天干分 + 地支分（各 −2 … +2），÷ 4。
 *    让同一步大运里的年份也有起伏。
 *
 * 缺哪一项就不算哪一项，剩下的权重按比例放大。
 */
import { currentDaYun } from './bazi'
import { chartsOf } from './fortune'
import { BRANCH_ELEMENT, branchIndex, mod, STEM_ELEMENT, stemIndex, type Element } from './ganzhi'
import { lordName, yearGz } from './forecast'
import { currentDasha, VEDIC_PLANET_CN, type VedicChart } from './parsers/vedic'
import type { Profile } from './profile'
import type { KWeights } from './store'
export type { KWeights }
import { findStar, SIHUA } from './ziwei'

export const DEFAULT_WEIGHTS: KWeights = { bazi: 35, zwds: 25, vedic: 25, year: 15 }
export const WEIGHT_LABEL: Record<keyof KWeights, string> = { bazi: '八字大运', zwds: '紫微大限', vedic: '印占大运', year: '八字流年' }

const clamp1 = (n: number) => Math.max(-1, Math.min(1, n))
const elV = (e: Element, p: Profile) => (p.xi.includes(e) ? 1 : p.ji.includes(e) ? -1 : 0)

export interface Part { v: number; note: string }

export function baziPart(p: Profile, y: number): Part | null {
  const d = currentDaYun(chartsOf(p).bazi, y)
  if (!d) return null
  const s = elV(STEM_ELEMENT[stemIndex(d.ganzhi[0])], p)
  const b = elV(BRANCH_ELEMENT[branchIndex(d.ganzhi[1])], p)
  const first = y - d.startYear < 5
  const ws = first ? 0.7 : 0.3
  return { v: ws * s + (1 - ws) * b, note: `${d.ganzhi}大运${first ? '前' : '后'}五年` }
}

export function zwdsPart(p: Profile, y: number): Part | null {
  const chart = p.ziwei
  const dx = chart?.daxian
  if (!chart || !dx?.length) return null
  const by = Number(p.birth.date.slice(0, 4))
  const age = y - by + 1
  const d = dx.find((x) => (x.startYear !== undefined ? y >= x.startYear && y < x.startYear + (x.ageTo - x.ageFrom + 1) : age >= x.ageFrom && age <= x.ageTo))
  if (!d) return null
  const b = d.branch ?? chart.palaces.find((x) => x.ganzhi === d.ganzhi)?.branch ?? branchIndex(d.ganzhi[1])
  const sanfang = [b, mod(b + 4, 12), mod(b + 6, 12), mod(b + 8, 12)]
  const pts = [1, 0.5, 0.5, -1]
  let sum = 0
  const hits: string[] = []
  SIHUA[d.ganzhi[0]].forEach((star, k) => {
    const pal = findStar(chart, star)
    if (!pal || !sanfang.includes(pal.branch)) return
    sum += pts[k]
    if (pal.branch === b && k === 0) sum += 0.5
    if (pal.branch === b && k === 3) sum -= 0.5
    hits.push(`${'禄权科忌'[k]}入${pal.name}`)
  })
  return { v: clamp1(sum / 2), note: `${d.ganzhi}大限${hits.length ? '，' + hits.join('、') : '，四化不进三方'}` }
}

const NATURE: Record<string, number> = { 木星: 1, 金星: 1, 水星: 0.5, 月亮: 0.5, 太阳: 0, 火星: -0.5, 计都: -0.5, 土星: -1, 罗睺: -1 }
const GOOD_HOUSE = [1, 4, 5, 7, 9, 10]
const BAD_HOUSE = [6, 8, 12]

export function planetScore(v: VedicChart, lord: string) {
  const name = lordName(lord)
  const pl = v.planets.find((x) => (VEDIC_PLANET_CN[x.name] ?? x.name) === name)
  const h = pl?.house ?? 0
  return clamp1((NATURE[name] ?? 0) + (GOOD_HOUSE.includes(h) ? 0.5 : BAD_HOUSE.includes(h) ? -0.5 : 0))
}

export function vedicPart(p: Profile, y: number): Part | null {
  const v = p.charts.vedic
  if (!v || p.baziZiweiOnly) return null
  const { main, sub } = currentDasha(v, `${y}-07-01`)
  if (!main) return null
  const m = planetScore(v, main.lord)
  const s = sub ? planetScore(v, sub.lord) : m
  return { v: 0.7 * m + 0.3 * s, note: `${lordName(main.lord)}主限${sub ? ` · ${lordName(sub.lord)}子限` : ''}` }
}

export function yearPart(p: Profile, y: number): Part {
  const { table } = chartsOf(p)
  const gz = yearGz(y)
  return { v: (table.stems[stemIndex(gz[0])].score + table.branches[branchIndex(gz[1])].score) / 4, note: `${gz}年` }
}

export interface YearScore { year: number; value: number; parts: Partial<Record<keyof KWeights, Part>> }

export function yearScore(p: Profile, y: number, w: KWeights = DEFAULT_WEIGHTS): YearScore {
  const parts: YearScore['parts'] = {}
  const b = baziPart(p, y)
  if (b) parts.bazi = b
  const z = zwdsPart(p, y)
  if (z) parts.zwds = z
  const v = vedicPart(p, y)
  if (v) parts.vedic = v
  parts.year = yearPart(p, y)
  let num = 0
  let den = 0
  for (const k of Object.keys(parts) as (keyof KWeights)[]) {
    num += w[k] * parts[k]!.v
    den += w[k]
  }
  return { year: y, value: Math.round(50 + 50 * (den ? num / den : 0)), parts }
}

export interface Candle {
  from: number
  to: number
  open: number
  close: number
  high: number
  low: number
  years: YearScore[]
}

/** 按日历每 5 年一根（2005–2009、2010–2014…），从出生那年到 untilAge 岁 */
export function candles(p: Profile, w: KWeights = DEFAULT_WEIGHTS, untilAge = 80): Candle[] {
  const by = Number(p.birth.date.slice(0, 4))
  const end = by + untilAge
  const out: Candle[] = []
  for (let s = Math.floor(by / 5) * 5; s <= end; s += 5) {
    const years: YearScore[] = []
    for (let y = Math.max(s, by); y < s + 5 && y <= end; y++) years.push(yearScore(p, y, w))
    const vals = years.map((x) => x.value)
    out.push({ from: years[0].year, to: years[years.length - 1].year, open: vals[0], close: vals[vals.length - 1], high: Math.max(...vals), low: Math.min(...vals), years })
  }
  return out
}

/** 一根蜡烛里各项的平均分（−1 … +1），给读数用 */
export function candleParts(c: Candle) {
  const keys: (keyof KWeights)[] = ['bazi', 'zwds', 'vedic', 'year']
  return keys.flatMap((k) => {
    const xs = c.years.map((y) => y.parts[k]).filter((x): x is Part => !!x)
    if (!xs.length) return []
    const notes = [...new Set(xs.map((x) => x.note))]
    return [{ key: k, avg: xs.reduce((t, x) => t + x.v, 0) / xs.length, notes }]
  })
}
