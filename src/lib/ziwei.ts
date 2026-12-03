/** 紫微斗数：流月/流日命宫 + 当日四化 */
import lunar from 'lunar-javascript'
import { BRANCHES, branchIndex, mod, STEMS } from './ganzhi'

export const PALACE_NAMES = ['命宫', '兄弟', '夫妻', '子女', '财帛', '疾厄', '迁移', '交友', '官禄', '田宅', '福德', '父母'] as const

export interface ZiweiPalace {
  /** 地支序号 */
  branch: number
  /** 干支，如「己亥」，可无 */
  ganzhi?: string
  /** 宫名，如「命宫」「财帛」 */
  name: string
  isBody?: boolean
  majorStars: string[]
  minorStars: string[]
  /** 星名 → 庙旺利陷 */
  brightness?: Record<string, string>
}

export interface ZiweiChart {
  palaces: ZiweiPalace[] // 12 个，按地支序号 0..11
  /** 农历生月（1–12） */
  birthLunarMonth: number
  /** 生时序号（子=0） */
  birthHourBranch: number
  /** 生年四化 [禄,权,科,忌] 星名 */
  birthSihua?: string[]
  mingGong?: number
  shenGong?: number
  wuxingJu?: string
  daxian?: { ganzhi: string; ageFrom: number; ageTo: number; startYear?: number; branch?: number }[]
}

/** 十干四化：禄、权、科、忌 */
export const SIHUA: Record<string, [string, string, string, string]> = {
  甲: ['廉贞', '破军', '武曲', '太阳'],
  乙: ['天机', '天梁', '紫微', '太阴'],
  丙: ['天同', '天机', '文昌', '廉贞'],
  丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '太阳', '天机'],
  己: ['武曲', '贪狼', '天梁', '文曲'],
  庚: ['太阳', '武曲', '天府', '天同'],
  辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '天府', '武曲'],
  癸: ['破军', '巨门', '太阴', '贪狼'],
}
export const HUA_NAMES = ['化禄', '化权', '化科', '化忌'] as const

/** 我的默认紫微盘（导入后会被替换） */
export function defaultZiweiChart(): ZiweiChart {
  const names: Record<string, string> = {
    亥: '命宫', 戌: '兄弟', 酉: '夫妻', 申: '子女', 未: '财帛', 午: '疾厄', 巳: '迁移', 辰: '交友', 卯: '官禄', 寅: '田宅', 丑: '福德', 子: '父母',
  }
  const stars: Record<string, string[]> = {
    子: ['破军'], 丑: ['天机'], 寅: ['紫微', '天府'], 卯: ['太阴'], 辰: ['贪狼'], 巳: ['巨门'], 午: ['廉贞', '天相'], 未: ['天梁'], 申: ['七杀'], 酉: ['天同'], 戌: ['武曲'], 亥: ['太阳'],
  }
  const minor: Record<string, string[]> = { 午: ['文昌'], 申: ['文曲'] }
  return {
    palaces: BRANCHES.map((b, i) => ({
      branch: i,
      name: names[b],
      isBody: b === '未',
      majorStars: stars[b],
      minorStars: minor[b] ?? [],
    })),
    birthLunarMonth: 2,
    birthHourBranch: 4,
    birthSihua: SIHUA['丙'],
    mingGong: 11,
    shenGong: 7,
  }
}

export function lunarOf(d: Date) {
  const l = lunar.Solar.fromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate()).getLunar()
  return {
    yearBranch: branchIndex(l.getYearZhi()),
    // 闰月按本月算：lunar-javascript 闰月返回负数
    month: Math.abs(l.getMonth()),
    day: l.getDay(),
    yearGz: l.getYearInGanZhi(),
    monthCn: `${l.getMonthInChinese()}月`,
    dayCn: l.getDayInChinese(),
    label: `${l.getYearInGanZhi()}年${l.getMonthInChinese()}月${l.getDayInChinese()}`,
  }
}

/** 斗君 = 流年支 − (生月 − 1) + 生时，取模 12 */
export const douJun = (yearBranch: number, birthMonth: number, birthHour: number) =>
  mod(yearBranch - (birthMonth - 1) + birthHour, 12)

export function liuPalaces(d: Date, birthMonth: number, birthHour: number) {
  const l = lunarOf(d)
  const dj = douJun(l.yearBranch, birthMonth, birthHour)
  const month = mod(dj + l.month - 1, 12)
  const day = mod(month + l.day - 1, 12)
  return { douJun: dj, liuYue: month, liuRi: day, lunar: l }
}

export function findStar(chart: ZiweiChart, star: string): ZiweiPalace | undefined {
  return chart.palaces.find((p) => p.majorStars.includes(star) || p.minorStars.includes(star))
}

const HUA_HINT: Record<(typeof HUA_NAMES)[number], (palace: string) => string> = {
  化禄: (p) => `${p}有进账、有好处`,
  化权: (p) => `${p}说话算数，能拿主意`,
  化科: (p) => `${p}有好名声、有人帮衬`,
  化忌: (p) => `${p}容易卡住、多操心`,
}

/** 以流日命宫为「命」，给出流日某宫名（相对排列） */
export function liuRiPalaceName(liuRi: number, branch: number) {
  return PALACE_NAMES[mod(liuRi - branch, 12)]
}

export interface LiuRiResult {
  douJun: number
  liuYue: number
  liuRi: number
  /** 流日命宫落在本命哪一宫 */
  liuRiNatal?: ZiweiPalace
  lunarLabel: string
  stem: string
  hua: { kind: (typeof HUA_NAMES)[number]; star: string; palace?: ZiweiPalace; text: string }[]
  summary: string
}

export function liuRi(chart: ZiweiChart, d: Date, dayStem: number): LiuRiResult {
  const lp = liuPalaces(d, chart.birthLunarMonth, chart.birthHourBranch)
  const stem = STEMS[dayStem]
  const hua = SIHUA[stem].map((star, i) => {
    const kind = HUA_NAMES[i]
    const palace = findStar(chart, star)
    const where = palace ? `本命${palace.name}` : '盘中未见此星'
    return { kind, star, palace, text: palace ? HUA_HINT[kind](where) : where }
  })
  const natal = chart.palaces.find((p) => p.branch === lp.liuRi)
  const lu = hua[0].palace?.name
  const ji = hua[3].palace?.name
  const parts: string[] = []
  if (natal) parts.push(`流日命宫走到本命${natal.name}（${BRANCHES[lp.liuRi]}）${natal.majorStars.length ? '，' + natal.majorStars.join('') + '坐守' : ''}`)
  if (lu) parts.push(`好处在${lu}`)
  if (ji) parts.push(`要留心${ji}的事`)
  return {
    ...lp,
    liuRiNatal: natal,
    lunarLabel: lp.lunar.label,
    stem,
    hua,
    summary: parts.join('；') + '。',
  }
}
