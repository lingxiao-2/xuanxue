/** 本机存储（IndexedDB，idb-keyval） */
import { get, set } from 'idb-keyval'
import { defaultMe, defaultPartner, ME_ID, normalizeProfile, PARTNER_ID, upgradeMe, type Profile } from './profile'
import type { Posture } from './meihua'
import type { DrawnCard, SpreadId } from './tarot'

/** 准 / 不准 / 还没标 */
export type Verdict = boolean | null

export interface TarotRecord {
  id: string
  at: string
  question: string
  spread: SpreadId
  cards: DrawnCard[]
  accurate: Verdict
}

export interface MeihuaRecord {
  id: string
  at: string
  question: string
  /** 起卦输入，打开记录时重新排盘 */
  input: ({ kind: 'time'; at: string } | { kind: 'number'; a: number; b: number; hourBranch?: number; monthBranch?: number }) & { posture?: Posture }
  /** 摘要，列表里显示 */
  ben: string
  bian: string
  verdict: string
  accurate: Verdict
}

export const HISTORY_LIMIT = 50

/* ── 自我监督（只记在「我」名下） ── */

/** 5 很好 · 4 不错 · 3 一般 · 2 低落 · 1 很难受 */
export type MoodLevel = 1 | 2 | 3 | 4 | 5

export interface SavingsGoal { id: string; name: string; amount: number }
export interface SavingsEntry {
  id: string
  /** YYYY-MM-DD */
  date: string
  /** 正数存入，负数花掉 */
  amount: number
  note: string
  category: string
  /** 花钱时的心情 */
  mood?: MoodLevel
}
export interface Savings { start: number; goals: SavingsGoal[]; entries: SavingsEntry[] }

export interface CheckItem { id: string; name: string }
export interface Checkin {
  items: CheckItem[]
  /** 日期 → 当天完成的项目 id */
  days: Record<string, string[]>
}

export type MealSlot = '早餐' | '午餐' | '晚餐' | '加餐'
export type MealTag = 'protein' | 'veg' | 'fruit' | 'carb' | 'heavy'
export interface MealEntry { id: string; date: string; slot: MealSlot; text: string; tags: MealTag[] }

export type MoodTag = '性格观察' | '心理状态'
export interface MoodEntry { id: string; at: string; level: MoodLevel; text: string; tags: MoodTag[] }

export interface ProphecyDay { date: string; gz: string; stars: number; label: string; line: string; accurate: Verdict }
export interface ProphecyRecord { id: string; at: string; profileId: string; profileName: string; days: ProphecyDay[] }

export interface KWeights { bazi: number; zwds: number; vedic: number; year: number }

export interface Guide { done: boolean; steps: [boolean, boolean, boolean] }

/** 去欧洲：雅思开始备考的日子、为去欧洲攒了多少（自己填）、目标金额 */
export interface Europe { ieltsStart: string; saved: number | null; goal: number }
/** 英语打卡：练过英语的日子（YYYY-MM-DD） */
export interface English { days: string[] }

export interface AppData {
  version: 1
  profiles: Profile[]
  activeProfileId: string
  tarot: TarotRecord[]
  meihua: MeihuaRecord[]
  savings: Savings
  checkin: Checkin
  meals: MealEntry[]
  moods: MoodEntry[]
  guide: Guide
  prophecy: ProphecyRecord[]
  klineWeights: KWeights
  /** 今日页：对答案（1 准 / 0.5 一半 / 0 不准）、每日一签（签号），按日期 */
  daily: { verdict: Record<string, number>; qian: Record<string, number>; /** 观音灵签：日期 → 第几签（0 起） */ gy: Record<string, number>; /** 不准时实际更好 +1 / 更差 −1 */ dir: Record<string, number> }
  europe: Europe
  english: English
  /** 已经自动加过的内置档案（删掉后不再补回） */
  seeded?: string[]
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** 新记录放最前，最多留 50 条 */
export const pushRecord = <T>(list: T[], r: T) => [r, ...list].slice(0, HISTORY_LIMIT)

const KEY = 'xuanche-data'

export const SPEND_CATEGORIES = ['吃饭', '零食饮料', '衣服', '护肤化妆', '交通', '学习', '娱乐', '日用', '人情', '其他']
export const INCOME_CATEGORIES = ['工资', '兼职', '红包', '理财', '其他']

const DEFAULT_CHECKS = ['喝牛奶', '吃鸡蛋', '吃水果', '吃蔬菜', '喝够水', '护颈拉伸', '没有冲动消费']

export const defaultSavings = (): Savings => ({
  start: 30000,
  goals: [{ id: 'g1', name: '十万', amount: 100000 }],
  entries: [],
})
export const defaultCheckin = (): Checkin => ({ items: DEFAULT_CHECKS.map((name, i) => ({ id: `c${i + 1}`, name })), days: {} })
export const defaultEurope = (): Europe => ({ ieltsStart: '', saved: null, goal: 200000 })
export const defaultEnglish = (): English => ({ days: [] })
const defaultGuide = (): Guide => ({ done: false, steps: [false, false, false] })
/** 内置了本人命盘，第一次打开不用再走引导 */
const readyGuide = (): Guide => ({ done: true, steps: [true, true, true] })

export function emptyData(): AppData {
  return {
    version: 1, profiles: [defaultMe(), defaultPartner()], seeded: [PARTNER_ID], activeProfileId: ME_ID, tarot: [], meihua: [],
    savings: defaultSavings(), checkin: defaultCheckin(), meals: [], moods: [], guide: readyGuide(),
    prophecy: [], klineWeights: { bazi: 35, zwds: 25, vedic: 25, year: 15 }, daily: { verdict: {}, qian: {}, gy: {}, dir: {} },
    europe: defaultEurope(), english: defaultEnglish(),
  }
}

export async function loadData(): Promise<AppData> {
  try {
    const v = (await get(KEY)) as AppData | undefined
    if (v && Array.isArray(v.profiles) && v.profiles.length) return normalizeData(v)
  } catch {
    /* 读不到就用默认 */
  }
  return emptyData()
}

export async function saveData(d: AppData) {
  await set(KEY, d)
}

/** 补齐旧数据缺的字段；导入备份时也走这里 */
const numMap = (o: unknown): Record<string, number> =>
  o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k, x]) => /^\d{4}-\d\d-\d\d$/.test(k) && typeof x === 'number')) : {}

