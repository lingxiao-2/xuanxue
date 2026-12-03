import { useCallback, useEffect, useRef, useState } from 'react'
import { emptyData, loadData, saveData, type AppData } from './store'

export function useAppData() {
  const [data, setData] = useState<AppData>(emptyData)
  const [ready, setReady] = useState(false)
  const loaded = useRef(false)
  useEffect(() => {
    loadData().then((d) => {
      loaded.current = true
      setData(d)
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
