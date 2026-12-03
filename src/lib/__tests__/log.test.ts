import { describe, expect, it } from 'vitest'
import { accuracyAll, badMoodSpend, dayPassed, dayRate, dietSummary, monthGrid, monthlyBalance, moodByDay, savingsMarks, savingsTotal, spendByCategory, starMoodCompare, streak } from '../log'
import { defaultCheckin, defaultSavings, emptyData, normalizeData, parseBackup, backupText, type AppData, type MealEntry, type Savings } from '../store'

const sav = (entries: Savings['entries']): Savings => ({ ...defaultSavings(), entries })
const e = (date: string, amount: number, category = '其他', mood?: 1 | 2 | 3 | 4 | 5) => ({ id: date + amount, date, amount, note: '', category, mood })

describe('攒钱', () => {
  it('总额 = 起始 + 各笔', () => {
    expect(savingsTotal(sav([]))).toBe(30000)
    expect(savingsTotal(sav([e('2026-11-01', 5000), e('2026-11-03', -320)]))).toBe(34680)
  })
  it('刻度含 5 万、10 万和自定目标', () => {
    expect(savingsMarks({ ...defaultSavings(), goals: [{ id: 'a', name: '', amount: 80000 }] })).toEqual([50000, 80000, 100000])
  })
  it('按月累计，空月份沿用上月', () => {
    const s = sav([e('2026-09-10', 1000), e('2026-11-02', -200), e('2026-11-20', 500)])
    expect(monthlyBalance(s, new Date(2026, 11, 3))).toEqual([
      { month: '2026-09', total: 31000 },
      { month: '2026-10', total: 31000 },
      { month: '2026-11', total: 31300 },
      { month: '2026-12', total: 31300 },
    ])
  })
  it('分类花销、心情差时的花销', () => {
    const list = [e('2026-12-01', -100, '吃饭', 2), e('2026-12-02', -300, '衣服', 1), e('2026-12-02', -50, '吃饭', 4), e('2026-11-30', -999, '衣服', 1), e('2026-12-02', 800)]
    expect(spendByCategory(list, '2026-12')).toEqual([{ category: '衣服', amount: 300 }, { category: '吃饭', amount: 150 }])
    expect(badMoodSpend(list, '2026-12')).toEqual({ bad: 400, all: 450, count: 2, share: 89 })
  })
})

describe('打卡', () => {
  const c = defaultCheckin() // 7 项
  const ids = (n: number) => c.items.slice(0, n).map((i) => i.id)
  it('60% 以上达标：7 项做 5 项达标，4 项不达标', () => {
    const x = { ...c, days: { '2026-12-01': ids(5), '2026-12-02': ids(4) } }
    expect(dayRate(x, '2026-12-01')).toBeCloseTo(5 / 7)
    expect(dayPassed(x, '2026-12-01')).toBe(true)
    expect(dayPassed(x, '2026-12-02')).toBe(false)
  })
  it('5 项里做 3 项正好 60%，算达标', () => {
    const x = { items: c.items.slice(0, 5), days: { '2026-12-01': ids(3) } }
    expect(dayPassed(x, '2026-12-01')).toBe(true)
  })
  it('连续天数：今天没做完不算断', () => {
    const x = { ...c, days: { '2026-11-29': ids(7), '2026-11-30': ids(5), '2026-12-01': ids(6), '2026-12-02': ids(1) } }
    expect(streak(x, new Date(2026, 11, 2))).toBe(3)
    expect(streak(x, new Date(2026, 11, 1))).toBe(3)
    expect(streak(x, new Date(2026, 11, 4))).toBe(0)
  })
  it('月历从周一开始', () => {
    const g = monthGrid(2026, 11) // 2026-12-01 是周二
    expect(g[0]).toBeNull()
    expect(g[1]?.getDate()).toBe(1)
    expect(g.length).toBe(1 + 31)
  })
})

