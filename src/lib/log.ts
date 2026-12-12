/** 自我监督的计算：攒钱、打卡、饮食、心情、准确率。全部是纯函数，方便测。 */
import type { Checkin, MealEntry, MealTag, MoodEntry, MoodLevel, Savings, SavingsEntry, Verdict } from './store'

const pad = (n: number) => String(n).padStart(2, '0')
/** 本地日期 YYYY-MM-DD */
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
/** 往前数 n 天（含今天），从早到晚 */
export const lastDays = (today: Date, n: number) => Array.from({ length: n }, (_, i) => addDays(today, i - n + 1))

export const fmtMoney = (n: number) => `${n < 0 ? '−' : ''}${Math.abs(Math.round(n)).toLocaleString('en-US')}`
export const fmtWan = (n: number) => (n % 10000 === 0 ? `${n / 10000} 万` : `${(n / 10000).toFixed(1)} 万`)

/* ── 攒钱 ── */

export const MILESTONES = [50000, 100000]

export function savingsTotal(s: Savings) {
  return s.entries.reduce((t, e) => t + e.amount, s.start)
}

/** 进度条刻度：5 万、10 万里程碑加上自己设的目标 */
export function savingsMarks(s: Savings) {
  return [...new Set([...MILESTONES, ...s.goals.map((g) => g.amount)])].filter((n) => n > 0).sort((a, b) => a - b)
}

/** 按月累计：每个月末的总额，从第一笔的月份到 until 那个月 */
export function monthlyBalance(s: Savings, until: Date): { month: string; total: number }[] {
  if (!s.entries.length) return []
  const sorted = [...s.entries].sort((a, b) => a.date.localeCompare(b.date))
  const first = fromKey(sorted[0].date)
  const out: { month: string; total: number }[] = []
  let total = s.start
  let i = 0
  for (let y = first.getFullYear(), m = first.getMonth(); y < until.getFullYear() || (y === until.getFullYear() && m <= until.getMonth()); m === 11 ? (y++, m = 0) : m++) {
    const key = `${y}-${pad(m + 1)}`
    while (i < sorted.length && sorted[i].date.slice(0, 7) <= key) total += sorted[i++].amount
    out.push({ month: key, total })
  }
  return out
}

const inMonth = (e: SavingsEntry, month: string) => e.date.startsWith(month)

/** 某月按分类的花销（正数），从多到少 */
export function spendByCategory(entries: SavingsEntry[], month?: string) {
  const m = new Map<string, number>()
  for (const e of entries) if (e.amount < 0 && (!month || inMonth(e, month))) m.set(e.category || '其他', (m.get(e.category || '其他') ?? 0) - e.amount)
  return [...m].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)
}

/** 心情差（低落 / 很难受）时花的钱 */
export function badMoodSpend(entries: SavingsEntry[], month: string) {
  let bad = 0
  let all = 0
  let n = 0
  for (const e of entries) {
    if (e.amount >= 0 || !inMonth(e, month)) continue
    all -= e.amount
    if (e.mood && e.mood <= 2) { bad -= e.amount; n++ }
  }
  return { bad, all, count: n, share: all ? Math.round((bad / all) * 100) : 0 }
}

/* ── 打卡 ── */

export const PASS_RATE = 0.6

/** 当天完成比例：只算现在还在清单上的项目 */
export function dayRate(c: Checkin, key: string) {
  if (!c.items.length) return 0
  const done = new Set(c.days[key] ?? [])
  return c.items.filter((i) => done.has(i.id)).length / c.items.length
}
export const dayPassed = (c: Checkin, key: string) => dayRate(c, key) >= PASS_RATE - 1e-9

/** 连续达标天数：今天还没达标不算断，从昨天往回数 */
export function streak(c: Checkin, today: Date) {
  let d = dayPassed(c, dayKey(today)) ? today : addDays(today, -1)
  let n = 0
  while (dayPassed(c, dayKey(d))) { n++; d = addDays(d, -1) }
  return n
}

/** 一个月的日历格子：前面补空位（周一开头） */
export function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  return [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => new Date(year, month, i + 1))]
}

/* ── 英语打卡 ── */

