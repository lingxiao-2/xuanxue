import { describe, expect, it } from 'vitest'
import { paipan } from '../bazi'
import { dayFortune, luckyHours } from '../fortune'
import { BRANCHES, dayPillar, parseYmd, STEMS } from '../ganzhi'
import { defaultMe } from '../profile'
import { buildScoreTable } from '../scoring'
import { liuPalaces } from '../ziwei'

const me = defaultMe()

describe('日柱', () => {
  it.each([
    ['2026-12-02', '庚戌'],
    ['2026-12-03', '辛亥'],
    ['2006-03-04', '壬辰'],
    ['2000-01-01', '戊午'],
  ])('%s = %s', (d, gz) => expect(dayPillar(parseYmd(d)).text).toBe(gz))

  it('不受时区影响：当地深夜 23:30 仍算当天', () => {
    expect(dayPillar(new Date(2026, 11, 2, 23, 30)).text).toBe('庚戌')
    expect(dayPillar(new Date(2026, 11, 3, 0, 10)).text).toBe('辛亥')
  })
})

describe('八字排盘（lunar-javascript）', () => {
  const c = paipan(me.birth)
  it('四柱 丙戌 庚寅 壬辰 甲辰', () => expect(c.pillars).toEqual(['丙戌', '庚寅', '壬辰', '甲辰']))
  it('女命阳年 → 逆排大运', () => {
    expect(c.qiyun.forward).toBe(false)
    expect(c.dayun.slice(0, 3).map((d) => d.ganzhi)).toEqual(['己丑', '戊子', '丁亥'])
  })
  it('农历生月二月、生时辰时(4)', () => {
    expect(c.lunarMonth).toBe(2)
    expect(c.hourBranch).toBe(4)
  })
})

describe('评分表自动生成（壬辰日主，喜金水忌火土，地支 戌寅辰辰）', () => {
  const t = buildScoreTable({ dayStem: 8, branches: [10, 2, 4, 4], xi: ['金', '水'], ji: ['火', '土'] })
  it('天干与手写表一致', () => {
    const want = { 甲: 1, 乙: 0, 丙: -1, 丁: -1, 戊: -1, 己: 0, 庚: 2, 辛: 2, 壬: 1, 癸: 0 }
    expect(Object.fromEntries(STEMS.map((s, i) => [s, t.stems[i].score]))).toEqual(want)
  })
  it('地支与手写表一致', () => {
    const want = { 子: 1, 丑: -1, 寅: 1, 卯: -1, 辰: -1, 巳: -1, 午: -2, 未: -1, 申: 1, 酉: 2, 戌: -2, 亥: 2 }
    expect(Object.fromEntries(BRANCHES.map((b, i) => [b, t.branches[i].score]))).toEqual(want)
  })
  it('关系标签', () => {
    expect(t.branches[10].tags).toContain('戌冲辰')
    expect(t.branches[9].tags).toContain('酉辰合')
    expect(t.branches[6].tags).toContain('寅午戌火局')
    expect(t.branches[11].tags).toContain('禄')
    expect(t.stems[3].tags).toContain('丁壬合')
  })
})

describe('星级', () => {
  it('2026-12-02 庚戌：庚 +2、戌 −2，总分 0 → 按评分表应为三星（需求里写的「两星」与评分表矛盾，以评分表为准）', () => {
    const f = dayFortune(me, parseYmd('2026-12-02'))
    expect(f.stemScore).toBe(2)
    expect(f.branchScore).toBe(-2)
    expect(f.total).toBe(0)
    expect(f.stars).toBe(3)
  })
  it('2026-12-03 辛亥：+2 +2 = 4 → 五星', () => expect(dayFortune(me, parseYmd('2026-12-03')).stars).toBe(5))
})

describe('紫微流日命宫（生月 2，生时 4）', () => {
  it.each([
    ['2026-11-30', '卯'],
    ['2026-12-01', '辰'],
    ['2026-12-02', '巳'],
  ])('%s → %s', (d, b) => expect(BRANCHES[liuPalaces(parseYmd(d), 2, 4).liuRi]).toBe(b))

  it('2026-11-30 为农历十月廿二，斗君在酉', () => {
    const r = liuPalaces(parseYmd('2026-11-30'), 2, 4)
    expect(r.lunar.month).toBe(10)
    expect(r.lunar.day).toBe(22)
    expect(BRANCHES[r.douJun]).toBe('酉')
  })

  it('当日四化落宫：2026-12-02 庚日 太阳化禄在命宫、天同化忌在夫妻', () => {
    const f = dayFortune(me, parseYmd('2026-12-02'))
    expect(f.ziwei!.hua.map((h) => [h.kind, h.star, h.palace?.name])).toEqual([
      ['化禄', '太阳', '命宫'], ['化权', '武曲', '兄弟'], ['化科', '天府', '田宅'], ['化忌', '天同', '夫妻'],
    ])
  })
})

describe('吉时', () => {
  it('辛亥日：去掉冲亥的巳时，取酉、亥', () => {
    const t = buildScoreTable({ dayStem: 8, branches: [10, 2, 4, 4], xi: ['金', '水'], ji: ['火', '土'] })
    const h = luckyHours(t, 11)
    expect(h.filter((x) => x.kind === 'good').map((x) => BRANCHES[x.branch])).toEqual(['酉', '亥'])
    expect(BRANCHES[h.find((x) => x.kind === 'caution')!.branch]).toBe('巳')
  })
})

describe('幸运色 / 方位 / 数字（喜金水）', () => {
  it('颜色 黑白银深蓝，方位 北西，数字 1 6 4 9', () => {
    const l = dayFortune(me, parseYmd('2026-12-03')).luck
    expect([...l.colors].sort()).toEqual(['白', '深蓝', '银', '黑'].sort())
    expect([...l.directions].sort()).toEqual(['北', '西'].sort())
    expect([...l.numbers].sort()).toEqual([1, 4, 6, 9])
  })
  it('火土重的日子主推水（黑）来压', () => {
    // 2026-12-08 丙辰：丙火、辰土都是忌
    const f = dayFortune(me, parseYmd('2026-12-08'))
    expect(f.pillar.text).toBe('丙辰')
    expect(f.luck.focus).toBe('水')
    expect(f.luck.outfit).toContain('黑')
  })
})

describe('会遇到什么事', () => {
  it('3–5 条，且包含流日四化的内容', () => {
    const f = dayFortune(me, parseYmd('2026-12-02'))
    expect(f.events.length).toBeGreaterThanOrEqual(3)
    expect(f.events.length).toBeLessThanOrEqual(5)
    expect(f.events.join('')).toContain('计划容易被临时打乱') // 戌冲辰
  })
})
