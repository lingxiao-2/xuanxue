/**
 * 择日：选一件事，从接下来的日子里挑最合适的几天和要避开的几天，每天写清理由
 *
 * 两部分分开算，理由里都写明：
 * 一、通书古法（lunar-javascript 按《协纪辨方书》算出的黄历）
 *   黄历「忌」这件事 −3、「诸事不宜」−3；黄历「宜」这件事 +1
 *   建除破日 −2（破日大事不宜）；值神黄道 +0.5、黑道 −0.5
 * 二、按你的盘（个人化，权重是本 App 自定的）
 *   八字日分（已按你的反馈校准）+ 这件事对应的分项 + 紫微流日宫位 / 四化 + 冲日支
 */
import { adjustOf, type Calib } from './calibrate'
import { huangli } from './huangli'
import { dayCalc, dayReading } from './daily'
import { dayFortune, type DayFortune } from './fortune'
import { addDays, STEM_ELEMENT } from './ganzhi'
import type { Profile } from './profile'

export interface ZeriEvent { id: string; name: string; cat: string; pal: string[]; chong: number; /** 黄历里对应的事项 */ hl: string[] }
export const EVENTS: ZeriEvent[] = [
  { id: 'exam', name: '面试考试', cat: '学业', pal: ['官禄', '父母'], chong: -1.5, hl: ['入学', '赴任', '习艺'] },
  { id: 'deal', name: '签约谈事', cat: '财运', pal: ['官禄', '财帛'], chong: -2, hl: ['交易', '立券', '订盟', '开市'] },
  { id: 'love', name: '表白约会', cat: '感情', pal: ['夫妻', '福德'], chong: -1.5, hl: ['会亲友', '订盟', '纳采'] },
  { id: 'move', name: '搬家', cat: '身体', pal: ['田宅'], chong: -3, hl: ['入宅', '移徙'] },
  { id: 'trip', name: '出远门', cat: '身体', pal: ['迁移'], chong: -3, hl: ['出行'] },
  { id: 'money', name: '理财大额花钱', cat: '财运', pal: ['财帛', '田宅'], chong: -1.5, hl: ['纳财', '置产', '交易'] },
  { id: 'health', name: '看病体检', cat: '身体', pal: ['疾厄'], chong: -1, hl: ['求医', '治病'] },
]

export interface DayPick { date: Date; o: DayFortune; score: number; good: string[]; bad: string[] }

const hit = (name: string | undefined, pal: string[]) => !!name && pal.some((p) => name.includes(p))

export function scoreDay(me: Profile, d: Date, ev: ZeriEvent, calib: Calib): DayPick {
  const o = dayFortune(me, d)
  const f = dayCalc(me.ziwei, d)
  const r = dayReading({ ...f, sc: o.stemScore + o.branchScore, stars: o.stars })
  const good: string[] = []
  const bad: string[] = []
  const { adj } = adjustOf(o, calib)
  let score = o.total + adj
  const el = STEM_ELEMENT[o.pillar.stem]
  if (o.stemScore > 0) good.push(`天干${o.pillar.text[0]}是${o.tags[0]}${me.xi.includes(el) ? `，属${el}，是你的喜用` : ''}`)
  if (o.stemScore < 0) bad.push(`天干${o.pillar.text[0]}是${o.tags[0]}${me.ji.includes(el) ? `，属${el}，是你的忌神` : ''}`)
  if (o.tags.includes('禄')) good.push('逢禄，有底气')
  if (o.tags.some((t) => /^[子丑寅卯辰巳午未申酉戌亥]{2}合$/.test(t))) good.push('地支六合，人和')
  if (adj) (adj > 0 ? good : bad).push(`按你的反馈${adj > 0 ? '上调' : '下调'}一级`)
  const cat = r.cats.find((c) => c.name === ev.cat)
  if (cat) {
    score += (cat.value - 3) * 0.8
    if (cat.value >= 4) good.push(`${ev.cat} ${cat.value.toFixed(1)} 分`)
    if (cat.value <= 2) bad.push(`${ev.cat}只有 ${cat.value.toFixed(1)} 分`)
  }
  const z = o.ziwei
  if (z) {
    const nat = z.liuRiNatal?.name
    if (hit(nat, ev.pal)) { score += 1.5; good.push(`流日走到${nat}，正对这件事`) }
    const lu = z.hua[0]?.palace?.name
    const ji = z.hua[3]?.palace?.name
    if (hit(lu, ev.pal)) { score += 1; good.push(`${z.hua[0].star}化禄入${lu}`) }
    if (hit(ji, ev.pal)) { score -= 2; bad.push(`${z.hua[3].star}化忌入${ji}`) }
  }
  const h = huangli(d)
  const hYi = ev.hl.filter((t) => h.yi.includes(t))
  const hJi = ev.hl.filter((t) => h.ji.includes(t))
  if (hJi.length) { score -= 3; bad.push(`黄历忌${hJi.join('、')}`) }
  else if (h.ji.includes('诸事不宜')) { score -= 3; bad.push('黄历诸事不宜') }
  else if (hYi.length) { score += 1; good.push(`黄历宜${hYi.join('、')}`) }
  if (h.zhiXing === '破') { score -= 2; bad.push('建除破日，大事不宜') }
  if (h.huangDao) { score += 0.5; good.push(`${h.shen}黄道`) } else { score -= 0.5; bad.push(`${h.shen}黑道`) }
  const chong = o.tags.find((t) => t.includes('冲'))
  if (chong) { score += ev.chong; bad.push(`${chong}，冲你日柱`) }
  if (o.tags.some((t) => /[刑害破]$/.test(t))) { score -= 0.5; bad.push('有刑害破，小磕绊') }
  return { date: d, o, score, good, bad }
}

export function pickDays(me: Profile, from: Date, ev: ZeriEvent, calib: Calib, days = 60) {
  const all = Array.from({ length: days }, (_, i) => scoreDay(me, addDays(from, i), ev, calib))
  const byScore = [...all].sort((a, b) => b.score - a.score || +a.date - +b.date)
  return {
    best: byScore.slice(0, 3).filter((p) => p.score > 0),
    avoid: byScore.slice(-3).reverse().filter((p) => p.score < 0),
  }
}
