import { describe, expect, it } from 'vitest'
import { lahiri, moonSidereal, NAKSHATRA, vedicDay } from '../vedicDaily'
import type { VedicChart } from '../parsers/vedic'

describe('印占流日', () => {
  it('出生时刻月亮与导出数据一致（白羊 14°13′，胃宿）', () => {
    const d = new Date('2006-03-04T00:13:00Z')
    expect(lahiri(d)).toBeCloseTo(23.943, 2)
    const lon = moonSidereal(d)
    expect(Math.abs(lon - (14 + 13 / 60))).toBeLessThan(0.05)
    expect(NAKSHATRA[Math.floor(lon / (360 / 27))][0]).toBe('胃宿')
  })

  it('本命星宿当天算 Janma，月亮回到本命星座算第 1 宫', () => {
    const v = { planets: [{ name: 'Moon', sign: 1, house: 2, deg: 14.22, retro: false, nakshatra: '胃宿', pada: 1 }] } as unknown as VedicChart
    const day = vedicDay(v, new Date(2006, 2, 4))!
    expect(day.nakshatra).toBe('胃宿')
    expect(day.tara.en).toBe('Janma')
    expect(day.chandraHouse).toBe(1)
  })
})
