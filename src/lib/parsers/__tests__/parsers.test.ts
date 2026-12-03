import { describe, expect, it } from 'vitest'
import { paipan } from '../../bazi'
import { parseBazi } from '../bazi'
import { birthFromImport, importText, splitExports } from '../index'
import { currentDasha, parseVedic } from '../vedic'
import { parseWestern } from '../western'
import { parseZhengyu } from '../zhengyu'
import { parseZwds } from '../zwds'

import baziTxt from '../../../data/my-charts/bazi.txt?raw'
import vedicTxt from '../../../data/my-charts/vedic.txt?raw'
import westernTxt from '../../../data/my-charts/western.txt?raw'
import zhengyuTxt from '../../../data/my-charts/zhengyu.txt?raw'
import zwdsTxt from '../../../data/my-charts/zwds.txt?raw'

const FX: Record<string, string> = { 'bazi.txt': baziTxt, 'vedic.txt': vedicTxt, 'western.txt': westernTxt, 'zhengyu.txt': zhengyuTxt, 'zwds.txt': zwdsTxt }
const fx = (n: string) => FX[n]

describe('西占', () => {
  const r = parseWestern(fx('western.txt'))
  const w = r.data
  it('无问题', () => expect(r.issues).toEqual([]))
  it('基础信息', () => {
    expect(w.birth).toEqual({ date: '2006-03-04', time: '08:13' })
    expect(w.lng).toBeCloseTo(117.77, 2)
    expect(w.lat).toBeCloseTo(35.909, 2)
    expect(w.houseSystem).toMatch(/Placidus/)
  })
  it('行星', () => {
    expect(w.planets).toHaveLength(16)
    expect(w.planets[0]).toMatchObject({ name: '太阳', sign: 12, house: 12, retro: false })
    expect(w.planets[0].deg).toBeCloseTo(13 + 17 / 60)
    expect(w.planets.find((p) => p.name === '水星')).toMatchObject({ retro: true, dignity: '陷落' })
    expect(w.planets.find((p) => p.name === '上升点')).toMatchObject({ sign: 1 })
  })
  it('宫头与相位', () => {
    expect(w.cusps).toHaveLength(12)
    expect(w.cusps[9]).toMatchObject({ house: 10, sign: 10 })
    expect(w.aspects).toHaveLength(29)
    expect(w.aspects[0]).toMatchObject({ a: '太阳', type: '六合', b: '月亮' })
    expect(w.aspects[0].orb).toBeCloseTo(5 + 7 / 60)
  })
  it('缺段时只报那一段', () => {
    const t = fx('western.txt').replace(/=== 本命 · 行星 ===[\s\S]*?(?==== 本命 · 宫位)/, '')
    const r2 = parseWestern(t)
    expect(r2.issues.map((i) => i.section)).toEqual(['本命\\s*·\\s*行星'])
    expect(r2.data.cusps).toHaveLength(12)
  })
})

