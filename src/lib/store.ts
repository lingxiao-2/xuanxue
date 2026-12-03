/** 本机存储（IndexedDB，idb-keyval） */
import { get, set } from 'idb-keyval'
import { defaultMe, ME_ID, normalizeProfile, type Profile } from './profile'

export interface AppData {
  version: 1
  profiles: Profile[]
  activeProfileId: string
}

const KEY = 'xuanche-data'

export function emptyData(): AppData {
  return { version: 1, profiles: [defaultMe()], activeProfileId: ME_ID }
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
  return { ...v, version: 1, profiles, activeProfileId: active }
}
