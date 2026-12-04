/**
 * 今日页顶部的吉祥纹样
 * 图片来自 dososo/chinese-traditional-patterns（CC BY-NC 4.0，署名、非商用），本项目只裁剪了局部
 * need：这张图讨的口彩属于哪一类；el：画面的五行（用来避开忌神）
 */
import type { Element } from '../lib/ganzhi'

export type Need = '平安' | '财' | '事业' | '感情' | '好运'
export interface Pattern { id: string; name: string; title: string; need: Need; el: Element }

export const PATTERNS: Pattern[] = [
  { id: '077', name: '宝瓶纹', title: '出入平安', need: '平安', el: '金' },
  { id: '062', name: '如意云纹', title: '万事如意', need: '平安', el: '水' },
  { id: '061', name: '祥云纹', title: '祥云护佑', need: '平安', el: '水' },
  { id: '066', name: '浪花纹', title: '一帆风顺', need: '平安', el: '水' },
  { id: '034', name: '鲤鱼纹', title: '锦鲤附体', need: '财', el: '水' },
  { id: '079', name: '铜钱纹', title: '财源广进', need: '财', el: '金' },
  { id: '078', name: '双钱纹', title: '好事成双', need: '财', el: '金' },
  { id: '065', name: '水波纹', title: '财如流水', need: '财', el: '水' },
  { id: '021', name: '龙纹', title: '龙腾九霄', need: '事业', el: '金' },
  { id: '024', name: '凤鸟纹', title: '前程似锦', need: '事业', el: '火' },
  { id: '002', name: '宝相花纹', title: '步步高升', need: '事业', el: '金' },
  { id: '014', name: '桃花纹', title: '桃花朵朵', need: '感情', el: '木' },
  { id: '015', name: '海棠纹', title: '花好月圆', need: '感情', el: '木' },
  { id: '035', name: '鸳鸯纹', title: '良缘天定', need: '感情', el: '水' },
  { id: '039', name: '蝴蝶纹', title: '蝶恋花开', need: '感情', el: '木' },
  { id: '016', name: '荷叶纹', title: '心想事成', need: '感情', el: '水' },
  { id: '036', name: '喜鹊纹', title: '喜上眉梢', need: '好运', el: '木' },
  { id: '001', name: '缠枝莲纹', title: '好运连连', need: '好运', el: '木' },
  { id: '097', name: '双鱼莲花纹', title: '年年有余', need: '好运', el: '水' },
]

/** 五项运势里哪项最高，就讨哪方面的口彩 */
const CAT_NEED: Record<string, Need> = { 财运: '财', 学业: '事业', 感情: '感情', 身体: '平安', 人际: '好运' }

/**
 * 挑今天的纹样：
 * 1. 星级低（≤2）的日子求平安；否则看五项运势里最高的一项
 * 2. 当天干支碰到忌神五行时，只用喜用五行的画（比如火土旺的日子换成金水）
 * 3. 同一类里按日期轮换，连着几天不重样
 */
export function pickPattern(opts: { cats: { name: string; value: number }[]; stars: number; dayEls: Element[]; xi: Element[]; ji: Element[]; dayNo: number }): Pattern {
  const { cats, stars, dayEls, xi, ji, dayNo } = opts
  const best = [...cats].sort((a, b) => b.value - a.value)[0]
  const need: Need = stars <= 2 || !best ? '平安' : CAT_NEED[best.name] ?? '好运'
  const avoid = dayEls.some((e) => ji.includes(e))
  const ok = (p: Pattern) => !ji.includes(p.el) && (!avoid || xi.length === 0 || xi.includes(p.el))
  let pool = PATTERNS.filter((p) => p.need === need && ok(p))
  if (!pool.length) pool = PATTERNS.filter(ok)
  if (!pool.length) pool = PATTERNS
  return pool[((dayNo % pool.length) + pool.length) % pool.length]
}
