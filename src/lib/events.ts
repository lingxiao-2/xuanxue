/** 「会遇到什么事」：八字（日干十神、日支关系）+ 紫微流日（流日命宫、化禄、化忌）合起来，给 3–5 条白话预测 */
import type { ScoreEntry } from './scoring'
import type { LiuRiResult } from './ziwei'

/** 日干十神 → 具体会碰到的事 */
const SS_EVENT: Record<string, [string, string]> = {
  // [分数 ≥ 0, 分数 < 0]
  比肩: ['会有同龄人、同学找你一起做事，自己拿主意就行', '容易和同龄人较劲，别为面子争'],
  劫财: ['朋友约你出去，开销会比预想多一点', '有人找你借钱或让你请客，钱容易被分走'],
  食神: ['会冒出好点子，写东西、拍照、做作品容易出彩', '想吃想玩，计划容易被拖着走'],
  伤官: ['说话有灵气，适合提新想法', '一句话没收住就容易得罪人，尤其对上级、长辈'],
  偏财: ['可能有小意外收入或别人请客', '看到想买的东西忍不住，容易冲动下单'],
  正财: ['适合处理该付、该收的钱，账能理清', '为钱操心，或花钱给在意的人'],
  七杀: ['临时任务来了，扛下来反而能证明自己', '会被催、被临时加任务，压力偏大'],
  正官: ['规规矩矩做事会被认可，可能收到表扬或通知', '规矩、流程卡着你，事情要按程序走'],
  偏印: ['学东西进度快，查资料、问人都有收获', '想得多做得少，容易对别人起疑心'],
  正印: ['长辈、老师或比你有经验的人会帮你一把', '依赖心重，事情容易等别人安排'],
}

/** 地支关系标签 → 事 */
function branchEvent(b: ScoreEntry): string | null {
  const has = (k: string) => b.tags.some((t) => t.includes(k))
  if (has('冲')) return '计划容易被临时打乱，和亲近的人说话容易顶起来'
  if (has('火局') || has('水局') || has('木局') || has('金局') || has('土局')) {
    return b.score < 0 ? '事情一件接一件，钱也来来去去，人会比较累' : '身边的人和事凑到一块儿，办事顺手'
  }
  if (b.tags.some((t) => /合$/.test(t))) return '人缘好，容易被夸，也适合约人见面'
  if (has('禄')) return '精力足，适合把重要的事办掉'
  if (has('害')) return '容易被误会，背后可能有人议论'
  if (has('破')) return '小东西容易坏、容易丢，或有小破财'
  if (has('自刑')) return '容易钻牛角尖，一件事反复想'
  if (has('刑')) return '身边有小摩擦，家里或宿舍容易起小争执'
  return null
}

/** 宫位 → 化禄 / 化忌 / 流日命宫落此 */
const PALACE: Record<string, { lu: string; ji: string; focus: string }> = {
  命宫: { lu: '自己状态在线，做什么都比较顺', ji: '容易自己跟自己过不去，情绪起伏大', focus: '注意力都在自己身上，适合打理自己' },
  兄弟: { lu: '兄弟姐妹或合作的同学带来好处', ji: '和兄弟姐妹、搭档容易为小事别扭', focus: '会和兄弟姐妹、同辈打交道' },
  夫妻: { lu: '感情上甜，伴侣对你好', ji: '和伴侣容易闹别扭，有话别憋着也别冲', focus: '心思会放在感情上' },
  子女: { lu: '创作、小辈、桃花方面有好事', ji: '和小辈或自己的作品有点不顺心', focus: '适合做作品、玩点有创意的事' },
  财帛: { lu: '钱方面有进账或省到钱', ji: '钱容易卡住或多花，大额先别动', focus: '会想钱的事，适合记账、理财' },
  疾厄: { lu: '身体状态还行，适合动一动', ji: '身体容易小不舒服，别硬撑', focus: '多留意身体，吃好喝够水' },
  迁移: { lu: '出门、在外面办事顺，容易遇到帮你的人', ji: '出门容易遇到小麻烦，路上多留心', focus: '适合出门、换个环境' },
  交友: { lu: '朋友、同学给你带来机会', ji: '朋友之间容易有误会，或被人麻烦', focus: '社交多，会和朋友、同学打交道' },
  官禄: { lu: '学业、工作上有进展或被认可', ji: '学业、工作上卡一下，交东西前多检查', focus: '注意力在学业、工作上' },
  田宅: { lu: '家里有好事，住处舒服', ji: '家里或宿舍有小摩擦、小东西坏', focus: '适合收拾房间、待在家里' },
  福德: { lu: '心情好，有小确幸', ji: '心里容易拧巴，想太多', focus: '适合做喜欢的事放松' },
  父母: { lu: '长辈、老师那边有好消息或帮助', ji: '和长辈、老师沟通不顺，文书手续多看一眼', focus: '会和长辈、老师、证件文书打交道' },
}

export function dayEvents(stem: ScoreEntry, branch: ScoreEntry, zw?: LiuRiResult): string[] {
  const out: string[] = []
  out.push(SS_EVENT[stem.shishen][stem.score < 0 ? 1 : 0])
  const be = branchEvent(branch)
  if (be) out.push(be)
  if (zw) {
    const focus = zw.liuRiNatal && PALACE[zw.liuRiNatal.name]
    if (focus) out.push(focus.focus)
    const lu = zw.hua[0].palace && PALACE[zw.hua[0].palace.name]
    if (lu) out.push(lu.lu)
    const ji = zw.hua[3].palace && PALACE[zw.hua[3].palace.name]
    if (ji) out.push(ji.ji)
  }
  if (out.length < 3) out.push(SS_EVENT[branch.shishen][branch.score < 0 ? 1 : 0])
  return [...new Set(out)].slice(0, 5)
}
