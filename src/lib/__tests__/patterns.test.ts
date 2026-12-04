import { describe, expect, it } from 'vitest'
import { pickPattern, PATTERNS } from '../../data/patterns'

const cats = (top: string) => ['感情', '学业', '财运', '身体', '人际'].map((name) => ({ name, value: name === top ? 4.5 : 3 }))

describe('pickPattern', () => {
  it('财运最高的一天出招财的纹样', () => {
    const p = pickPattern({ cats: cats('财运'), stars: 4, dayEls: ['水', '水'], xi: ['金', '水'], ji: ['火', '土'], dayNo: 0 })
    expect(p.need).toBe('财')
  })
  it('星级低的日子求平安', () => {
    expect(pickPattern({ cats: cats('感情'), stars: 2, dayEls: ['水'], xi: ['金', '水'], ji: ['火', '土'], dayNo: 3 }).need).toBe('平安')
  })
  it('火土日只出金水的画，也不出忌神五行的画', () => {
    for (let d = 0; d < 30; d++) {
      const p = pickPattern({ cats: cats('感情'), stars: 4, dayEls: ['火', '土'], xi: ['金', '水'], ji: ['火', '土'], dayNo: d })
      expect(['金', '水']).toContain(p.el)
    }
    for (let d = 0; d < 30; d++) {
      const p = pickPattern({ cats: cats('学业'), stars: 4, dayEls: ['水', '木'], xi: ['金', '水'], ji: ['火', '土'], dayNo: d })
      expect(p.el).not.toBe('火')
    }
  })
  it('每张图都有对应的图片文件', async () => {
    const { existsSync } = await import('node:fs')
    for (const p of PATTERNS) expect(existsSync(`public/patterns/p${p.id}.jpg`)).toBe(true)
  })
})