/** 连续打卡天数：今天还没打不算断；周日没练也不算断（练英语只排周一到周六） */
export function englishStreak(days: string[], today: Date) {
  const done = new Set(days)
  let d = done.has(dayKey(today)) ? today : addDays(today, -1)
  let n = 0
  for (let i = 0; i < 5000; i++) {
    if (done.has(dayKey(d))) n++
    else if (d.getDay() !== 0) break
    d = addDays(d, -1)
  }
  return n
}

/* ── 去欧洲 ── */

/** 备考第几天：开始那天算第 1 天；还没到开始那天是 0 或负数 */
export const daysSince = (start: string, today: Date) => Math.round((fromKey(dayKey(today)).getTime() - fromKey(start).getTime()) / 864e5) + 1

/* ── 饮食 ── */

export const MEAL_TAGS: { id: MealTag; label: string }[] = [
  { id: 'protein', label: '有蛋白质' },
  { id: 'veg', label: '有蔬菜' },
  { id: 'fruit', label: '有水果' },
  { id: 'carb', label: '主食偏多' },
  { id: 'heavy', label: '太咸太油' },
]

/** 一天汇总一句：缺什么、多什么 */
export function dietSummary(meals: MealEntry[]): string {
  if (!meals.length) return '今天还没记。'
  const has = (t: MealTag) => meals.filter((m) => m.tags.includes(t)).length
  const lack: string[] = []
  if (!has('protein')) lack.push('蛋白质少，下一餐补个鸡蛋或一杯牛奶')
  if (!has('veg')) lack.push('蔬菜不够，下一餐加一份青菜')
  if (!has('fruit')) lack.push('今天还没吃水果，补一个')
  const more: string[] = []
  if (has('carb') >= 2) more.push('主食连着偏多，下一餐少半碗')
  else if (has('carb') === 1) more.push('有一餐主食偏多，别的餐清淡点')
  if (has('heavy')) more.push('吃得偏咸偏油，多喝点水，下一餐清淡')
  if (!lack.length && !more.length) return '蛋白质、蔬菜、水果都有了，今天吃得挺均衡。'
  return [...lack, ...more].join('；') + '。'
}

/* ── 心情 ── */

export const MOOD_LABEL: Record<MoodLevel, string> = { 5: '很好', 4: '不错', 3: '一般', 2: '低落', 1: '很难受' }
export const MOOD_LEVELS: MoodLevel[] = [5, 4, 3, 2, 1]

/** 每天的平均心情（没记的日子为 null） */
export function moodByDay(moods: MoodEntry[], days: Date[]) {
  const m = new Map<string, number[]>()
  for (const e of moods) {
    const k = dayKey(new Date(e.at))
    m.set(k, [...(m.get(k) ?? []), e.level])
  }
  return days.map((d) => {
    const v = m.get(dayKey(d))
    return { key: dayKey(d), avg: v ? v.reduce((a, b) => a + b, 0) / v.length : null, count: v?.length ?? 0 }
  })
}

/** 运势和心情对照：高星日子 vs 低星日子的平均心情 */
export function starMoodCompare(rows: { stars: number; avg: number | null }[]) {
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null)
  const hi = rows.filter((r) => r.avg !== null && r.stars >= 4).map((r) => r.avg as number)
  const lo = rows.filter((r) => r.avg !== null && r.stars <= 2).map((r) => r.avg as number)
  return { hi: avg(hi), hiN: hi.length, lo: avg(lo), loN: lo.length }
}

/* ── 准确率 ── */

export interface AccSource { name: string; items: { accurate: Verdict }[] }
export function accuracyAll(sources: AccSource[]) {
  const rows = sources.map(({ name, items }) => {
    const marked = items.filter((x) => x.accurate !== null)
    const hit = marked.filter((x) => x.accurate === true).length
    return { name, total: items.length, marked: marked.length, hit, rate: marked.length ? Math.round((hit / marked.length) * 100) : null }
  })
  const marked = rows.reduce((t, r) => t + r.marked, 0)
  const hit = rows.reduce((t, r) => t + r.hit, 0)
  return { rows, marked, hit, rate: marked ? Math.round((hit / marked) * 100) : null }
}
