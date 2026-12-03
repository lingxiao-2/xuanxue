/** 本机存储（IndexedDB，idb-keyval） */
import { get, set } from 'idb-keyval'
import { defaultMe, ME_ID, normalizeProfile, type Profile } from './profile'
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

export interface AppData {
  version: 1
  profiles: Profile[]
  activeProfileId: string
  tarot: TarotRecord[]
  meihua: MeihuaRecord[]
}

export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** 新记录放最前，最多留 50 条 */
export const pushRecord = <T>(list: T[], r: T) => [r, ...list].slice(0, HISTORY_LIMIT)

const KEY = 'xuanche-data'

export function emptyData(): AppData {
  return { version: 1, profiles: [defaultMe()], activeProfileId: ME_ID, tarot: [], meihua: [] }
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
export function normalizeData(v: AppData): AppData {
  const profiles = v.profiles.map((p) => normalizeProfile(p))
  const active = profiles.some((p) => p.id === v.activeProfileId) ? v.activeProfileId : profiles[0].id
  return {
    ...v,
    version: 1,
    profiles,
    activeProfileId: active,
    tarot: Array.isArray(v.tarot) ? v.tarot.slice(0, HISTORY_LIMIT) : [],
    meihua: Array.isArray(v.meihua) ? v.meihua.slice(0, HISTORY_LIMIT) : [],
  }
}
