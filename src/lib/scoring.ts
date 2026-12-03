/**
 * 今日评分表：根据「日主 + 喜忌 + 本人四个地支」自动生成。
 *
 * 天干（看十神 + 喜忌）：
 *   基础分：五行为喜 +1，为忌 −1，其余 0
 *   印星（正印/偏印）且不为忌 +1；食神 +1；正官 +1；劫财 −1
 * 地支（以本气论，看与本人四柱地支的关系 + 喜忌）：
 *   基础分：本气五行为喜 +1，为忌 −1，其余 0
 *   日主之禄 +1；与日支六合（合化不为忌）+1
 *   本气为食神/正官且不为忌 +1
 *   与日支相刑/害/破/自刑：扣到 −1 为止（不叠加）
 *   冲日支（冲夫妻宫）−1；与本人地支凑成忌神三合局 −1
 * 最后都限制在 −2 … +2。
 *
 * 用壬辰日主、喜金水忌火土、地支 戌寅辰辰 代入，结果与手写评分表一致（见单元测试）。
 */
import { BRANCH_ELEMENT, BRANCH_MAIN_STEM, BRANCHES, STEM_ELEMENT, STEMS, type Element } from './ganzhi'
import {
  CHANGSHENG, isChong, isHai, isPo, isXing, isZiXing, liuhe, LU, SANHE, shishen, STEM_HE, YANGREN, type ShiShen,
} from './relations'

export interface ChartBasis {
  dayStem: number
  /** 年月日时四个地支 */
  branches: [number, number, number, number]
  xi: Element[]
  ji: Element[]
}

export interface ScoreEntry {
  score: number
  shishen: ShiShen
  /** 关系标签，如「酉辰合」「戌冲辰」 */
  tags: string[]
  text: string
  yi: string
  ji: string
}

export interface ScoreTable {
  stems: ScoreEntry[]
  branches: ScoreEntry[]
}

const clamp = (n: number) => Math.max(-2, Math.min(2, n))

type Txt = [string, string, string]
/** 十神白话：[顺用, 逆用] 各为 [解读, 宜, 忌] */
const SS_TEXT: Record<ShiShen, [Txt, Txt]> = {
  比肩: [['有主见，能自己拿主意', '做决定', '听不进劝'], ['固执，容易和人较劲', '各做各的事', '跟人比较']],
  劫财: [['朋友多，但钱容易被分走', '和朋友待着', '借钱给人'], ['钱容易被分走，人多事杂', '管好钱包', '借钱给人']],
  食神: [['灵感多，适合表达、做作品', '写东西、做作品', '闷着不说'], ['想吃想玩，容易散漫', '安排点小享受', '一拖再拖']],
  伤官: [['嘴快点子多，也容易说话伤人', '想新点子', '跟人争对错'], ['话多易伤人，容易顶撞', '少说多做', '跟人争对错']],
  偏财: [['有意外的小收获，手头活络', '谈事、跑动', '贪便宜'], ['想花钱，容易被人和事牵着走', '先把想买的放购物车', '冲动消费']],
  正财: [['踏实赚钱、管钱的日子', '记账、处理该付的钱', '大手大脚'], ['为钱操心，花钱冲动', '记账', '大额消费']],
  七杀: [['压力能变成动力', '啃难啃的事', '畏首畏尾'], ['有人派任务、催你、施压', '接住任务，一件件做', '硬顶逞强']],
  正官: [['要守规矩，也容易被认可', '按时交东西', '拖延迟到'], ['规矩多，被管着', '按流程办', '拖延迟到']],
  偏印: [['脑子清楚，有人帮你', '学习、请教别人', '钻牛角尖'], ['想得多做得少，容易疑神疑鬼', '把想法写下来', '钻牛角尖']],
  正印: [['被照顾，有贵人，心里踏实', '开口求帮忙', '自己硬扛'], ['依赖心重，容易懒', '自己动手', '等别人安排']],
}
const HE_SHEN: Txt = ['容易黏人、上头，花钱冲动', '陪喜欢的人吃顿好的', '大额消费']

/** 地支按主导关系给的白话 */
const BR_TEXT: Record<string, Txt> = {
  冲日: ['计划易被打乱，容易跟亲近的人顶嘴', '把要紧东西收好', '翻旧账'],
  忌局: ['很累，钱来钱去', '只做最要紧的一件事', '硬撑'],
  六合: ['人缘好，容易被夸', '见人聊天', '交东西不检查'],
  禄: ['精力足，有底气', '办重要的事', '浪费这一天'],
  羊刃: ['很有力量，有点强势', '一口气做完拖着的事', '冲动花钱'],
  长生: ['有压力，但有人帮，有转机', '争取机会', '一个人闷着'],
  害: ['容易被误会，背后有人说你', '把话说清楚', '发长消息'],
  破: ['容易累，小破财，只想躺', '早点收工', '跟人计较'],
  自刑: ['容易钻牛角尖', '换个环境透口气', '反复想一件事'],
  刑: ['心里拧巴，身边有小摩擦', '整理房间', '跟家人争'],
  食神: ['轻松好玩，灵感多', '出去走走', '宅一整天'],
}

