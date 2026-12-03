/** 地支关系 + 十神。全部用序号（子=0，甲=0）。 */
import { BRANCHES, mod, STEM_ELEMENT, ELEMENTS, type Element } from './ganzhi'

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`)
const pairs = (list: [string, string][]) => new Set(list.map(([a, b]) => pairKey(BRANCHES.indexOf(a as never), BRANCHES.indexOf(b as never))))

/** 六合及合化五行 */
const LIUHE: [string, string, Element][] = [
  ['子', '丑', '土'], ['寅', '亥', '木'], ['卯', '戌', '火'], ['辰', '酉', '金'], ['巳', '申', '水'], ['午', '未', '火'],
]
const LIUHE_MAP = new Map(LIUHE.map(([a, b, e]) => [pairKey(BRANCHES.indexOf(a as never), BRANCHES.indexOf(b as never)), e]))
const HAI = pairs([['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']])
const PO = pairs([['子', '酉'], ['丑', '辰'], ['寅', '亥'], ['卯', '午'], ['巳', '申'], ['未', '戌']])
/** 刑：寅巳申、丑戌未 三刑（两两相刑），子卯 无礼之刑 */
const XING = pairs([['寅', '巳'], ['巳', '申'], ['申', '寅'], ['丑', '戌'], ['戌', '未'], ['未', '丑'], ['子', '卯']])
const ZIXING = new Set([4, 6, 9, 11]) // 辰午酉亥
/** 三合局 */
export const SANHE: { members: number[]; element: Element; name: string }[] = [
  { members: [8, 0, 4], element: '水', name: '申子辰水局' },
  { members: [11, 3, 7], element: '木', name: '亥卯未木局' },
  { members: [2, 6, 10], element: '火', name: '寅午戌火局' },
  { members: [5, 9, 1], element: '金', name: '巳酉丑金局' },
]

export const isChong = (a: number, b: number) => mod(a - b, 12) === 6
export const liuhe = (a: number, b: number) => LIUHE_MAP.get(pairKey(a, b)) ?? null
export const isHai = (a: number, b: number) => HAI.has(pairKey(a, b))
export const isPo = (a: number, b: number) => PO.has(pairKey(a, b))
export const isXing = (a: number, b: number) => (a === b ? ZIXING.has(a) : XING.has(pairKey(a, b)))
export const isZiXing = (a: number, b: number) => a === b && ZIXING.has(a)

/** 天干五合 */
export const STEM_HE = (a: number, b: number) => mod(a - b, 10) === 5

/** 日干之禄 */
export const LU = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0]
/** 阳干羊刃（帝旺） */
export const YANGREN: (number | null)[] = [3, null, 6, null, 6, null, 9, null, 0, null]
/** 阳干长生 */
export const CHANGSHENG: (number | null)[] = [11, null, 2, null, 2, null, 5, null, 8, null]

export const SHISHEN = ['比肩', '劫财', '食神', '伤官', '偏财', '正财', '七杀', '正官', '偏印', '正印'] as const
export type ShiShen = (typeof SHISHEN)[number]

const elIdx = (e: Element) => ELEMENTS.indexOf(e)

/** 以 day 为日主，other 天干的十神 */
export function shishen(day: number, other: number): ShiShen {
  const rel = mod(elIdx(STEM_ELEMENT[other]) - elIdx(STEM_ELEMENT[day]), 5)
  const same = day % 2 === other % 2
  return SHISHEN[rel * 2 + (same ? 0 : 1)]
}

/** 十神对应的五行 */
export function shishenElement(day: number, s: ShiShen): Element {
  const rel = Math.floor(SHISHEN.indexOf(s) / 2)
  return ELEMENTS[mod(elIdx(STEM_ELEMENT[day]) + rel, 5)]
}
