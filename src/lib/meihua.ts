/** 梅花易数：时间起卦、报数起卦；本卦、变卦、互卦、错卦、综卦；体用、月令、应期 */
import lunar from 'lunar-javascript'
import { branchIndex, ELEMENTS, mod, type Element } from './ganzhi'

/** 先天八卦序：1 乾 2 兑 3 离 4 震 5 巽 6 坎 7 艮 8 坤；爻从下往上，1 阳 0 阴 */
export const TRIGRAMS = [
  { name: '乾', image: '天', element: '金', lines: [1, 1, 1] },
  { name: '兑', image: '泽', element: '金', lines: [1, 1, 0] },
  { name: '离', image: '火', element: '火', lines: [1, 0, 1] },
  { name: '震', image: '雷', element: '木', lines: [1, 0, 0] },
  { name: '巽', image: '风', element: '木', lines: [0, 1, 1] },
  { name: '坎', image: '水', element: '水', lines: [0, 1, 0] },
  { name: '艮', image: '山', element: '土', lines: [0, 0, 1] },
  { name: '坤', image: '地', element: '土', lines: [0, 0, 0] },
] as const satisfies readonly { name: string; image: string; element: Element; lines: number[] }[]

/** [上卦][下卦] → 卦名、白话 */
const HEX: [string, string][][] = [
  [['乾为天', '刚健向上，主动进取，但别太硬'], ['天泽履', '小心行事，照规矩走就安全'], ['天火同人', '和人同心协力，合作顺'], ['天雷无妄', '顺其自然，别耍心机、别乱动'], ['天风姤', '有意外的相逢，注意分寸'], ['天水讼', '有争执，宜和解，不宜硬争'], ['天山遁', '退一步，暂时避开'], ['天地否', '上下不通，事情卡住，先忍耐']],
  [['泽天夬', '当断则断，果断处理'], ['兑为泽', '心情愉快，沟通顺畅'], ['泽火革', '要变，改掉旧的'], ['泽雷随', '随顺形势，跟对人'], ['泽风大过', '压力过大，别硬扛'], ['泽水困', '处境困窘，守住本心等转机'], ['泽山咸', '心有感应，互相吸引'], ['泽地萃', '人聚在一起，适合团体的事']],
  [['火天大有', '收获丰盛，运势旺'], ['火泽睽', '意见不合，求同存异'], ['离为火', '光明，靠对的人和方法'], ['火雷噬嗑', '有障碍要咬碎，照规矩解决'], ['火风鼎', '新局面成形，稳定下来'], ['火水未济', '事情还没成，继续努力'], ['火山旅', '在外奔波，不安定，谨慎'], ['火地晋', '步步上升，顺利前进']],
  [['雷天大壮', '势头强，但别逞强'], ['雷泽归妹', '名分没定，别急着下结论'], ['雷火丰', '正盛的时候，要居安思危'], ['震为雷', '突然受惊，镇定就好'], ['雷风恒', '坚持长久，稳定'], ['雷水解', '困难解开，可以放松'], ['雷山小过', '小事可以做，大事先缓'], ['雷地豫', '心情愉悦，提前准备好']],
  [['风天小畜', '小有积蓄，时机还没到'], ['风泽中孚', '以诚待人，守信用'], ['风火家人', '家里和睦，先管好内部'], ['风雷益', '有得益，适合行动'], ['巽为风', '顺势而为，柔和地推进'], ['风水涣', '人心涣散，要重新聚拢'], ['风山渐', '循序渐进，慢慢来'], ['风地观', '先观察，不急着动']],
  [['水天需', '等待时机，要有耐心'], ['水泽节', '有节制，量力而行'], ['水火既济', '事情已成，注意守住'], ['水雷屯', '开头难，坚持下去'], ['水风井', '守住根本，持续付出'], ['坎为水', '险阻重重，小心谨慎'], ['水山蹇', '前路难走，找人帮忙'], ['水地比', '亲近团结，和人走近']],
  [['山天大畜', '积蓄力量，厚积薄发'], ['山泽损', '先付出、先减少，后面有得'], ['山火贲', '重外表，但要有内容'], ['山雷颐', '留意吃什么、说什么，养好自己'], ['山风蛊', '积下的问题要整顿'], ['山水蒙', '还不清楚，需要学习请教'], ['艮为山', '停下来，知道适可而止'], ['山地剥', '慢慢被削弱，守住别冒进']],
  [['地天泰', '通达顺利，上下和谐'], ['地泽临', '好事临近，主动靠近'], ['地火明夷', '光明受损，低调保护自己'], ['地雷复', '回归，重新开始'], ['地风升', '稳步上升'], ['地水师', '需要组织和纪律'], ['地山谦', '谦虚得益'], ['坤为地', '包容配合，跟着走']],
]

