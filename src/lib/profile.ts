import type { BirthInfo } from './bazi'
import type { Element } from './ganzhi'
import { defaultZiweiChart, type ZiweiChart } from './ziwei'

export interface Profile {
  id: string
  name: string
  isMe: boolean
  birth: BirthInfo
  place?: string
  xi: Element[]
  ji: Element[]
  /** 出生时间不准时只看八字和紫微 */
  baziZiweiOnly: boolean
  ziwei?: ZiweiChart
  /** 导入的西占 / 印占解析结果（解析模块完成后填充具体类型） */
  western?: unknown
  vedic?: unknown
  /** 导入的原始文本，方便以后重新解析 */
  raw: { ziwei?: string; western?: string; vedic?: string }
}

export const ME_ID = 'me'

export function defaultMe(): Profile {
  return {
    id: ME_ID,
    name: '我',
    isMe: true,
    birth: { date: '2006-03-04', time: '08:13', gender: 'female' },
    place: '山东新泰',
    xi: ['金', '水'],
    ji: ['火', '土'],
    baziZiweiOnly: false,
    ziwei: defaultZiweiChart(),
    raw: {},
  }
}
