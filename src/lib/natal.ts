/** 本命小档案：生命灵数、本命塔罗、幸运元素、月宿、贵人与合拍生肖 */
import { chartsOf } from './fortune'
import { BRANCHES, mod, STEM_ELEMENT, STEMS, type Element } from './ganzhi'
import { ELEMENT_LUCK, luckyElements } from './lucky'
import { ANIMALS } from './match'
import type { Profile } from './profile'
import { liuhe, SANHE } from './relations'
import { card, LIFE_NUMBER_TEXT, lifeNumber, natalTarot } from './tarot'

/** 天乙贵人：日干 → 两个地支 */
const TIANYI: number[][] = [
  [1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [2, 6], [3, 5], [3, 5],
]

export interface NatalProfile {
  lifeNumber: number
  lifeText: string
  tarot: { personality: { id: number; name: string; text: string }; soul: { id: number; name: string; text: string } }
  luck: { elements: Element[]; colors: string[]; directions: string[]; numbers: number[] }
  moon?: { cn: string; en?: string; pada?: number }
  animal: string
  guiren: { branch: string; animal: string }[]
  harmony: { animal: string; why: string }[]
  clash: string
}

export function natal(p: Profile): NatalProfile {
  const { bazi } = chartsOf(p)
  const date = p.birth.date.replaceAll('-', '')
  const ln = lifeNumber(date)
  const nt = natalTarot(date)
  const c = (id: number) => ({ id, name: card(id).name, text: card(id).up })
  const els = luckyElements(p.xi, STEM_ELEMENT[bazi.dayStem])
  const yb = bazi.branches[0]
  const harmony: NatalProfile['harmony'] = []
  const he = BRANCHES.findIndex((_, i) => i !== yb && liuhe(yb, i))
  if (he >= 0) harmony.push({ animal: ANIMALS[he], why: '六合' })
  const sh = SANHE.find((s) => s.members.includes(yb))
  if (sh) for (const m of sh.members) if (m !== yb) harmony.push({ animal: ANIMALS[m], why: '三合' })
  return {
    lifeNumber: ln,
    lifeText: LIFE_NUMBER_TEXT[ln],
    tarot: { personality: c(nt.personality), soul: c(nt.soul) },
    luck: {
      elements: els,
      colors: els.flatMap((e) => ELEMENT_LUCK[e].colors),
      directions: els.map((e) => ELEMENT_LUCK[e].direction),
      numbers: els.flatMap((e) => ELEMENT_LUCK[e].numbers),
    },
    moon: p.baziZiweiOnly ? undefined : p.charts.vedic?.moonNakshatra,
    animal: ANIMALS[yb],
    guiren: TIANYI[bazi.dayStem].map((b) => ({ branch: BRANCHES[b], animal: ANIMALS[b] })),
    harmony,
    clash: ANIMALS[mod(yb + 6, 12)],
  }
}

export const dayStemName = (p: Profile) => STEMS[chartsOf(p).bazi.dayStem]