describe('印占', () => {
  const r = parseVedic(fx('vedic.txt'))
  const v = r.data
  it('无问题', () => expect(r.issues).toEqual([]))
  it('D1 主星（跳过 D2 和虚点）', () => {
    expect(v.planets).toHaveLength(13)
    expect(v.planets[1]).toMatchObject({ name: 'Moon', sign: 1, house: 2, nakshatra: '胃宿', pada: 1, lord: 'Venus' })
    expect(v.planets.find((p) => p.name === 'Mercury')?.retro).toBe(true)
    expect(v.planets.some((p) => p.name === 'Dhuma')).toBe(false)
  })
  it('月宿、Karaka、SAV', () => {
    expect(v.moonNakshatra).toEqual({ cn: '胃宿', en: 'Bharani', pada: 1 })
    expect(v.karakas.find((k) => k.code === 'AK')?.planet).toBe('Jupiter')
    expect(v.karakas.find((k) => k.code === 'DK')?.planet).toBe('Mercury')
    expect(v.sav).toEqual([30, 20, 34, 26, 25, 35, 25, 21, 30, 32, 29, 30])
  })
  it('大运：当前主限太阳、子限木星', () => {
    expect(v.dasha).toHaveLength(9)
    expect(v.dasha[0].subs).toHaveLength(9)
    const c = currentDasha(v, '2026-12-03')
    expect(c.main).toMatchObject({ lord: '太阳', start: '2024-11-06', end: '2030-11-07' })
    expect(c.sub).toMatchObject({ lord: '木星', start: '2026-11-25', end: '2027-09-13' })
  })
  it('Yogas、Arudha', () => {
    expect(v.yogas).toHaveLength(10)
    expect(v.yogas[0]).toMatchObject({ name: '象狮瑜伽', en: 'GajaKesari', tags: ['raja', 'lunar'] })
    expect(v.arudha.find((a) => a.key === 'AL')).toEqual({ key: 'AL', sign: 2, house: 3 })
    expect(v.arudha.find((a) => a.key === 'UL')).toEqual({ key: 'UL', sign: 9, house: 10 })
  })
  it('几百 KB 的文件也能快速跳过', () => {
    const filler = Array.from({ length: 300 }, (_, i) => `=== 分盘 X${i} ===\n` + '  - Sun 星座:1 宫位:1 度数:1°1\' 星宿:娄宿 Pada:1\n'.repeat(40)).join('')
    const big = fx('vedic.txt') + filler
    expect(big.length).toBeGreaterThan(400_000)
    const t0 = Date.now()
    const r2 = parseVedic(big)
    expect(Date.now() - t0).toBeLessThan(1500)
    expect(r2.data.planets).toHaveLength(13)
  })
})

describe('紫微', () => {
  const r = parseZwds(fx('zwds.txt'))
  const z = r.data
  it('无问题', () => expect(r.issues).toEqual([]))
  it('基础', () => {
    expect(z.gender).toBe('female')
    expect(z.pillars).toEqual(['丙戌', '庚寅', '壬辰', '甲辰'])
    expect(z.mingZhu).toBe('巨门')
    expect(z.shenZhu).toBe('文昌')
    expect(z.chart.mingGong).toBe(11)
    expect(z.chart.shenGong).toBe(7)
    expect(z.chart.wuxingJu).toBe('木')
    expect(z.chart.birthSihua).toEqual(['天同', '天机', '文昌', '廉贞'])
    expect(z.chart.birthLunarMonth).toBe(2)
    expect(z.chart.birthHourBranch).toBe(4)
  })
  it('十二宫', () => {
    const ps = z.chart.palaces
    expect(ps).toHaveLength(12)
    const by = (b: number) => ps.find((p) => p.branch === b)!
    expect(by(11)).toMatchObject({ name: '命宫', ganzhi: '己亥', majorStars: ['太阳'] })
    expect(by(11).brightness?.['太阳']).toBe('陷')
    expect(by(2).majorStars).toEqual(['紫微', '天府'])
    expect(by(6)).toMatchObject({ name: '疾厄', majorStars: ['廉贞', '天相'] })
    expect(by(6).minorStars).toContain('文昌')
    expect(by(8).minorStars).toContain('文曲')
    expect(by(5).minorStars).toContain('左辅')
    expect(by(9).minorStars).toContain('右弼')
    expect(by(7)).toMatchObject({ name: '财帛', isBody: true })
    expect(by(4).name).toBe('交友')
    expect(z.geju['命宫']).toContain('日月反背')
  })
  it('与默认盘的主星一致', async () => {
    const { defaultZiweiChart } = await import('../../ziwei')
    const d = defaultZiweiChart()
    for (const p of d.palaces) {
      const q = z.chart.palaces.find((x) => x.branch === p.branch)!
      expect(q.name).toBe(p.name)
      expect(q.majorStars).toEqual(p.majorStars)
    }
  })
  it('大限', () => {
    expect(z.chart.daxian).toHaveLength(12)
    expect(z.chart.daxian![1]).toEqual({ ganzhi: '戊戌', branch: 10, ageFrom: 13, ageTo: 22, startYear: 2018 })
  })
  it('某一宫坏了只报那一宫', () => {
    const t = fx('zwds.txt').replace(/=== 十二宫·兄弟宫 ===\n[^\n]+\n/, '=== 十二宫·兄弟宫 ===\n乱码\n').replace(/- (武曲|天刑|台辅|华盖) 戌.*\n/g, '')
    const r2 = parseZwds(t)
    expect(r2.issues.map((i) => i.section)).toContain('十二宫·兄弟宫')
    expect(r2.data.chart.palaces).toHaveLength(12)
  })
})

