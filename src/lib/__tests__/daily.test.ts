import { describe, expect, it } from 'vitest'
import { dayCalc, dayReading } from '../daily'
import { defaultMe } from '../profile'
import { normalizeData, emptyData } from '../store'

describe('今日页推算（按内置紫微盘）', () => {
  const chart = defaultMe().ziwei
  it('2026-12-04 壬子日：流日命宫在未（财帛），天梁化禄正落流日命宫，五星', () => {
    const f = dayCalc(chart, new Date(2026, 11, 4, 12))
    expect(f.pillar.text).toBe('壬子')
    expect(f.liuRi).toBe(7)
    expect(f.hua?.map((h) => h.branch)).toEqual([7, 2, 2, 10]) // 天梁未、紫微寅、天府寅、武曲戌
    expect(f.stars).toBe(5)
    const r = dayReading(f)
    expect(r.zw?.palace.n).toBe('财帛宫')
    expect(r.events).toHaveLength(5)
    expect(r.cats.map((c) => c.name)).toEqual(['感情', '学业', '财运', '身体', '人际'])
    expect(r.yi).toHaveLength(3)
    expect(r.hours.filter((h) => h.good)).toHaveLength(3)
  })
  it('签和对答案按日期保存，坏数据丢掉', () => {
    const n = normalizeData({ ...emptyData(), daily: { verdict: { '2026-12-01': 1, x: 2 }, qian: { '2026-12-01': 3, '2026-12-02': 'a' } } } as never)
    expect(n.daily).toEqual({ verdict: { '2026-12-01': 1 }, qian: { '2026-12-01': 3 }, gy: {}, dir: {} })
  })
})

describe('四化落疾厄宫的说法', () => {
  it('化科、化忌同落疾厄：先说要注意，再「好在」，不再出现「身体上有好名声」', () => {
    const chart = defaultMe().ziwei
    let seen = 0
    for (let k = 0; k < 120; k++) {
      const f = dayCalc(chart, new Date(2026, 11, 1 + k, 12))
      const body = dayReading(f).detail.find(([n]) => n === '身体')![1]
      expect(body).not.toContain('身体上有好名声')
      const js = f.hua?.flatMap((h, j) => (h.branch === 6 ? [j] : [])) ?? []
      if (js.includes(2) && js.includes(3)) { seen++; expect(body).toContain('身体容易有小状况，留个心。好在有点小毛病也容易找到对的办法') }
    }
    expect(seen).toBeGreaterThan(0)
  })
})
