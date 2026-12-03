/** 占卜记录：准确率统计、时间显示 */
import type { Verdict } from './store'

export function accuracy(list: { accurate: Verdict }[]) {
  const marked = list.filter((r) => r.accurate !== null)
  const hit = marked.filter((r) => r.accurate).length
  return { marked: marked.length, hit, rate: marked.length ? Math.round((hit / marked.length) * 100) : null }
}

export const fmtAt = (iso: string) => {
  const d = new Date(iso)
  return `${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
