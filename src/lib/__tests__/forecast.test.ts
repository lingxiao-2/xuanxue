import { describe, expect, it } from 'vitest'
import { monthLines, weekAhead, yearGz, yearLines } from '../forecast'
import { candles, DEFAULT_WEIGHTS, planetScore, yearScore, zwdsPart } from '../kline'
import { applyImport, defaultMe } from '../profile'
import { defaultZiweiChart } from '../ziwei'
import { importText } from '../parsers'
import vedicTxt from '../../data/my-charts/vedic.txt?raw'
import zwdsTxt from '../../data/my-charts/zwds.txt?raw'

const me = defaultMe()
/** 没导入任何盘、只有手填出生信息的档案 */
const bare = { ...me, charts: {}, raw: {}, ziwei: defaultZiweiChart() }
const full = applyImport(applyImport(me, importText(zwdsTxt), false), importText(vedicTxt), false)

describe('周 / 月 / 年', () => {
  it('下周 7 天每天一句', () => {
    const w = weekAhead(me, new Date(2026, 11, 4))
    expect(w).toHaveLength(7)
    expect(w[0].date).toBe('2026-12-04')
    expect(w[0].line).toMatch(/宜.+忌/)
  })
  it('流月按节气：2027 年 3 月是癸卯月，惊蛰起', () => {
    const m = monthLines(me, 2027)
    expect(m).toHaveLength(12)
    expect(m[2].gz).toBe('癸卯')
    expect(m[2].jie).toBe('惊蛰 3.6 起')
    expect(m[1].gz).toBe('壬寅')
  })
  it('有印占就带子限', () => {
    expect(monthLines(full, 2027)[0].dasha).toMatch(/子限/)
    expect(monthLines(bare, 2027)[0].dasha).toBeUndefined()
  })
  it('流年干支、紫微流年命宫', () => {
    expect(yearGz(2027)).toBe('丁未')
    const y = yearLines(me, 2027, 10)
    expect(y.map((x) => x.gz).slice(0, 3)).toEqual(['丁未', '戊申', '己酉'])
    // 默认盘未宫是财帛（天梁）；丁年：太阴禄（卯官禄）、天同权（酉夫妻）、天机科（丑福德）、巨门忌（巳迁移）
    expect(y[0].ziwei?.palace).toBe('财帛')
    expect(y[0].ziwei?.hua.map((h) => h.palace)).toEqual(['官禄', '夫妻', '福德', '迁移'])
  })
})

describe('人生 K 线', () => {
  it('壬水日主喜金水：土星主限落 6/8/12 宫会是负分', () => {
    expect(planetScore({ planets: [{ name: 'Saturn', house: 8 }] } as never, '土星')).toBe(-1)
    expect(planetScore({ planets: [{ name: 'Jupiter', house: 9 }] } as never, '木星')).toBe(1)
    expect(planetScore({ planets: [{ name: 'Mercury', house: 3 }] } as never, '水星')).toBe(0.5)
  })
  it('只有八字时只算大运和流年，值在 0–100', () => {
    const s = yearScore(bare, 2030)
    expect(Object.keys(s.parts).sort()).toEqual(['bazi', 'year'])
    expect(s.value).toBeGreaterThanOrEqual(0)
    expect(s.value).toBeLessThanOrEqual(100)
  })
  it('导入紫微和印占后四项都有', () => {
    expect(zwdsPart(full, 2030)).not.toBeNull()
    expect(Object.keys(yearScore(full, 2030).parts).sort()).toEqual(['bazi', 'vedic', 'year', 'zwds'])
  })
  it('五年一根，按日历对齐，开收高低一致', () => {
    const c = candles(me, DEFAULT_WEIGHTS, 80)
    expect(c[0].from).toBe(2006)
    expect(c[0].to).toBe(2009)
    expect(c[1].from).toBe(2010)
    expect(c[c.length - 1].to).toBe(2086)
    for (const k of c) {
      expect(k.high).toBeGreaterThanOrEqual(Math.max(k.open, k.close))
      expect(k.low).toBeLessThanOrEqual(Math.min(k.open, k.close))
    }
  })
  it('权重为 0 的项不影响结果', () => {
    const a = yearScore(full, 2031, { bazi: 0, zwds: 0, vedic: 0, year: 100 })
    const b = yearScore(bare, 2031, { bazi: 0, zwds: 0, vedic: 0, year: 100 })
    expect(a.value).toBe(b.value)
  })
})

describe('内置本人命盘', () => {
  it('默认档案叫聆聆聆，五种盘都已导入', () => {
    expect(me.name).toBe('聆聆聆')
    expect(Object.keys(me.charts).sort()).toEqual(['bazi', 'vedic', 'western', 'zhengyu', 'zwds'])
    expect(me.importIssues).toEqual([])
    expect(me.ziwei?.daxian?.length).toBeGreaterThan(0)
  })
})
