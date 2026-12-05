import { describe, expect, it } from 'vitest'
import { adjustOf, adjustedStars, calibrate, featuresOf, topRules } from '../calibrate'
import { dayFortune } from '../fortune'
import { addDays } from '../ganzhi'
import { defaultMe } from '../profile'
import { normalizeData, emptyData } from '../store'
import { EVENTS, pickDays } from '../zeri'

const me = defaultMe()
const from = new Date(2026, 11, 4, 12)
const empty = calibrate([])

describe('择日', () => {
  it('每件事都挑得出好日子，好日子分数比要避开的高，每天都写了理由', () => {
    for (const e of EVENTS) {
      const r = pickDays(me, from, e, empty)
      expect(r.best.length).toBeGreaterThan(0)
      for (const p of r.best) expect(p.good.length).toBeGreaterThan(0)
      for (const p of r.avoid) expect(p.bad.length).toBeGreaterThan(0)
      if (r.avoid.length) expect(r.best.at(-1)!.score).toBeGreaterThan(r.avoid[0].score)
    }
  })
  it('挑出来的好日子，黄历不忌这件事，也不是破日', async () => {
    const { huangli } = await import('../huangli')
    for (const e of EVENTS) {
      for (const p of pickDays(me, from, e, empty).best) {
        const h = huangli(p.date)
        expect(e.hl.some((t) => h.ji.includes(t))).toBe(false)
        expect(h.zhiXing).not.toBe('破')
      }
    }
  })
  it('搬家不挑冲日', () => {
    const r = pickDays(me, from, EVENTS.find((e) => e.id === 'move')!, empty)
    for (const p of r.best) expect(p.o.tags.some((t) => t.includes('冲'))).toBe(false)
  })
})

describe('越用越准', () => {
  const days = Array.from({ length: 40 }, (_, i) => dayFortune(me, addDays(from, -i)))
  it('没反馈时不调', () => {
    expect(adjustOf(days[0], empty).adj).toBe(0)
  })
  it('冲日的日子一再说「其实更好」，冲日的日子往上调一级', () => {
    const fb = days.map((o) => (o.tags.some((t) => t.includes('冲')) ? { o, v: 0, dir: 1 } : { o, v: 1 }))
    const c = calibrate(fb)
    const ch = days.find((o) => o.tags.some((t) => t.includes('冲')))!
    expect(featuresOf(ch)).toContain('冲日')
    const a = adjustOf(ch, c)
    expect(a.adj).toBe(1)
    expect(a.why.join()).toContain('冲日')
    expect(adjustedStars(ch, c)).toBe(Math.min(5, ch.stars + 1))
    expect(topRules(c).best.every((s) => s.key !== '冲日')).toBe(true)
  })
  it('旧数据没有 dir 也能读', () => {
    const d = normalizeData({ ...emptyData(), daily: { verdict: { '2026-12-01': 1 }, qian: {} } } as never)
    expect(d.daily.dir).toEqual({})
  })
})
