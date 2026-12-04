/**
 * 特别的日子换专属口彩：生日 > 节日 > 节气
 * 口彩的字要在 public/fonts/mashanzheng-sub.woff2 里（见 patterns.ts 的说明）
 */
import lunar from 'lunar-javascript'
import { PATTERNS, type Pattern } from './patterns'

export interface Special extends Pattern { tag: string }

const P = (id: string) => PATTERNS.find((p) => p.id === id)!
const mk = (tag: string, id: string, title: string, say: string): Special => ({ ...P(id), tag, title, say })

/** 农历节日（lunar-javascript 的叫法）和公历节日 */
const FEST: Record<string, [string, string, string]> = {
  除夕: ['034', '辞旧迎新', '年夜饭吃饱，好运跟着过年'],
  春节: ['079', '新春大吉', '新年第一天，钱和好运一起进门'],
  元宵节: ['061', '元宵团圆', '月圆灯明，心想事成'],
  端午节: ['066', '端午安康', '龙舟竞渡，一路顺风'],
  七夕节: ['035', '七夕良缘', '鹊桥相会，好缘分正在路上'],
  中秋节: ['015', '中秋月圆', '月满人圆，花好月圆'],
  元旦节: ['078', '新年快乐', '新的一年，好事成双'],
  情人节: ['014', '桃花朵朵', '今天桃花特别旺'],
}

/** 二十四节气：纹样跟着季节走 */
const JQ: Record<string, [string, string]> = {
  立春: ['014', '春天开始，万物冒头'], 雨水: ['065', '春雨贵如油，财气也润'], 惊蛰: ['039', '春雷一响，万物都醒了'], 春分: ['015', '昼夜平分，心也平和'],
  清明: ['016', '天清地明，出门踏青'], 谷雨: ['001', '雨生百谷，播下的会长出来'],
  立夏: ['016', '夏天开始，荷叶渐满'], 小满: ['097', '小满不满，刚刚好'], 芒种: ['002', '忙着种下，就会有收获'], 夏至: ['066', '白天最长，精力最足'],
  小暑: ['065', '热起来了，多喝水'], 大暑: ['062', '最热的时候，心静自然凉'],
  立秋: ['061', '秋天开始，暑气渐退'], 处暑: ['062', '暑气到此为止'], 白露: ['036', '露水凝白，早晚添衣'], 秋分: ['078', '昼夜又平分，收获对半'],
  寒露: ['077', '露水更凉，出入平安'], 霜降: ['079', '秋天最后一个节气，好好收成'],
  立冬: ['034', '冬天开始，把好运藏起来'], 小雪: ['061', '初雪将至，暖暖地过'], 大雪: ['062', '雪大了，事事如意'], 冬至: ['097', '冬至大如年，吃顿好的'],
  小寒: ['077', '寒气正盛，出入平安'], 大寒: ['079', '最冷的时候过去，春天就近了'],
}

export function specialDay(d: Date, birth?: string): Special | null {
  if (birth) {
    const [, m, dd] = birth.split('-').map(Number)
    if (m === d.getMonth() + 1 && dd === d.getDate()) return mk('生日', '034', '生日快乐', '今天你最大，锦鲤附体')
  }
  const s = lunar.Solar.fromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate())
  const l = s.getLunar()
  for (const f of [...l.getFestivals(), ...s.getFestivals()]) {
    const v = FEST[f]
    if (v) return mk(f.replace(/节$/, ''), v[0], v[1], v[2])
  }
  const jq = l.getJieQi()
  if (jq && JQ[jq]) return mk(jq, JQ[jq][0], jq, JQ[jq][1])
  return null
}

/** 字体子集要包含的字（加新口彩后跑测试会提醒） */
export const SPECIAL_TITLES = [...Object.values(FEST).map((v) => v[1]), ...Object.keys(JQ), '生日快乐']
