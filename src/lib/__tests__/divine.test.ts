import { describe, expect, it } from 'vitest'
import { match } from '../match'
import { castByNumbers, castByTime, castByTimeNumbers, hexagram, TRIGRAMS } from '../meihua'
import { natal } from '../natal'
import { defaultMe, newProfile } from '../profile'
import { card, draw, lifeNumber, natalTarot, randInt, shuffle } from '../tarot'
import { CARDS } from '../tarot-data'

describe('塔罗', () => {
  it('78 张，名字不重复', () => {
    expect(CARDS).toHaveLength(78)
    expect(new Set(CARDS.map((c) => c.name)).size).toBe(78)
    expect(CARDS.every((c) => c.up && c.rev)).toBe(true)
    expect(card(15).name).toBe('恶魔')
    expect(card(77).name).toBe('星币国王')
  })
  it('本命塔罗', () => {
    const a = natalTarot('20060304')
    expect([a.personality, card(a.personality).name, a.soul, card(a.soul).name]).toEqual([15, '恶魔', 6, '恋人'])
    const b = natalTarot('20060206')
    expect([b.personality, card(b.personality).name, b.soul, card(b.soul).name]).toEqual([16, '高塔', 7, '战车'])
    // 各位和为 22 记作愚人，灵魂牌 2+2=4 皇帝
    expect(natalTarot('20091118')).toEqual({ personality: 0, soul: 4 })
    // 和大于 22 再相加：1+9+9+9+1+2+2+9=42 → 6
    expect(natalTarot('19991229')).toEqual({ personality: 6, soul: 6 })
  })
  it('生命灵数', () => {
    expect(lifeNumber('20060304')).toBe(6)
    expect(lifeNumber('19900101')).toBe(3)
    expect(lifeNumber('19920101')).toBe(5)
    expect(lifeNumber('19290101')).toBe(5)
    expect(lifeNumber('20000209')).toBe(4)
    expect(lifeNumber('19890101')).toBe(11)
  })
  it('洗牌是排列、抽牌不重复', () => {
    const s = shuffle(CARDS.map((c) => c.id))
    expect([...s].sort((x, y) => x - y)).toEqual(CARDS.map((c) => c.id))
    const d = draw('sbs')
    expect(d.map((x) => x.position)).toEqual(['现状', '阻碍', '建议'])
    expect(new Set(d.map((x) => x.id)).size).toBe(3)
  })
  it('随机数无偏（拒绝采样）', () => {
    let k = 0
    const seq = [0xffffffff, 5]
    expect(randInt(3, () => seq[k++])).toBe(2)
    for (let i = 0; i < 200; i++) {
      const v = randInt(78)
      expect(v >= 0 && v < 78).toBe(true)
    }
  })
})

describe('梅花易数', () => {
  it('卦名', () => {
    expect(hexagram(5, 7).name).toBe('水地比')
    expect(hexagram(0, 0).name).toBe('乾为天')
    expect(TRIGRAMS[5].name).toBe('坎')
  })
  it('报数 6、8 → 水地比，二爻动', () => {
    const r = castByNumbers(6, 8)
    expect(r.ben.name).toBe('水地比')
    expect(r.moving).toBe(2)
    expect(r.bian.name).toBe('坎为水')
    expect(TRIGRAMS[r.ti].name).toBe('坎')
    expect(TRIGRAMS[r.yong].name).toBe('坤')
    expect(r.relation).toBe('用克体')
  })
  it('时间起卦：午年十月廿一酉时 = 水地比，上爻动', () => {
    const r = castByTimeNumbers(6, 10, 21, 9)
    expect(r.ben.name).toBe('水地比')
    expect(r.moving).toBe(6)
    const r2 = castByTime(new Date(2026, 10, 29, 18, 0))
    expect(r2.ben.name).toBe('水地比')
    expect(r2.moving).toBe(6)
    expect(r2.bian.name).toBe('风地观')
    expect(r2.hu.name).toBe('山地剥')
    expect(r2.cuo.name).toBe('火天大有')
    expect(r2.zong.name).toBe('地水师')
    // 上爻动 → 上卦坎为用、下卦坤为体；坤土克坎水 = 体克用
    expect(TRIGRAMS[r2.ti].name).toBe('坤')
    expect(r2.relation).toBe('体克用')
    // 亥月（立冬后）水旺，土为囚
    expect(r2.tiWang).toBe('囚')
    // 体克用：应期中等；坤土体，生体为火（巳午），比和为土（辰戌丑未）
    expect(r2.yingqi.speed).toBe('中等')
    expect(r2.yingqi.n).toBe(6 + 8)
    expect(r2.yingqi.key.map((k) => [k.element, k.branches])).toEqual([['火', '巳午'], ['土', '丑辰未戌']])
  })
  it('应期：快慢、凶事取克体、行立坐卧折算', () => {
    // 报数 6、8：坎水体被坤土克 → 偏慢，先取克体的土
    const r = castByNumbers(6, 8, { posture: '行' })
    expect(r.yingqi.speed).toBe('偏慢')
    expect(r.yingqi.key[0].element).toBe('土')
    expect(r.yingqi.key[1].element).toBe('金')
    expect(r.yingqi.n).toBe(7)
    expect(castByNumbers(6, 8, { posture: '坐' }).yingqi.n).toBe(28)
    // 报数 1、8：天地否，3 爻动 → 下卦坤土为用、上卦乾金为体，土生金 = 用生体，最快
    const t = castByNumbers(1, 8)
    expect(t.ben.name).toBe('天地否')
    expect(t.moving).toBe(3)
    expect(t.relation).toBe('用生体')
    expect(t.yingqi.speed).toBe('最快')
    expect(t.yingqi.key.map((k) => k.element)).toEqual(['土', '金'])
  })
})

describe('合盘 / 本命小档案', () => {
  const me = defaultMe()
  const other = { ...newProfile('小林'), birth: { date: '2006-02-06', time: '12:00', gender: 'female' as const }, xi: ['木' as const], ji: [] }
  it('合盘给出分数和依据', () => {
    const m = match(me, other)
    expect(m.score).toBeGreaterThanOrEqual(20)
    expect(m.score).toBeLessThanOrEqual(98)
    expect(m.points.length).toBeGreaterThanOrEqual(2)
    expect(m.points.every((p) => p.text.length > 4)).toBe(true)
  })
  it('本命小档案', () => {
    const n = natal(me)
    expect(n.lifeNumber).toBe(6)
    expect(n.tarot.personality.name).toBe('恶魔')
    expect(n.tarot.soul.name).toBe('恋人')
    expect(n.animal).toBe('狗')
    // 壬日 天乙贵人 卯巳
    expect(n.guiren.map((g) => g.animal)).toEqual(['兔', '蛇'])
    // 戌：六合卯，三合寅午
    expect(n.harmony.map((h) => h.animal)).toEqual(['兔', '虎', '马'])
    expect(n.clash).toBe('龙')
    expect(n.luck.colors).toEqual(['白', '银', '黑', '深蓝'])
  })
})