describe('八字', () => {
  const r = parseBazi(fx('bazi.txt'))
  const b = r.data
  it('无问题', () => expect(r.issues).toEqual([]))
  it('四柱与真太阳时', () => {
    expect(b.pillars.map((p) => p.ganzhi)).toEqual(['丙戌', '庚寅', '壬辰', '甲辰'])
    expect(b.pillars[0]).toMatchObject({ stemShishen: '才', branchShishen: '杀', hidden: ['戊', '辛', '丁'] })
    expect(b.pillars[2].shensha).toContain('魁罡')
    expect(b.solarTime).toEqual({ date: '2006-03-04', time: '07:52' })
  })
  it('大运与本地排盘一致', () => {
    expect(b.qiyun).toEqual({ year: 2015, month: 7 })
    expect(b.dayun).toHaveLength(12)
    const local = paipan({ date: '2006-03-04', time: '08:13', gender: 'female' })
    expect(b.dayun.slice(0, 8).map((d) => d.ganzhi)).toEqual(local.dayun.slice(0, 8).map((d) => d.ganzhi))
    expect(b.dayun[0].startYear).toBe(local.dayun[0].startYear)
  })
})

describe('七政四余', () => {
  const r = parseZhengyu(fx('zhengyu.txt'))
  const z = r.data
  it('无问题', () => expect(r.issues).toEqual([]))
  it('命身、行星、大限、格局', () => {
    expect(z.ming).toEqual({ branch: 10, xiu: '壁' })
    expect(z.shen).toEqual({ branch: 9, xiu: '娄' })
    expect(z.stars.find((s) => s.name === '太阳')).toMatchObject({ branch: 11, house: 12, xiu: '危' })
    expect(z.stars.find((s) => s.name === '月亮')?.state).toBe('旺')
    expect(z.stars.length).toBeGreaterThanOrEqual(15)
    expect(z.daxian).toHaveLength(12)
    expect(z.daxian[1]).toEqual({ palace: '相貌宫', branch: 11, ageFrom: 14, ageTo: 23, yearFrom: 2019, yearTo: 2028 })
    expect(z.geju.good).toContain('月在沧海')
    expect(z.geju.bad).toContain('命临剑锋')
  })
})

describe('混合导入', () => {
  const all = ['western', 'vedic', 'zwds', 'zhengyu', 'bazi'].map((n) => fx(`${n}.txt`)).join('\n\n')
  it('切出 5 段', () => {
    const segs = splitExports('随便写几句话' + all)
    expect(segs.map((s) => s.kind)).toEqual(['western', 'vedic', 'zwds', 'zhengyu', 'bazi'])
    expect(segs[1].text.startsWith('=== 导言与基础信息 ===')).toBe(true)
    expect(segs[0].text).not.toContain('Vedic Export')
  })
  it('全部解析成功，出生信息可取出', () => {
    const r = importText(all)
    expect(r.found).toHaveLength(5)
    expect(r.issues).toEqual([])
    expect(r.zwds?.chart.palaces).toHaveLength(12)
    expect(r.raw.vedic).toContain('Vimsottari')
    expect(birthFromImport(r)).toMatchObject({ birth: { date: '2006-03-04', time: '08:13' }, gender: 'female' })
  })
  it('不认识的种类跳过并提示', () => {
    const r = importText('=== 导言 ===\n【Tarot Export For AI】\nxxx\n' + fx('zwds.txt'))
    expect(r.found).toEqual(['zwds'])
    expect(r.issues[0]).toMatchObject({ kind: 'unknown', issue: { section: 'Tarot' } })
  })
  it('没有标记时按内容猜', () => {
    const r = importText(fx('zwds.txt').replace(/【Zwds Export For AI】\n/, ''))
    expect(r.found).toEqual(['zwds'])
  })
})