export function normalizeData(v: AppData): AppData {
  const profiles = v.profiles.map((p) => upgradeMe(normalizeProfile(p)))
  const seeded = Array.isArray(v.seeded) ? v.seeded : []
  if (!seeded.includes(PARTNER_ID)) {
    if (!profiles.some((p) => p.id === PARTNER_ID)) profiles.push(defaultPartner())
    seeded.push(PARTNER_ID)
  }
  const active = profiles.some((p) => p.id === v.activeProfileId) ? v.activeProfileId : profiles[0].id
  return {
    ...v,
    version: 1,
    profiles,
    activeProfileId: active,
    tarot: Array.isArray(v.tarot) ? v.tarot.slice(0, HISTORY_LIMIT) : [],
    meihua: Array.isArray(v.meihua) ? v.meihua.slice(0, HISTORY_LIMIT) : [],
    savings: normSavings(v.savings),
    checkin: v.checkin && Array.isArray(v.checkin.items) && v.checkin.days && typeof v.checkin.days === 'object' ? v.checkin : defaultCheckin(),
    meals: Array.isArray(v.meals) ? v.meals : [],
    moods: Array.isArray(v.moods) ? v.moods : [],
    prophecy: Array.isArray(v.prophecy) ? v.prophecy.slice(0, HISTORY_LIMIT) : [],
    klineWeights: v.klineWeights && typeof v.klineWeights.bazi === 'number' ? v.klineWeights : { bazi: 35, zwds: 25, vedic: 25, year: 15 },
    daily: { verdict: numMap(v.daily?.verdict), qian: numMap(v.daily?.qian), gy: numMap(v.daily?.gy), dir: numMap(v.daily?.dir) },
    europe: normEurope(v.europe),
    english: { days: Array.isArray(v.english?.days) ? v.english.days.filter(isDay) : [] },
    seeded,
    guide: v.guide && Array.isArray(v.guide.steps) ? v.guide : { ...defaultGuide(), done: profiles.some((p) => p.isMe && Object.keys(p.charts).length > 0) },
  }
}

function normSavings(s: Savings | undefined): Savings {
  if (!s || typeof s !== 'object') return defaultSavings()
  const d = defaultSavings()
  return {
    start: Number.isFinite(s.start) ? s.start : d.start,
    goals: Array.isArray(s.goals) && s.goals.length ? s.goals : d.goals,
    entries: Array.isArray(s.entries) ? s.entries.filter((e) => e && Number.isFinite(e.amount) && typeof e.date === 'string') : [],
  }
}

const isDay = (k: unknown): k is string => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k)
function normEurope(e: Europe | undefined): Europe {
  const d = defaultEurope()
  if (!e || typeof e !== 'object') return d
  return {
    ieltsStart: isDay(e.ieltsStart) ? e.ieltsStart : '',
    saved: typeof e.saved === 'number' && Number.isFinite(e.saved) && e.saved >= 0 ? e.saved : null,
    goal: typeof e.goal === 'number' && Number.isFinite(e.goal) && e.goal > 0 ? e.goal : d.goal,
  }
}

/** 读备份文件：不认识的内容抛错，认得的补齐字段 */
export function parseBackup(text: string): AppData {
  let v: unknown
  try { v = JSON.parse(text) } catch { throw new Error('不是有效的 JSON 文件') }
  const o = v as Partial<AppData> & { app?: string; data?: AppData }
  const d = (o && o.app === 'xuanche' && o.data ? o.data : o) as AppData
  if (!d || !Array.isArray(d.profiles) || !d.profiles.length) throw new Error('文件里没有档案，看起来不是本应用的备份')
  return normalizeData(d)
}

export function backupText(d: AppData) {
  return JSON.stringify({ app: 'xuanche', exportedAt: new Date().toISOString(), data: d }, null, 2)
}
