import { useEffect, useState } from 'react'
import { getWall, onWallChange, wallCss } from '../lib/wallpaper'

/** 整个应用后面的壁纸 */
export function useWall() {
  const [w, setW] = useState(getWall)
  useEffect(() => onWallChange(() => setW(getWall())), [])
  return w
}

export function ZenWall() {
  const w = useWall()
  return <div className="zen-wall" aria-hidden style={{ background: wallCss(w.id, w.photo) }} />
}