describe('饮食', () => {
  const m = (tags: MealEntry['tags']): MealEntry => ({ id: String(Math.random()), date: '2026-12-03', slot: '午餐', text: '', tags })
  it('缺蛋白质时提醒补', () => {
    expect(dietSummary([m(['veg', 'fruit'])])).toBe('蛋白质少，下一餐补个鸡蛋或一杯牛奶。')
  })
  it('都齐了', () => {
    expect(dietSummary([m(['protein', 'veg']), m(['fruit'])])).toContain('挺均衡')
  })
  it('主食偏多、太油', () => {
    expect(dietSummary([m(['protein', 'veg', 'fruit', 'carb']), m(['carb', 'heavy'])])).toBe('主食连着偏多，下一餐少半碗；吃得偏咸偏油，多喝点水，下一餐清淡。')
  })
  it('没记', () => expect(dietSummary([])).toBe('今天还没记。'))
})

describe('心情', () => {
  it('按天平均，一天多条', () => {
    const at = (d: number, h: number) => new Date(2026, 11, d, h).toISOString()
    const r = moodByDay([{ id: 'a', at: at(1, 9), level: 5, text: '', tags: [] }, { id: 'b', at: at(1, 20), level: 2, text: '', tags: [] }], [new Date(2026, 11, 1), new Date(2026, 11, 2)])
    expect(r).toEqual([{ key: '2026-12-01', avg: 3.5, count: 2 }, { key: '2026-12-02', avg: null, count: 0 }])
  })
  it('高星低星对照', () => {
    expect(starMoodCompare([{ stars: 5, avg: 4 }, { stars: 4, avg: 3 }, { stars: 1, avg: 2 }, { stars: 3, avg: 5 }, { stars: 2, avg: null }])).toEqual({ hi: 3.5, hiN: 2, lo: 2, loN: 1 })
  })
})

describe('准确率汇总', () => {
  it('合并多来源', () => {
    const r = accuracyAll([{ name: '塔罗', items: [{ accurate: true }, { accurate: false }, { accurate: null }] }, { name: '梅花', items: [{ accurate: true }] }])
    expect(r.rate).toBe(67)
    expect(r.rows[0]).toEqual({ name: '塔罗', total: 3, marked: 2, hit: 1, rate: 50 })
  })
})

describe('备份', () => {
  it('导出再导入不丢东西', () => {
    const d: AppData = { ...emptyData(), moods: [{ id: 'm', at: '2026-12-01T01:00:00.000Z', level: 4, text: '<b>x</b>', tags: ['心理状态'] }] }
    expect(parseBackup(backupText(d))).toEqual(d)
  })
  it('旧数据补齐新字段', () => {
    const oldMe = { ...emptyData().profiles[0], name: '我', charts: {}, raw: {} }
    const old = { version: 1, profiles: [oldMe], activeProfileId: 'me', tarot: [], meihua: [] } as unknown as AppData
    const n = normalizeData(old)
    expect(n.savings.start).toBe(30000)
    expect(n.checkin.items.length).toBe(7)
    // 旧的「我」没导入过命盘：补上内置命盘、改成昵称，也就不再弹引导
    expect(n.profiles[0].name).toBe('聆聆聆')
    expect(Object.keys(n.profiles[0].charts).length).toBe(5)
    expect(n.guide.done).toBe(true)
  })
  it('认不出的文件报错', () => {
    expect(() => parseBackup('{}')).toThrow('没有档案')
    expect(() => parseBackup('abc')).toThrow('JSON')
  })
})

describe('本人档案升级', () => {
  it('自己改过的名字、导入过的盘不动', () => {
    const p = { ...emptyData().profiles[0], name: '小聆', charts: { bazi: emptyData().profiles[0].charts.bazi } }
    const n = normalizeData({ ...emptyData(), profiles: [p] })
    expect(n.profiles[0].name).toBe('小聆')
    expect(Object.keys(n.profiles[0].charts)).toEqual(['bazi'])
  })
})
