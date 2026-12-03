/** 天干地支基础 */

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

export type Stem = (typeof STEMS)[number]
export type Branch = (typeof BRANCHES)[number]

/** 五行：0 木 1 火 2 土 3 金 4 水 */
export const ELEMENTS = ['木', '火', '土', '金', '水'] as const
export type Element = (typeof ELEMENTS)[number]

export const STEM_ELEMENT: Element[] = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水']
/** 地支本气五行 */
export const BRANCH_ELEMENT: Element[] = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水']
/** 地支本气（藏干主气）天干序号 */
export const BRANCH_MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]

export const mod = (n: number, m: number) => ((n % m) + m) % m

export const stemIndex = (s: string) => STEMS.indexOf(s as Stem)
export const branchIndex = (b: string) => BRANCHES.indexOf(b as Branch)

/** 本地日期（不受时区影响）转 YYYY-MM-DD */
export function ymd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 解析 YYYY-MM-DD 为本地正午，避免夏令时/时区边界问题 */
export function parseYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d, 12, 0, 0, 0)
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12)
  return x
}

/**
 * 日柱六十甲子序号。基准 2000-01-01 = 戊午（序号 54）。
 * 用本地年月日算天数差（Date.UTC 只用来做无时区的天数计算）。
 */
export function dayCycleIndex(d: Date): number {
  const diff = Math.round(
    (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2000, 0, 1)) / 864e5,
  )
  return mod(54 + diff, 60)
}

export function dayPillar(d: Date) {
  const idx = dayCycleIndex(d)
  const stem = idx % 10
  const branch = idx % 12
  return { idx, stem, branch, text: STEMS[stem] + BRANCHES[branch] }
}

/** 时辰区间文字 */
export const HOUR_RANGES = ['23–1', '1–3', '3–5', '5–7', '7–9', '9–11', '11–13', '13–15', '15–17', '17–19', '19–21', '21–23']

/** 时钟小时 → 时辰序号（子=0） */
export const hourToBranch = (h: number) => mod(Math.floor((h + 1) / 2), 12)
