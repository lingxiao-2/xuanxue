/** 周运 / 月运 / 年运：都从命盘直接推，不编额外的话 */
import lunar from 'lunar-javascript'
import { currentDaYun } from './bazi'
import { chartsOf, dayFortune } from './fortune'
import { BRANCHES, branchIndex, mod, stemIndex } from './ganzhi'
import { dayKey } from './log'
import { currentDasha } from './parsers/vedic'
import type { Profile } from './profile'
import { STAR_LABEL, starsFromScore } from './scoring'
import { PLANET_THEME } from './timeline'
import { findStar, HUA_NAMES, PALACE_NAMES, SIHUA } from './ziwei'

export const lordName = (s: string) => s.replace('北交点', '罗睺').replace('南交点', '计都')
const theme = (lord: string) => PLANET_THEME[lord] ?? PLANET_THEME[lordName(lord)] ?? ''

/** 用流年/流月干支查评分表：和每日星级同一张表 */
function pillarScore(p: Profile, gz: string) {
  const { table } = chartsOf(p)
  const st = table.stems[stemIndex(gz[0])]
  const br = table.branches[branchIndex(gz[1])]
  const stars = starsFromScore(st.score + br.score)
  return { st, br, stars, label: STAR_LABEL[stars], score: st.score + br.score }
}

/* ── 下周预言：未来 7 天每天一句 ── */

export interface DayLine { date: string; gz: string; stars: number; label: string; line: string }

export function weekAhead(p: Profile, from: Date): DayLine[] {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12)
    const f = dayFortune(p, d)
    return { date: dayKey(d), gz: f.pillar.text, stars: f.stars, label: f.starLabel, line: `${f.summary.replace(/。$/, '')}。宜${f.yi}，忌${f.ji}。` }
  })
}

/* ── 每月：八字流月干支 + 印占子限 ── */

export interface MonthLine { month: number; gz: string; stars: number; label: string; line: string; dasha?: string; jie: string }

export function monthLines(p: Profile, year: number): MonthLine[] {
  const vedic = p.charts.vedic && !p.baziZiweiOnly ? p.charts.vedic : undefined
  return Array.from({ length: 12 }, (_, i) => {
    // 每月 15 号一定已过了这个月的「节」，取它的月柱
    const l = lunar.Solar.fromYmd(year, i + 1, 15).getLunar()
    const gz = l.getMonthInGanZhiExact()
    const jie = l.getPrevJie(true)
    const jieName = jie.getName()
    const jieDay = jie.getSolar().toYmd()
    const s = pillarScore(p, gz)
    const mid = `${year}-${String(i + 1).padStart(2, '0')}-15`
    const sub = vedic ? currentDasha(vedic, mid).sub : undefined
    return {
      month: i + 1,
      gz,
      stars: s.stars,
      label: s.label,
      line: `${s.st.text}；${s.br.text}。`,
      dasha: sub ? `${lordName(sub.lord)}子限，偏${theme(sub.lord)}` : undefined,
      jie: jieName && jieDay ? `${jieName} ${Number(jieDay.slice(5, 7))}.${Number(jieDay.slice(8))} 起` : '',
    }
  })
}

/* ── 流年：未来十年 ── */

export interface YearLine {
  year: number
  gz: string
  stars: number
  label: string
  bazi: string
  dayun?: string
  ziwei?: { palace: string; stars: string; hua: { kind: string; star: string; palace?: string }[]; line: string }
}

export const yearGz = (y: number) => lunar.Solar.fromYmd(y, 7, 1).getLunar().getYearInGanZhiExact()

export function yearLines(p: Profile, from: number, n = 10): YearLine[] {
  const { bazi } = chartsOf(p)
  const zw = p.ziwei
  return Array.from({ length: n }, (_, i) => {
    const y = from + i
    const gz = yearGz(y)
    const s = pillarScore(p, gz)
    const dy = currentDaYun(bazi, y)
    let ziwei: YearLine['ziwei']
    if (zw) {
      const yb = branchIndex(gz[1])
      const natal = zw.palaces.find((x) => x.branch === yb)
      const hua = SIHUA[gz[0]].map((star, k) => ({ kind: HUA_NAMES[k], star, palace: findStar(zw, star)?.name }))
      const lu = hua[0].palace
      const ji = hua[3].palace
      const parts = [`流年命宫走到本命${natal?.name ?? BRANCHES[yb]}${natal?.majorStars.length ? `（${natal.majorStars.join('')}）` : ''}`]
      if (lu) parts.push(`${hua[0].star}化禄进${lu}，好处在${lu === '命宫' ? '自己身上' : `${lu}的事`}`)
      if (ji) parts.push(`${hua[3].star}化忌进${ji}，${ji === '命宫' ? '自己容易累、想不开' : `${ji}的事要多留心`}`)
      ziwei = { palace: natal?.name ?? '', stars: natal?.majorStars.join('') ?? '', hua, line: parts.join('；') + '。' }
    }
    return {
      year: y,
      gz,
      stars: s.stars,
      label: s.label,
      bazi: `${s.st.shishen}年：${s.st.text}；${s.br.text}。`,
      dayun: dy ? `${dy.ganzhi}大运（${dy.startYear}–${dy.endYear}）` : undefined,
      ziwei,
    }
  })
}

/** 流年命宫相对位置的宫名（以流年命宫为「命」） */
export const relPalace = (liu: number, branch: number) => PALACE_NAMES[mod(liu - branch, 12)]
