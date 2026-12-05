/**
 * 越用越准：用「对答案」的记录，看每条规律在你身上灵不灵
 * - verdict：准 1 / 一半 0.5 / 不准 0
 * - dir：不准或一半时，实际比说的「更好」+1 /「更差」−1
 * 某条规律出现过的日子里，你一再说「其实更好/更差」，以后碰到它就把星级往那边调一级
 */
import type { DayFortune } from './fortune'

const STEM_RE = /^[甲乙丙丁戊己庚辛壬癸]{2}合$/
const BR_RE = /^[子丑寅卯辰巳午未申酉戌亥]{2}合$/

/** 一天身上有哪些规律（只取能对上号的，名字直接给人看） */
export function featuresOf(o: DayFortune): string[] {
  const f = new Set<string>(['整体'])
  if (o.tags[0]) f.add(`日干${o.tags[0]}`)
  for (const t of o.tags.slice(1)) {
    if (t.includes('冲')) f.add('冲日')
    else if (t.endsWith('半合')) f.add('半合')
    else if (STEM_RE.test(t)) f.add('天干合')
    else if (BR_RE.test(t)) f.add('六合')
    else if (t.endsWith('害')) f.add('相害')
    else if (t.endsWith('破')) f.add('相破')
    else if (t.endsWith('刑')) f.add('相刑')
    else if (t.endsWith('局')) f.add('三合局')
    else if (['禄', '羊刃', '长生'].includes(t)) f.add(t)
  }
  const z = o.ziwei
  if (z?.liuRiNatal) f.add(`流日走${z.liuRiNatal.name.replace(/宫$/, '')}宫`)
  for (const h of z?.hua ?? []) if ((h.kind === '化禄' || h.kind === '化忌') && h.palace) f.add(`${h.kind}入${h.palace.name.replace(/宫$/, '')}宫`)
  return [...f]
}

export interface RuleStat { key: string; n: number; acc: number; dirN: number; lean: number }
export interface Calib { days: number; stats: Map<string, RuleStat> }

export function calibrate(days: { o: DayFortune; v: number; dir?: number }[]): Calib {
  const stats = new Map<string, RuleStat>()
  for (const { o, v, dir } of days) {
    for (const k of featuresOf(o)) {
      const s = stats.get(k) ?? { key: k, n: 0, acc: 0, dirN: 0, lean: 0 }
      s.n++; s.acc += v
      if (dir === 1 || dir === -1) { s.dirN++; s.lean += dir }
      stats.set(k, s)
    }
  }
  return { days: days.length, stats }
}

/** 这条规律在你身上往哪边偏：−1～1，次数少时往 0 收 */
const leanOf = (s: RuleStat) => (s.dirN >= 3 ? s.lean / (s.dirN + 2) : 0)
/** 准确率（加了先验，少量数据不会一下子 0% 或 100%） */
export const accOf = (s: RuleStat) => (s.acc + 1) / (s.n + 2)

export function adjustOf(o: DayFortune, c: Calib): { adj: -1 | 0 | 1; why: string[] } {
  let sum = 0
  const leans: [string, number][] = []
  for (const k of featuresOf(o)) {
    const s = c.stats.get(k)
    if (!s) continue
    const l = leanOf(s)
    sum += l
    if (Math.abs(l) >= 0.2) leans.push([k, l])
  }
  const adj = sum >= 0.6 ? 1 : sum <= -0.6 ? -1 : 0
  const why = leans
    .filter(([, l]) => Math.sign(l) === adj)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .map(([k, l]) => (k === '整体' ? `你总体常说实际${l > 0 ? '更好' : '更差'}` : `「${k}」的日子你常说实际${l > 0 ? '更好' : '更差'}`))
  return { adj, why }
}

export function adjustedStars(o: DayFortune, c: Calib): 1 | 2 | 3 | 4 | 5 {
  return Math.min(5, Math.max(1, o.stars + adjustOf(o, c).adj)) as 1 | 2 | 3 | 4 | 5
}

/** 对你最灵 / 最不灵的规律（至少出现 3 次，不含「整体」） */
export function topRules(c: Calib, k = 3) {
  const list = [...c.stats.values()].filter((s) => s.n >= 3 && s.key !== '整体')
  const sorted = list.sort((a, b) => accOf(b) - accOf(a) || b.n - a.n)
  return { best: sorted.slice(0, k), worst: sorted.length > k ? sorted.slice(-k).reverse().filter((s) => !sorted.slice(0, k).includes(s)) : [] }
}
