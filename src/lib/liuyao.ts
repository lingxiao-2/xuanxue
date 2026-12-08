/**
 * 六爻：电子摇卦（三枚铜钱摇六次）与装卦
 * 背 = 阳 = 3，字 = 阴 = 2；三枚相加：6 老阴（×，动）7 少阳 8 少阴 9 老阳（○，动）
 * 装卦：八宫与世应、纳甲、六亲、六神、月建日辰、旬空、伏神、变卦
 */
import lunar from 'lunar-javascript'
import { BRANCH_ELEMENT, BRANCHES, ELEMENTS, mod, type Element } from './ganzhi'
import { TRIGRAMS, fromLines, type Hexagram } from './meihua'

export type Toss = 6 | 7 | 8 | 9
/** 一次摇卦的三枚铜钱：true 为背（阳） */
export type Coins = [boolean, boolean, boolean]

export const tossOf = (c: Coins): Toss => c.reduce<number>((s, back) => s + (back ? 3 : 2), 0) as Toss
export const isYang = (t: Toss) => t === 7 || t === 9
export const isMoving = (t: Toss) => t === 6 || t === 9
export const TOSS_NAME: Record<Toss, string> = { 6: '交 · 老阴', 7: '单 · 少阳', 8: '拆 · 少阴', 9: '重 · 老阳' }

export function randomCoins(): Coins {
  const a = new Uint8Array(3)
  crypto.getRandomValues(a)
  return [a[0] < 128, a[1] < 128, a[2] < 128]
}

/** 纳甲：[内卦 初二三, 外卦 四五上]，八卦顺序同 TRIGRAMS（乾兑离震巽坎艮坤） */
const NAJIA: [string[], string[]][] = [
  [['甲子', '甲寅', '甲辰'], ['壬午', '壬申', '壬戌']],
  [['丁巳', '丁卯', '丁丑'], ['丁亥', '丁酉', '丁未']],
  [['己卯', '己丑', '己亥'], ['己酉', '己未', '己巳']],
  [['庚子', '庚寅', '庚辰'], ['庚午', '庚申', '庚戌']],
  [['辛丑', '辛亥', '辛酉'], ['辛未', '辛巳', '辛卯']],
  [['戊寅', '戊辰', '戊午'], ['戊申', '戊戌', '戊子']],
  [['丙辰', '丙午', '丙申'], ['丙戌', '丙子', '丙寅']],
  [['乙未', '乙巳', '乙卯'], ['癸丑', '癸亥', '癸酉']],
]

const najiaOf = (h: Hexagram) => [...NAJIA[h.lower][0], ...NAJIA[h.upper][1]]

/** 八宫：本宫六世，一至五世依次变初至五爻，游魂再变四爻（世四），归魂内卦复原（世三） */
const PALACE = new Map<string, { palace: number; shi: number; kind: string }>()
TRIGRAMS.forEach((t, p) => {
  const base: number[] = [...t.lines, ...t.lines]
  const put = (l: number[], shi: number, kind: string) => PALACE.set(l.join(''), { palace: p, shi, kind })
  put(base, 6, '六世（本宫）')
  let cur = [...base]
  for (let k = 0; k < 5; k++) { cur = cur.map((v, i) => (i === k ? 1 - v : v)); put(cur, k + 1, `${'一二三四五'[k]}世`) }
  const you = cur.map((v, i) => (i === 3 ? 1 - v : v))
  put(you, 4, '游魂')
  put([...base.slice(0, 3), ...you.slice(3)], 3, '归魂')
})

export const LIUQIN = ['兄弟', '子孙', '妻财', '官鬼', '父母'] as const
export type Liuqin = (typeof LIUQIN)[number]
/** 以卦宫五行为我：同我兄弟，我生子孙，我克妻财，克我官鬼，生我父母 */
export const liuqinOf = (me: Element, e: Element): Liuqin => LIUQIN[mod(ELEMENTS.indexOf(e) - ELEMENTS.indexOf(me), 5)]

const SHEN = ['青龙', '朱雀', '勾陈', '螣蛇', '白虎', '玄武']
/** 甲乙起青龙，丙丁朱雀，戊勾陈，己螣蛇，庚辛白虎，壬癸玄武 */
const SHEN_START: Record<string, number> = { 甲: 0, 乙: 0, 丙: 1, 丁: 1, 戊: 2, 己: 3, 庚: 4, 辛: 4, 壬: 5, 癸: 5 }

const elOf = (gz: string) => BRANCH_ELEMENT[BRANCHES.indexOf(gz[1] as never)]
const chong = (a: string, b: string) => mod(BRANCHES.indexOf(a as never) - BRANCHES.indexOf(b as never), 12) === 6

