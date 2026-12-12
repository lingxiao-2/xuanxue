import { describe, expect, it } from 'vitest'
import { daysSince, englishStreak } from '../log'
import { backupText, emptyData, normalizeData, parseBackup, type AppData } from '../store'

// 2026-12-12 是周六
const sat = new Date(2026, 11, 12, 22)

describe('英语打卡', () => {
  it('没打过是 0', () => {
    expect(englishStreak([], sat)).toBe(0)
  })
  it('今天还没打，从昨天往回数', () => {
    expect(englishStreak(['2026-12-11', '2026-12-10'], sat)).toBe(2)
  })
  it('周日没练不算断', () => {
    expect(englishStreak(['2026-12-12', '2026-12-11', '2026-12-10', '2026-12-09', '2026-12-08', '2026-12-07', '2026-12-05'], sat)).toBe(7)
    expect(englishStreak(['2026-12-14', '2026-12-12'], new Date(2026, 11, 14, 9))).toBe(2)
  })
  it('平日漏一天就断', () => {
    expect(englishStreak(['2026-12-12', '2026-12-10'], sat)).toBe(1)
  })
})

describe('去欧洲', () => {
  it('开始那天算第 1 天', () => {
    expect(daysSince('2026-12-12', sat)).toBe(1)
    expect(daysSince('2026-12-01', sat)).toBe(12)
    expect(daysSince('2026-12-15', sat)).toBe(-2)
  })
  it('旧数据没有这两项时补上默认值', () => {
    const old: Partial<AppData> = { ...emptyData() }
    delete old.europe
    delete old.english
    const n = normalizeData(old as AppData)
    expect(n.europe).toEqual({ ieltsStart: '', saved: null, goal: 200000 })
    expect(n.english).toEqual({ days: [] })
  })
  it('备份导出再导入不丢', () => {
    const d: AppData = { ...emptyData(), europe: { ieltsStart: '2026-12-01', saved: 3500, goal: 180000 }, english: { days: ['2026-12-11', '2026-12-12'] } }
    expect(parseBackup(backupText(d))).toEqual(d)
  })
})
