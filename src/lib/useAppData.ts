import { useCallback, useEffect, useRef, useState } from 'react'
import { emptyData, loadData, saveData, type AppData } from './store'

/** 专属链接 ?me=档案id：在这台设备上把该档案设为「本人」，用一次就从地址栏去掉 */
function applyMeParam(d: AppData): AppData {
  if (typeof location === 'undefined') return d
  const url = new URL(location.href)
  const id = url.searchParams.get('me')
  if (!id) return d
  url.searchParams.delete('me')
  history.replaceState(null, '', url.pathname + url.search + url.hash)
  if (!d.profiles.some((p) => p.id === id)) return d
  return { ...d, activeProfileId: id, profiles: d.profiles.map((p) => ({ ...p, isMe: p.id === id })) }
}

export function useAppData() {
  const [data, setData] = useState<AppData>(emptyData)
  const [ready, setReady] = useState(false)
  const loaded = useRef(false)
  useEffect(() => {
    loadData().then((d) => {
      loaded.current = true
      const next = applyMeParam(d)
      if (next !== d) void saveData(next)
      setData(next)
      setReady(true)
    })
  }, [])
  const update = useCallback((fn: (d: AppData) => AppData) => {
    setData((prev) => {
      const next = fn(prev)
      if (loaded.current) void saveData(next)
      return next
    })
  }, [])
  return { data, ready, update }
}