const trigramOf = (lines: number[]) => TRIGRAMS.findIndex((t) => t.lines.every((v, i) => v === lines[i]))

export interface Hexagram {
  /** 0–7，先天序减 1 */
  upper: number
  lower: number
  name: string
  text: string
  /** 六爻，从下往上 */
  lines: number[]
}

export function hexagram(upper: number, lower: number): Hexagram {
  const [name, text] = HEX[upper][lower]
  return { upper, lower, name, text, lines: [...TRIGRAMS[lower].lines, ...TRIGRAMS[upper].lines] }
}

export function fromLines(lines: number[]): Hexagram {
  return hexagram(trigramOf(lines.slice(3, 6)), trigramOf(lines.slice(0, 3)))
}

export type Wang = '旺' | '相' | '休' | '囚' | '死'

/** 起卦时的状态：行则速、坐卧则迟（邵雍「行卧坐立之迟速」） */
export type Posture = '行' | '立' | '坐' | '卧'
const POSTURE_FACTOR: Record<Posture, number> = { 行: 0.5, 立: 1, 坐: 2, 卧: 2 }

/**
 * 应期三层：
 * 1. 体用生克定快慢：用生体最快，比和较快，体克用中等，体生用、用克体偏慢；
 * 2. 取「生体（吉事）/ 克体（凶事）」五行旺相的日、月作时间窗口；
 * 3. 上下卦先天数之和作基数，按起卦时的行立坐卧折算。
 */
export interface Yingqi {
  speed: '最快' | '较快' | '中等' | '偏慢'
  /** 卦数（折算后） */
  n: number
  window: string
  /** 关键五行及其旺的地支 */
  key: { element: Element; why: string; branches: string }[]
  text: string
}

export interface MeihuaResult {
  method: 'time' | 'number'
  /** 起卦用的数 */
  numbers: number[]
  /** 1–6 */
  moving: number
  ben: Hexagram
  bian: Hexagram
  hu: Hexagram
  cuo: Hexagram
  zong: Hexagram
  ti: number
  yong: number
  relation: string
  verdict: '大吉' | '吉' | '平' | '小凶' | '凶'
  monthBranch?: number
  tiWang?: Wang
  yingqi: Yingqi
  summary: string
}

const ei = (e: Element) => ELEMENTS.indexOf(e)
const gen = (a: Element, b: Element) => mod(ei(b) - ei(a), 5) === 1
const ctrl = (a: Element, b: Element) => mod(ei(b) - ei(a), 5) === 2

export function wangOf(e: Element, season: Element): Wang {
  if (e === season) return '旺'
  if (gen(season, e)) return '相'
  if (gen(e, season)) return '休'
  if (ctrl(e, season)) return '囚'
  return '死'
}

/** 月支 → 当令五行（四季月土旺） */
const MONTH_ELEMENT: Element[] = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水']

/** 由上卦数、下卦数、动爻数排出全套 */
export function analyze(upperN: number, lowerN: number, movingN: number, method: MeihuaResult['method'], numbers: number[], monthBranch?: number, posture?: Posture): MeihuaResult {
  const upper = mod(upperN - 1, 8)
  const lower = mod(lowerN - 1, 8)
  const moving = mod(movingN - 1, 6) + 1
  const ben = hexagram(upper, lower)
  const bianLines = ben.lines.map((v, i) => (i === moving - 1 ? 1 - v : v))
  const bian = fromLines(bianLines)
  const hu = fromLines([ben.lines[1], ben.lines[2], ben.lines[3], ben.lines[2], ben.lines[3], ben.lines[4]])
  const cuo = fromLines(ben.lines.map((v) => 1 - v))
  const zong = fromLines([...ben.lines].reverse())
  // 动爻在下卦：下卦为用、上卦为体；反之亦然
  const ti = moving <= 3 ? upper : lower
  const yong = moving <= 3 ? lower : upper
  const te = TRIGRAMS[ti].element as Element
  const ye = TRIGRAMS[yong].element as Element
  let relation: string
  let verdict: MeihuaResult['verdict']
  if (te === ye) { relation = '体用比和'; verdict = '吉' }
  else if (gen(ye, te)) { relation = '用生体'; verdict = '大吉' }
  else if (ctrl(te, ye)) { relation = '体克用'; verdict = '吉' }
  else if (gen(te, ye)) { relation = '体生用'; verdict = '小凶' }
  else { relation = '用克体'; verdict = '凶' }

  const tiWang = monthBranch !== undefined ? wangOf(te, MONTH_ELEMENT[monthBranch]) : undefined
  // 体卦当令则吉的更吉、凶的减轻；失令则反之
  const strong = tiWang === '旺' || tiWang === '相'
  const weak = tiWang === '囚' || tiWang === '死'

  const yingqi = computeYingqi(relation, te, upper + 1 + lower + 1, posture)

  const head: Record<MeihuaResult['verdict'], string> = {
    大吉: '有外力帮你，事情好办', 吉: '你能掌控局面，可以做', 平: '不好不坏', 小凶: '要你多付出、多耗心力', 凶: '外力压着你，先缓一缓',
  }
  let summary = `${relation}，${head[verdict]}`
  if (tiWang) summary += strong ? `；体卦在当月${tiWang}，底气足` : weak ? `；体卦在当月${tiWang}，底气弱，别勉强` : `；体卦在当月${tiWang}`
  summary += `。本卦${ben.name}：${ben.text}；结果看变卦${bian.name}：${bian.text}。`

  return { method, numbers, moving, ben, bian, hu, cuo, zong, ti, yong, relation, verdict, monthBranch, tiWang, yingqi, summary }
}