export function stemEntry(basis: ChartBasis, s: number): ScoreEntry {
  const ss = shishen(basis.dayStem, s)
  const el = STEM_ELEMENT[s]
  const isXi = basis.xi.includes(el)
  const isJi = basis.ji.includes(el)
  let score = isXi ? 1 : isJi ? -1 : 0
  if ((ss === '正印' || ss === '偏印') && !isJi) score += 1
  if (ss === '食神' || ss === '正官') score += 1
  if (ss === '劫财') score -= 1
  score = clamp(score)
  const tags: string[] = [ss]
  const he = STEM_HE(s, basis.dayStem)
  if (he) tags.push(`${STEMS[s]}${STEMS[basis.dayStem]}合`)
  const [t, yi, ji] = he && score < 0 ? HE_SHEN : SS_TEXT[ss][score < 0 ? 1 : 0]
  return { score, shishen: ss, tags, text: t, yi, ji }
}

export function branchEntry(basis: ChartBasis, b: number): ScoreEntry {
  const { dayStem, branches } = basis
  const dayBranch = branches[2]
  const el = BRANCH_ELEMENT[b]
  const isXi = basis.xi.includes(el)
  const isJi = basis.ji.includes(el)
  const ss = shishen(dayStem, BRANCH_MAIN_STEM[b])
  const tags: string[] = []
  const cats: string[] = []
  const B = (i: number) => BRANCHES[i]

  let score = isXi ? 1 : isJi ? -1 : 0

  if (LU[dayStem] === b) { score += 1; tags.push('禄'); cats.push('禄') }
  const he = liuhe(b, dayBranch)
  if (he) {
    tags.push(`${B(b)}${B(dayBranch)}合`)
    if (!basis.ji.includes(he)) { score += 1; cats.push('六合') }
  }
  if (score >= 0 && !isJi && (ss === '食神' || ss === '正官')) { score += 1; cats.push('食神') }
  if (YANGREN[dayStem] === b) { tags.push('羊刃'); cats.push('羊刃') }
  if (CHANGSHENG[dayStem] === b) { tags.push('长生'); cats.push('长生') }

  // 半合 / 三合
  for (const g of SANHE) {
    if (!g.members.includes(b)) continue
    const others = g.members.filter((m) => m !== b)
    const complete = others.every((m) => branches.includes(m))
    if (complete) {
      tags.push(g.name)
      if (basis.ji.includes(g.element)) { score -= 1; cats.unshift('忌局') }
    } else if (others.includes(dayBranch)) {
      tags.push(`${B(b)}${B(dayBranch)}半合`)
    }
  }

  // 与日支的刑害破：扣到 −1 为止
  let minor = false
  if (isHai(b, dayBranch)) { minor = true; tags.push(`${B(b)}${B(dayBranch)}害`); cats.push('害') }
  if (isPo(b, dayBranch)) { minor = true; tags.push(`${B(b)}${B(dayBranch)}破`); cats.push('破') }
  if (isZiXing(b, dayBranch)) { minor = true; tags.push('自刑'); cats.push('自刑') } else if (isXing(b, dayBranch)) {
    minor = true; tags.push(`${B(b)}${B(dayBranch)}刑`); cats.push('刑')
  }
  if (minor && score > -1) score = Math.max(-1, score - 1)
  // 与其他柱的刑（只标注，不扣分）
  branches.forEach((m, i) => {
    if (i === 2) return
    if (m !== b && isXing(b, m) && !tags.includes(`${B(b)}${B(m)}刑`)) { tags.push(`${B(b)}${B(m)}刑`); if (!cats.includes('刑')) cats.push('刑') }
  })

  if (isChong(b, dayBranch)) { score -= 1; tags.push(`${B(b)}冲${B(dayBranch)}`); cats.unshift('冲日') }

  score = clamp(score)
  const order = ['冲日', '忌局', '六合', '禄', '害', '破', '自刑', '食神', '羊刃', '长生', '刑']
  const cat = order.find((c) => cats.includes(c))
  let txt: Txt
  if (cat) txt = BR_TEXT[cat]
  else txt = SS_TEXT[ss][score < 0 ? 1 : 0]
  return { score, shishen: ss, tags, text: txt[0], yi: txt[1], ji: txt[2] }
}

export function buildScoreTable(basis: ChartBasis): ScoreTable {
  return {
    stems: STEMS.map((_, s) => stemEntry(basis, s)),
    branches: BRANCHES.map((_, b) => branchEntry(basis, b)),
  }
}

export function starsFromScore(total: number): 1 | 2 | 3 | 4 | 5 {
  if (total >= 3) return 5
  if (total >= 1) return 4
  if (total === 0) return 3
  if (total >= -2) return 2
  return 1
}

export const STAR_LABEL = ['', '需小心', '要留心', '平稳', '顺', '大吉'] as const
