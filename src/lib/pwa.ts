/**
 * 自动更新：每次打开 / 切回应用都去检查新版本，下载好就自动刷新。
 * iPhone 从主屏幕重新打开往往只是「恢复」旧页面，所以要在切回前台时主动检查。
 * 正在输入时不打断，等离开应用（切到后台）时再刷新。
 */
import { registerSW } from 'virtual:pwa-register'

const typing = () => {
  const el = document.activeElement
  return (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.value.trim() !== ''
}

export function setupAutoUpdate() {
  if (!('serviceWorker' in navigator)) return
  let pending = false
  const reloadSoon = () => {
    if (document.visibilityState === 'hidden' || !typing()) location.reload()
    else pending = true
  }
  registerSW({
    immediate: true,
    onNeedReload: reloadSoon,
    onRegisteredSW(_url, r) {
      if (!r) return
      const check = () => { if (navigator.onLine) void r.update().catch(() => {}) }
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check()
        else if (pending) location.reload()
      })
      window.addEventListener('focus', check)
      // 一直开着不关的话，每小时也看一次
      setInterval(check, 60 * 60 * 1000)
    },
  })
}
