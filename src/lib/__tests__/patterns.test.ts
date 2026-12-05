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
  it('编号不重复', () => {
    expect(new Set(PATTERNS.map((p) => p.id)).size).toBe(PATTERNS.length)
  })
})

describe('specialDay', async () => {
  const { specialDay, SPECIAL_TITLES } = await import('../../data/special')
  const { FONT_CHARS } = await import('../../data/patterns')
  it('节日、节气、生日', () => {
    expect(specialDay(new Date(2027, 1, 6, 12))?.title).toBe('新春大吉')
    expect(specialDay(new Date(2026, 11, 22, 12))?.title).toBe('冬至')
    expect(specialDay(new Date(2026, 11, 4, 12))).toBeNull()
    expect(specialDay(new Date(2027, 2, 9, 12), '2003-03-09')?.title).toBe('生日快乐')
  })
  it('所有口彩的字都在书法字体子集里', () => {
    for (const t of [...PATTERNS.map((p) => p.title), ...SPECIAL_TITLES, '宜忌']) for (const c of t) expect(FONT_CHARS).toContain(c)
  })
})

describe('本命色 · 每日一句', async () => {
  const { COLORS, pickColor } = await import('../../data/colors')
  const { POEMS, pickPoem } = await import('../../data/poems')
  const { FONT_CHARS } = await import('../../data/patterns')
  it('本命色只从喜用里挑', () => {
    for (let n = 0; n < 60; n++) expect(['金', '水']).toContain(pickColor(['金', '水'], 20000 + n)[2])
  })
  it('色名都在书法字子集里', () => {
    for (const c of COLORS) for (const ch of c[0]) expect(FONT_CHARS).toContain(ch)
  })
  it('五类都有诗，没有长寿、子孙这类', () => {
    for (const k of ['财', '事业', '感情', '平安', '好运']) {
      expect(POEMS[k].length).toBeGreaterThan(8)
      expect(pickPoem(k, -3)).toBeTruthy()
    }
    expect(JSON.stringify(POEMS)).not.toMatch(/寿|子孙|多子/)
  })
})

describe('天气入画', async () => {
  const { wxKind, wxText } = await import('../weather')
  it('天气代码对上画法', () => {
    expect(wxKind(63, true)).toBe('rain')
    expect(wxKind(73, false)).toBe('snow')
    expect(wxKind(0, true)).toBe('sun')
    expect(wxKind(1, false)).toBe('moon')
    expect(wxKind(45, true)).toBe('fog')
    expect(wxKind(95, true)).toBe('storm')
    expect(wxText(63)).toBe('中雨')
  })
})

describe('倪师解读', async () => {
  const { niKey } = await import('../../components/NiReading')
  const { defaultMe } = await import('../profile')
  it('生日、时辰序号、性别拼出数据集里的键', () => {
    expect(niKey(defaultMe())).toBe('2006-03-04-4-female')
  })
})

describe('每日一识', async () => {
  const { dailyZhishi, huangli } = await import('../huangli')
  const { dayPillar, addDays } = await import('../ganzhi')
  it('连续 60 天每天都有内容，五类都轮到', () => {
    const topics = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const d = addDays(new Date(2026, 11, 5, 12), i)
      const z = dailyZhishi(d, dayPillar(d).text, 20000 + i)
      expect(z.text.length).toBeGreaterThan(12)
      topics.add(z.topic.split(' · ')[0])
    }
    expect(topics.size).toBe(5)
  })
  it('黄历：2026-12-05 是满日、玉堂黄道', () => {
    const h = huangli(new Date(2026, 11, 5, 12))
    expect(h.zhiXing).toBe('满')
    expect(h.shen).toBe('玉堂')
    expect(h.huangDao).toBe(true)
  })
})
