/** 塔罗：加密随机洗牌、牌阵、本命塔罗、生命灵数 */
import { CARDS, type TarotCard } from './tarot-data'

export type SpreadId = 'single' | 'sbs' | 'ppf'

export const SPREADS: Record<SpreadId, { name: string; positions: string[] }> = {
  single: { name: '单张', positions: ['指引'] },
  sbs: { name: '现状 · 阻碍 · 建议', positions: ['现状', '阻碍', '建议'] },
  ppf: { name: '过去 · 现在 · 未来', positions: ['过去', '现在', '未来'] },
}

/** [0, n) 的均匀随机整数，用 crypto，拒绝采样避免取模偏差 */
const cryptoU32 = () => crypto.getRandomValues(new Uint32Array(1))[0]

export function randInt(n: number, u32: () => number = cryptoU32): number {
  const limit = Math.floor(0x100000000 / n) * n
  for (;;) {
    const v = u32()
    if (v < limit) return v % n
  }
}

/** Fisher–Yates */
export function shuffle<T>(arr: T[], rnd: (n: number) => number = randInt): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export interface DrawnCard { id: number; reversed: boolean; position: string }

export function draw(spread: SpreadId, rnd: (n: number) => number = randInt): DrawnCard[] {
  const deck = shuffle(CARDS.map((c) => c.id), rnd)
  return SPREADS[spread].positions.map((position, i) => ({ id: deck[i], reversed: rnd(2) === 1, position }))
}

export const card = (id: number): TarotCard => CARDS[id]
export const meaning = (d: DrawnCard) => (d.reversed ? card(d.id).rev : card(d.id).up)

/** 牌阵整体一句话：只看牌本身（正逆位数量、大牌数量、花色） */
export function spreadSummary(ds: DrawnCard[]): string {
  if (ds.length === 1) return `${card(ds[0].id).name}${ds[0].reversed ? '逆位' : '正位'}：${meaning(ds[0])}。`
  const rev = ds.filter((d) => d.reversed).length
  const majors = ds.filter((d) => card(d.id).major !== null).length
  const parts: string[] = []
  parts.push(rev === 0 ? '三张都是正位，整体顺' : rev === ds.length ? '三张都是逆位，事情有阻滞，先别急' : rev === 1 ? '大体顺，有一处卡点' : '卡点比较多，要多花心思')
  if (majors >= 2) parts.push('大牌多，这件事分量重，不是小打小闹')
  const suits = ds.map((d) => card(d.id).suit).filter(Boolean)
  const top = suits.find((s, _, a) => a.filter((x) => x === s).length >= 2)
  if (top) parts.push(`${top}多，重点在${{ 权杖: '行动和干劲', 圣杯: '感情和心情', 宝剑: '想法和沟通', 星币: '钱和实际的事' }[top]}`)
  return parts.join('；') + '。'
}

const digitSum = (s: string) => [...s].filter((c) => /\d/.test(c)).reduce((a, c) => a + Number(c), 0)
const reduce = (n: number) => [...String(n)].reduce((a, c) => a + Number(c), 0)

/**
 * 本命塔罗：生日各位数字相加，大于 22 继续相加得「人格牌」，再加到个位得「灵魂牌」。
 * 22 记为愚人(0)。例：20060304 → 15 恶魔 / 6 恋人。
 */
export function natalTarot(date: string): { personality: number; soul: number } {
  let n = digitSum(date)
  while (n > 22) n = reduce(n)
  const personality = n === 22 ? 0 : n
  let s = n
  while (s > 9) s = reduce(s)
  return { personality, soul: s }
}

/** 生命灵数：各位数字相加到个位（保留 11、22、33 主数）。 */
export function lifeNumber(date: string): number {
  let n = digitSum(date)
  while (n > 9 && n !== 11 && n !== 22 && n !== 33) n = reduce(n)
  return n
}

export const LIFE_NUMBER_TEXT: Record<number, string> = {
  1: '独立、敢开头，习惯自己拿主意',
  2: '细腻、会体谅人，擅长配合',
  3: '爱表达、有创意，乐观',
  4: '踏实、有条理，靠得住',
  5: '爱自由、好奇，喜欢变化',
  6: '重感情、有责任感，愿意照顾人',
  7: '爱思考、爱钻研，需要独处的时间',
  8: '务实、目标感强，会管钱',
  9: '有理想、包容，愿意帮人',
  11: '直觉敏锐，容易感受到别人的情绪',
  22: '能把大想法落到实处',
  33: '天生会照顾和疗愈别人',
}
