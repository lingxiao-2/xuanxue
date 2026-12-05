/**
 * 今日页顶部的吉祥纹样
 * 图片来自 dososo/chinese-traditional-patterns（CC BY-NC 4.0，署名、非商用），本项目只裁剪了局部
 * title 的字要在 public/fonts/mashanzheng-sub.woff2 里（只取了用到的字），加新口彩要重新取字
 * need：这张图讨的口彩属于哪一类；el：画面的五行（用来避开忌神）
 */
import type { Element } from '../lib/ganzhi'

export type Need = '平安' | '财' | '事业' | '感情' | '好运'
export interface Pattern { id: string; name: string; title: string; need: Need; el: Element; say: string }

export const PATTERNS: Pattern[] = [
  { id: '077', name: '宝瓶纹', title: '出入平安', need: '平安', el: '金', say: '瓶同平，进出平平安安' },
  { id: '062', name: '如意云纹', title: '万事如意', need: '平安', el: '水', say: '如意云起，诸事顺心' },
  { id: '061', name: '祥云纹', title: '祥云护佑', need: '平安', el: '水', say: '祥云在上，一路有人照应' },
  { id: '066', name: '浪花纹', title: '一帆风顺', need: '平安', el: '水', say: '乘浪而行，顺风顺水' },
  { id: '034', name: '鲤鱼纹', title: '锦鲤附体', need: '财', el: '水', say: '好运附身，所求皆有回应' },
  { id: '079', name: '铜钱纹', title: '财源广进', need: '财', el: '金', say: '钱币相连，进账不断' },
  { id: '078', name: '双钱纹', title: '好事成双', need: '财', el: '金', say: '双钱相扣，好事成对' },
  { id: '065', name: '水波纹', title: '财如流水', need: '财', el: '水', say: '钱如流水，源源不断' },
  { id: '021', name: '龙纹', title: '龙腾九霄', need: '事业', el: '金', say: '龙起于渊，事业往上走' },
  { id: '024', name: '凤鸟纹', title: '前程似锦', need: '事业', el: '火', say: '凤鸟展翅，前路光明' },
  { id: '002', name: '宝相花纹', title: '步步高升', need: '事业', el: '金', say: '宝相花开，一步高过一步' },
  { id: '014', name: '桃花纹', title: '桃花朵朵', need: '感情', el: '木', say: '桃花开，人缘好感都来' },
  { id: '015', name: '海棠纹', title: '花好月圆', need: '感情', el: '木', say: '海棠满枝，情意圆满' },
  { id: '035', name: '鸳鸯纹', title: '良缘天定', need: '感情', el: '水', say: '鸳鸯成对，好缘分自会来' },
  { id: '039', name: '蝴蝶纹', title: '蝶恋花开', need: '感情', el: '木', say: '蝶逐花开，心动有回应' },
  { id: '016', name: '荷叶纹', title: '心想事成', need: '感情', el: '水', say: '荷叶田田，所想皆能成' },
  { id: '036', name: '喜鹊纹', title: '喜上眉梢', need: '好运', el: '木', say: '喜鹊登梅，好消息将至' },
  { id: '001', name: '缠枝莲纹', title: '好运连连', need: '好运', el: '木', say: '莲枝相缠，好运一个接一个' },
  { id: '097', name: '双鱼莲花纹', title: '年年有余', need: '好运', el: '水', say: '双鱼戏莲，年年有余' },
]

/** 书法字体子集里收的字（public/fonts/mashanzheng-sub.woff2 就是按这串字从 Google Fonts 取的） */
export const FONT_CHARS = '出入平安万事如意祥云护佑一帆风顺锦鲤附体财源广进好成双流水龙腾九霄前程似步高升桃花朵月圆良缘天定蝶恋开心想喜上眉梢运连年有余辞旧迎新春大吉元宵团端午康七夕中秋快乐除节立清明夏小暑寒露冬雨惊蛰分谷满芒种至处白霜降雪生日宜忌粉红妃色品海棠石榴樱银绯胭脂朱丹彤茜火嫣洋炎赤绾枣檀酡颜鹅黄鸭草杏橘橙姜缃棕绿琥珀栌香嫩柳竹青葱倩油碧翡翠卵蟹壳豆玉缥艾松柏蓝靛蔚宝灰藏黛紫绀莲群丁藕荷苍淡湖象牙缟素荼鱼肚莹铅玄漆黑墨金老乌铜'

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