const BRANCH_CHARS = '子丑寅卯辰巳午未申酉戌亥'
const branchesOf = (e: Element) => MONTH_ELEMENT.map((x, i) => (x === e ? BRANCH_CHARS[i] : '')).join('')

export function computeYingqi(relation: string, te: Element, base: number, posture?: Posture): Yingqi {
  const speed: Yingqi['speed'] = relation === '用生体' ? '最快' : relation === '体用比和' ? '较快' : relation === '体克用' ? '中等' : '偏慢'
  const n = Math.max(1, Math.round(base * (posture ? POSTURE_FACTOR[posture] : 1)))
  const sheng = ELEMENTS[mod(ei(te) - 1, 5)]
  const ke = ELEMENTS[mod(ei(te) - 2, 5)]
  const key: Yingqi['key'] = []
  if (relation === '用克体') {
    key.push({ element: ke, why: `${ke}克体，凶事易在这时应`, branches: branchesOf(ke) })
    key.push({ element: sheng, why: `${sheng}生体，到这时能缓过来`, branches: branchesOf(sheng) })
  } else {
    key.push({ element: sheng, why: `${sheng}生体`, branches: branchesOf(sheng) })
    if (relation !== '体生用') key.push({ element: te, why: `${te}与体比和`, branches: branchesOf(te) })
  }
  const window = speed === '最快' ? `约 ${n} 天内` : speed === '较快' ? `${n} 天左右` : speed === '中等' ? `${n} 天到 ${n} 周` : `${n} 周到 ${n} 个月`
  const pace = { 最快: '事情会主动找上门', 较快: '顺着走就能成', 中等: '要自己出力，等时机', 偏慢: '有消耗或阻碍，来得慢' }[speed]
  const text = `${pace}，${window}；逢${key.map((k) => `${k.branches.split('').join('、')}日（${k.why}）`).join('，或')}更容易应。`
  return { speed, n, window, key, text }
}

/** 时间起卦：(年支数 + 农历月 + 农历日) 为上卦，再加时支数为下卦，总数除 6 余数为动爻 */
export function castByTimeNumbers(yearBranch: number, lunarMonth: number, lunarDay: number, hourBranch: number, monthBranch?: number, posture?: Posture) {
  const y = yearBranch + 1
  const h = hourBranch + 1
  const s1 = y + lunarMonth + lunarDay
  const s2 = s1 + h
  return analyze(s1, s2, s2, 'time', [y, lunarMonth, lunarDay, h], monthBranch, posture)
}

export function castByTime(d: Date, posture?: Posture) {
  const s = lunar.Solar.fromYmdHms(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), 0)
  const l = s.getLunar()
  const ec = l.getEightChar()
  return castByTimeNumbers(branchIndex(l.getYearZhi()), Math.abs(l.getMonth()), l.getDay(), branchIndex(ec.getTime()[1]), branchIndex(ec.getMonth()[1]), posture)
}

/**
 * 报数起卦（先天卦）：第一个数为上卦，第二个数为下卦，两数之和除 6 余数为动爻，不加时辰。
 * 勾选「动爻加时辰」时按后天端法，和里再加上时辰数。
 */
export function castByNumbers(a: number, b: number, opts: { hourBranch?: number; monthBranch?: number; posture?: Posture } = {}) {
  const extra = opts.hourBranch !== undefined ? opts.hourBranch + 1 : 0
  return analyze(a, b, a + b + extra, 'number', opts.hourBranch !== undefined ? [a, b, extra] : [a, b], opts.monthBranch, opts.posture)
}

/** 当前月支（节气月） */
export function monthBranchOf(d: Date) {
  return branchIndex(lunar.Solar.fromYmdHms(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), 0, 0).getLunar().getEightChar().getMonth()[1])
}
