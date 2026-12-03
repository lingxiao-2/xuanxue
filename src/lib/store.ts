/** 本机存储（IndexedDB，idb-keyval） */
import { get, set } from 'idb-keyval'
import { defaultMe, ME_ID, type Profile } from './profile'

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
    if (v && Array.isArray(v.profiles) && v.profiles.length) return v
  } catch {
    /* 读不到就用默认 */
  }
  return emptyData()
}

export async function saveData(d: AppData) {
  await set(KEY, d)
}