export interface Yao {
  /** 1–6，从下往上 */
  pos: number
  yang: boolean
  moving: boolean
  toss: Toss
  shen: string
  ganzhi: string
  element: Element
  liuqin: Liuqin
  shi: boolean
  ying: boolean
  /** 旬空 */
  kong: boolean
  /** 与月建相冲 */
  yuepo: boolean
  /** 动爻所变 */
  bian?: { ganzhi: string; element: Element; liuqin: Liuqin; kong: boolean }
  /** 本卦缺的六亲，从本宫首卦取伏神 */
  fu?: { ganzhi: string; element: Element; liuqin: Liuqin }
}

export interface Liuyao {
  question: string
  time: Date
  tosses: Toss[]
  ben: Hexagram
  bian: Hexagram | null
  palace: string
  palaceElement: Element
  kind: string
  month: string
  day: string
  xunkong: string
  yaos: Yao[]
}

export function zhuangGua(tosses: Toss[], time: Date, question = ''): Liuyao {
  const lines = tosses.map((t) => (isYang(t) ? 1 : 0))
  const ben = fromLines(lines)
  const moved = tosses.some(isMoving)
  const bian = moved ? fromLines(tosses.map((t, i) => (isMoving(t) ? 1 - lines[i] : lines[i]))) : null
  const pal = PALACE.get(lines.join(''))!
  const me = TRIGRAMS[pal.palace].element
  const l = lunar.Solar.fromYmdHms(time.getFullYear(), time.getMonth() + 1, time.getDate(), time.getHours(), time.getMinutes(), 0).getLunar()
  const month = l.getMonthInGanZhiExact()
  const day = l.getDayInGanZhi()
  const xunkong = l.getDayXunKong()
  const shen0 = SHEN_START[day[0]]
  const nj = najiaOf(ben)
  const bnj = bian ? najiaOf(bian) : null
  const pure = najiaOf(fromLines([...TRIGRAMS[pal.palace].lines, ...TRIGRAMS[pal.palace].lines]))
  const yaos: Yao[] = nj.map((gz, i) => {
    const e = elOf(gz)
    const y: Yao = {
      pos: i + 1, yang: lines[i] === 1, moving: isMoving(tosses[i]), toss: tosses[i],
      shen: SHEN[(shen0 + i) % 6], ganzhi: gz, element: e, liuqin: liuqinOf(me, e),
      shi: pal.shi === i + 1, ying: mod(pal.shi + 2, 6) + 1 === i + 1,
      kong: xunkong.includes(gz[1]), yuepo: chong(gz[1], month[1]),
    }
    if (bnj && y.moving) { const b = bnj[i], be = elOf(b); y.bian = { ganzhi: b, element: be, liuqin: liuqinOf(me, be), kong: xunkong.includes(b[1]) } }
    return y
  })
  const have = new Set(yaos.map((y) => y.liuqin))
  pure.forEach((gz, i) => {
    const e = elOf(gz), q = liuqinOf(me, e)
    if (!have.has(q)) yaos[i].fu = { ganzhi: gz, element: e, liuqin: q }
  })
  return {
    question, time, tosses, ben, bian, palace: `${TRIGRAMS[pal.palace].name}宫`, palaceElement: me, kind: pal.kind,
    month, day, xunkong, yaos,
  }
}

const POS = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻']
const pad = (n: number) => String(n).padStart(2, '0')

/** 发给 Claude 解卦用的文字 */
export function guaText(g: Liuyao): string {
  const t = g.time
  const rows = [...g.yaos].reverse().map((y) => {
    const mark = y.moving ? (y.yang ? ' ○' : ' ×') : ''
    const sy = y.shi ? ' 世' : y.ying ? ' 应' : ''
    const flags = [y.kong && '空', y.yuepo && '月破'].filter(Boolean).join('')
    const bian = y.bian ? ` → ${y.bian.liuqin}${y.bian.ganzhi}${y.bian.element}${y.bian.kong ? '(空)' : ''}` : ''
    const fu = y.fu ? `（伏 ${y.fu.liuqin}${y.fu.ganzhi}${y.fu.element}）` : ''
    return `${POS[y.pos - 1]} ${y.shen} ${y.yang ? '⚊' : '⚋'} ${y.liuqin}${y.ganzhi}${y.element}${mark}${sy}${flags ? `(${flags})` : ''}${bian}${fu}`
  })
  return [
    '【六爻 · 电子摇卦】',
    `所问：${g.question || '（未写）'}`,
    `时间：${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}　${g.month}月 ${g.day}日　旬空 ${g.xunkong}`,
    `本卦：${g.ben.name}（${g.palace}${g.kind}，属${g.palaceElement}）${g.bian ? `　变卦：${g.bian.name}` : '　静卦'}`,
    `摇得（初→上）：${g.tosses.join(' ')}`,
    ...rows,
    '请帮我解卦。',
  ].join('\n')
}
