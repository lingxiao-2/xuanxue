/** 幸运色 / 方位 / 数字 + 穿搭建议：全部按档案的喜用神五行推 */
import { BRANCH_ELEMENT, ELEMENTS, mod, STEM_ELEMENT, type Element } from './ganzhi'

export const ELEMENT_LUCK: Record<Element, { colors: string[]; direction: string; numbers: number[] }> = {
  木: { colors: ['绿', '青'], direction: '东', numbers: [3, 8] },
  火: { colors: ['红', '紫'], direction: '南', numbers: [2, 7] },
  土: { colors: ['黄', '咖啡'], direction: '中（本地）', numbers: [5, 0] },
  金: { colors: ['白', '银'], direction: '西', numbers: [4, 9] },
  水: { colors: ['黑', '深蓝'], direction: '北', numbers: [1, 6] },
}

const idx = (e: Element) => ELEMENTS.indexOf(e)
/** a 生 b */
const generates = (a: Element, b: Element) => mod(idx(b) - idx(a), 5) === 1
/** a 克 b */
const controls = (a: Element, b: Element) => mod(idx(b) - idx(a), 5) === 2

export interface DayLuck {
  /** 今天主推的喜用五行 */
  focus: Element
  colors: string[]
  directions: string[]
  numbers: number[]
  focusColor: string
  outfit: string
}

/** 喜用神没设时，按「日主同类 + 生我」兜底 */
export function luckyElements(xi: Element[], dayMaster?: Element): Element[] {
  if (xi.length) return xi
  if (!dayMaster) return ['金', '水']
  return [dayMaster, ELEMENTS[mod(idx(dayMaster) - 1, 5)]]
}

export function dayLuck(xi: Element[], ji: Element[], dayStem: number, dayBranch: number, dayMaster?: Element): DayLuck {
  const els = luckyElements(xi, dayMaster)
  const se = STEM_ELEMENT[dayStem]
  const be = BRANCH_ELEMENT[dayBranch]
  const bad = [se, be].filter((e) => ji.includes(e))
  // 今天有忌神：找能克它或泄它的喜用；否则顺着当天的喜用五行走
  let focus = els[0]
  if (bad.length) {
    focus = els.find((e) => bad.some((b) => controls(e, b))) ?? els.find((e) => bad.some((b) => generates(b, e))) ?? els[0]
  } else {
    focus = els.find((e) => e === be) ?? els.find((e) => e === se) ?? els[0]
  }
  // 展示时把今天主推的五行放前面
  const ordered = [focus, ...els.filter((e) => e !== focus)]
  const L = ELEMENT_LUCK
  const focusColor = L[focus].colors[0]
  const jiColors = [...new Set(bad.flatMap((b) => L[b].colors))]
  let outfit: string
  if (bad.length === 0) {
    const good = [...new Set([se, be].filter((e) => els.includes(e)))]
    outfit = `${good.length ? `今天${good.join('')}当令` : '今天五行平和'}，${ordered.flatMap((e) => L[e].colors).join('、')}这类基础色就够，配一件${L[ordered[1] ?? focus].colors[0]}色小东西更好。`
  } else {
    outfit = `今天${[...new Set(bad)].join('')}偏重，主色穿${focusColor}色压一压，${jiColors.length ? `少穿大面积的${jiColors.join('、')}色` : '颜色别太跳'}。`
  }
  return {
    focus,
    colors: ordered.flatMap((e) => L[e].colors),
    directions: ordered.map((e) => L[e].direction),
    numbers: ordered.flatMap((e) => L[e].numbers),
    focusColor,
    outfit,
  }
}
