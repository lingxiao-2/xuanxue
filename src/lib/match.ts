/** 合盘 / 速配：只看两人八字（日干、日支、年支）和各自的喜忌 */
import { BRANCHES, ELEMENTS, mod, STEM_ELEMENT, STEMS, type Element } from './ganzhi'
import { chartsOf } from './fortune'
import type { Profile } from './profile'
import { isChong, isHai, isXing, liuhe, SANHE, STEM_HE } from './relations'

export const ANIMALS = '鼠牛虎兔龙蛇马羊猴鸡狗猪'

export interface MatchPoint { score: number; text: string }
export interface MatchResult {
  a: Profile
  b: Profile
  score: number
  label: string
  points: MatchPoint[]
  /** a 日主 → b 日主的五行关系 */
  flow: 'same' | 'a-gen-b' | 'b-gen-a' | 'a-ctrl-b' | 'b-ctrl-a'
}

const ei = (e: Element) => ELEMENTS.indexOf(e)
const gen = (a: Element, b: Element) => mod(ei(b) - ei(a), 5) === 1
const ctrl = (a: Element, b: Element) => mod(ei(b) - ei(a), 5) === 2

export function flowOf(ea: Element, eb: Element): MatchResult['flow'] {
  if (ea === eb) return 'same'
  if (gen(ea, eb)) return 'a-gen-b'
  if (gen(eb, ea)) return 'b-gen-a'
  if (ctrl(ea, eb)) return 'a-ctrl-b'
  return 'b-ctrl-a'
}

const halfSanhe = (x: number, y: number) => x !== y && SANHE.find((s) => s.members.includes(x) && s.members.includes(y))

export function match(a: Profile, b: Profile): MatchResult {
  const A = chartsOf(a).bazi
  const B = chartsOf(b).bazi
  const na = a.name
  const nb = b.name
  const sa = A.dayStem
  const sb = B.dayStem
  const ea = STEM_ELEMENT[sa]
  const eb = STEM_ELEMENT[sb]
  const da = A.branches[2]
  const db = B.branches[2]
  const ya = A.branches[0]
  const yb = B.branches[0]
  const pts: MatchPoint[] = []

  // 日干
  const flow = flowOf(ea, eb)
  if (STEM_HE(sa, sb)) pts.push({ score: 2, text: `日干${STEMS[sa]}${STEMS[sb]}相合，天生容易互相吸引、处得来` })
  else if (flow === 'same') pts.push({ score: 1, text: `日主同为${ea}，想法相近，像朋友一样平等` })
  else if (flow === 'a-gen-b') pts.push({ score: 1, text: `${na}的${ea}生${nb}的${eb}，${na}更愿意照顾、付出` })
  else if (flow === 'b-gen-a') pts.push({ score: 1, text: `${nb}的${eb}生${na}的${ea}，${nb}更愿意照顾、付出` })
  else if (flow === 'a-ctrl-b') pts.push({ score: -1, text: `${na}的${ea}克${nb}的${eb}，${na}容易管得多，${nb}会觉得有压力` })
  else pts.push({ score: -1, text: `${nb}的${eb}克${na}的${ea}，${nb}容易管得多，${na}会觉得有压力` })

  // 日支（夫妻宫 / 贴身相处）
  const he = liuhe(da, db)
  if (he) pts.push({ score: 2, text: `日支${BRANCHES[da]}${BRANCHES[db]}六合，日常相处默契` })
  else if (isChong(da, db)) pts.push({ score: -2, text: `日支${BRANCHES[da]}${BRANCHES[db]}相冲，生活习惯差别大，近距离容易起摩擦` })
  else if (halfSanhe(da, db)) pts.push({ score: 1, text: `日支${BRANCHES[da]}${BRANCHES[db]}半合，做事能凑到一块` })
  else if (isHai(da, db)) pts.push({ score: -1, text: `日支${BRANCHES[da]}${BRANCHES[db]}相害，容易有误会，话要说明白` })
  else if (da !== db && isXing(da, db)) pts.push({ score: -1, text: `日支${BRANCHES[da]}${BRANCHES[db]}相刑，偶尔会互相较劲` })
  else if (da === db) pts.push({ score: isXing(da, db) ? -1 : 0, text: isXing(da, db) ? `日支同为${BRANCHES[da]}（自刑），太像了反而容易一起钻牛角尖` : `日支同为${BRANCHES[da]}，节奏差不多` })

  // 年支（生肖）
  if (liuhe(ya, yb)) pts.push({ score: 1, text: `生肖${ANIMALS[ya]}和${ANIMALS[yb]}六合` })
  else if (halfSanhe(ya, yb)) pts.push({ score: 1, text: `生肖${ANIMALS[ya]}和${ANIMALS[yb]}三合` })
  else if (isChong(ya, yb)) pts.push({ score: -1, text: `生肖${ANIMALS[ya]}和${ANIMALS[yb]}相冲` })

  // 喜忌互补
  const check = (p: Profile, other: Profile, oe: Element) => {
    if (p.xi.includes(oe)) pts.push({ score: 1, text: `${other.name}的日主${oe}正是${p.name}的喜用，${p.name}跟${other.name}在一起会觉得舒服` })
    else if (p.ji.includes(oe)) pts.push({ score: -1, text: `${other.name}的日主${oe}是${p.name}的忌神，${p.name}相处久了会有点累` })
  }
  check(a, b, eb)
  check(b, a, ea)

  const sum = pts.reduce((s, p) => s + p.score, 0)
  const score = Math.max(20, Math.min(98, 62 + sum * 7))
  const label = score >= 85 ? '很合拍' : score >= 70 ? '合得来' : score >= 55 ? '要磨合' : '差异大'
  return { a, b, score, label, points: pts, flow }
}

export function dayMasterElement(p: Profile): Element {
  return STEM_ELEMENT[chartsOf(p).bazi.dayStem]
}

export function yearAnimal(p: Profile) {
  return ANIMALS[chartsOf(p).bazi.branches[0]]
}
