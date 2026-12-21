import type { BirthInfo } from './bazi'
import type { Element } from './ganzhi'
import { MY_EXPORT } from '../data/my-charts'
import { PARTNER_EXPORT } from '../data/partner-charts'
import { birthFromImport, importText, type ExportKind, type ImportResult, type ParseIssue } from './parsers'
import type { BaziExport } from './parsers/bazi'
import type { VedicChart } from './parsers/vedic'
import type { WesternChart } from './parsers/western'
import type { ZhengyuChart } from './parsers/zhengyu'
import type { ZwdsExport } from './parsers/zwds'
import { defaultZiweiChart, type ZiweiChart } from './ziwei'

export interface ImportedCharts {
  zwds?: ZwdsExport
  bazi?: BaziExport
  western?: WesternChart
  vedic?: VedicChart
  zhengyu?: ZhengyuChart
}

export interface Profile {
  id: string
  name: string
  isMe: boolean
  birth: BirthInfo
  place?: string
  lng?: number
  lat?: number
  /** 是否已经做过生时校正（时间可信） */
  timeRectified: boolean
  xi: Element[]
  ji: Element[]
  /** 出生时间不准时只看八字和紫微 */
  baziZiweiOnly: boolean
  /** 用于流日计算的紫微盘（导入紫微后替换） */
  ziwei?: ZiweiChart
  charts: ImportedCharts
  /** 导入的原始文本，方便以后重新解析 */
  raw: Partial<Record<ExportKind, string>>
  importIssues: { kind: ExportKind | 'unknown'; issue: ParseIssue }[]
  importedAt?: string
}

export const ME_ID = 'me'
/** 本人档案的称呼（不用真名） */
export const ME_NAME = '聆聆聆'

let myImport: ImportResult | undefined
/** 内置的本人命盘，只解析一次 */
const myCharts = () => (myImport ??= importText(MY_EXPORT))

/** 本人档案：没导入过命盘就补上内置的；还叫默认的「我」就换成昵称 */
export function upgradeMe(p: Profile): Profile {
  if (!p.isMe) return p
  let next = p
  if (Object.keys(p.charts).length === 0) next = { ...applyImport(p, myCharts(), false), importedAt: undefined }
  if (next.name === '我') next = { ...next, name: ME_NAME }
  return next
}

export function defaultMe(): Profile {
  return upgradeMe({
    id: ME_ID,
    name: ME_NAME,
    isMe: true,
    birth: { date: '2006-03-04', time: '08:13', gender: 'female' },
    place: '山东新泰',
    lng: 117.77,
    lat: 35.91,
    timeRectified: false,
    xi: ['金', '水'],
    ji: ['火', '土'],
    baziZiweiOnly: false,
    ziwei: defaultZiweiChart(),
    charts: {},
    raw: {},
    importIssues: [],
  })
}

export const PARTNER_ID = 'xiaoman'

/** 内置的男朋友档案：八字丙戌 庚寅 丙寅 壬辰，身旺，喜水金土，忌木火 */
export function defaultPartner(): Profile {
  const base: Profile = {
    id: PARTNER_ID,
    name: '小满',
    isMe: false,
    birth: { date: '2006-02-06', time: '07:40', gender: 'male' },
    place: '山东新泰',
    lng: 117.77,
    lat: 35.91,
    timeRectified: false,
    xi: ['水', '金', '土'],
    ji: ['木', '火'],
    baziZiweiOnly: true,
    charts: {},
    raw: {},
    importIssues: [],
  }
  return { ...applyImport(base, importText(PARTNER_EXPORT), false), importedAt: undefined }
}

export function newProfile(name = ''): Profile {
  return {
    id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name,
    isMe: false,
    birth: { date: '2006-01-01', time: '12:00', gender: 'female' },
    timeRectified: false,
    xi: [],
    ji: [],
    baziZiweiOnly: false,
    charts: {},
    raw: {},
    importIssues: [],
  }
}

/** 旧版本存下来的档案补齐新字段 */
export function normalizeProfile(p: Partial<Profile> & Pick<Profile, 'id' | 'name' | 'birth'>): Profile {
  const legacy = p as { solarCorrected?: boolean }
  return {
    isMe: false,
    xi: [],
    ji: [],
    baziZiweiOnly: false,
    ...p,
    timeRectified: p.timeRectified ?? legacy.solarCorrected ?? false,
    charts: p.charts ?? {},
    raw: p.raw ?? {},
    importIssues: p.importIssues ?? [],
  } as Profile
}

/**
 * 把导入结果写进档案。
 * fillBirth：用导出里的出生时间/性别/经纬度覆盖档案（新建档案时用）。
 * 同一种盘再次导入会覆盖旧的；没出现在这次导入里的盘保留。
 */
export function applyImport(p: Profile, r: ImportResult, fillBirth: boolean): Profile {
  const charts: ImportedCharts = { ...p.charts }
  for (const k of r.found) (charts as Record<string, unknown>)[k] = r[k]
  const next: Profile = {
    ...p,
    charts,
    raw: { ...p.raw, ...r.raw },
    importIssues: [...p.importIssues.filter((i) => i.kind !== 'unknown' && !r.found.includes(i.kind)), ...r.issues],
    importedAt: new Date().toISOString(),
  }
  if (r.zwds && r.zwds.chart.palaces.some((x) => x.majorStars.length)) next.ziwei = r.zwds.chart
  if (fillBirth) {
    const b = birthFromImport(r)
    if (b.birth) next.birth = { ...next.birth, date: b.birth.date, time: b.birth.time }
    if (b.gender) next.birth = { ...next.birth, gender: b.gender }
    if (b.lng !== undefined) next.lng = b.lng
    if (b.lat !== undefined) next.lat = b.lat
  }
  return next
}

/** 用存着的原文重新解析一遍（解析器升级后用） */
export function reparse(p: Profile): Profile {
  const text = Object.values(p.raw).filter(Boolean).join('\n\n')
  if (!text) return p
  return applyImport({ ...p, importIssues: [] }, importText(text), false)
}

/** 档案里有导入的出生时间和档案填的不一致时提示 */
export function birthMismatch(p: Profile): string | null {
  const srcs: [string, { birth?: { date: string; time: string } } | undefined][] = [
    ['紫微', p.charts.zwds], ['八字', p.charts.bazi], ['西占', p.charts.western], ['印占', p.charts.vedic], ['七政', p.charts.zhengyu],
  ]
  const bad = srcs.filter(([, c]) => c?.birth && (c.birth.date !== p.birth.date || c.birth.time !== p.birth.time)).map(([n]) => n)
  return bad.length ? `${bad.join('、')}导出里的出生时间和档案不一样` : null
}
