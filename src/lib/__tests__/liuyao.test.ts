import { describe, expect, it } from 'vitest'
import { guaText, tossOf, zhuangGua, type Toss } from '../liuyao'

describe('六爻装卦', () => {
  it('铜钱：背 3 字 2', () => {
    expect(tossOf([true, true, true])).toBe(9)
    expect(tossOf([false, false, false])).toBe(6)
    expect(tossOf([true, false, false])).toBe(7)
    expect(tossOf([true, true, false])).toBe(8)
  })
  it('山水蒙上爻动（2026-12-08 11:13 丙辰日）', () => {
    const g = zhuangGua([8, 7, 8, 8, 8, 9], new Date(2026, 11, 8, 11, 13))
    expect(g.ben.name).toBe('山水蒙')
    expect(g.bian?.name).toBe('地水师')
    expect(g.palace + g.kind).toBe('离宫四世')
    expect(g.day).toBe('丙辰')
    expect(g.xunkong).toBe('子丑')
    const s = g.yaos.map((y) => `${y.shen}${y.liuqin}${y.ganzhi}${y.shi ? '世' : ''}${y.ying ? '应' : ''}`)
    expect(s).toEqual(['朱雀父母戊寅应', '勾陈子孙戊辰', '螣蛇兄弟戊午', '白虎子孙丙戌世', '玄武官鬼丙子', '青龙父母丙寅'])
    expect(g.yaos[5].bian).toMatchObject({ ganzhi: '癸酉', liuqin: '妻财', kong: false })
    expect(g.yaos[3].fu).toMatchObject({ ganzhi: '己酉', liuqin: '妻财' })
    expect(g.yaos[4].kong).toBe(true)
    expect(guaText(g)).toContain('上爻 青龙 ⚊ 父母丙寅木 ○ → 妻财癸酉金')
  })
  it('64 卦都能装，八宫各 8 卦，世应相隔三位', () => {
    const count: Record<string, number> = {}
    for (let n = 0; n < 64; n++) {
      const t = [0, 1, 2, 3, 4, 5].map((i) => ((n >> i) & 1 ? 7 : 8)) as Toss[]
      const g = zhuangGua(t, new Date(2026, 0, 1, 12))
      count[g.palace] = (count[g.palace] ?? 0) + 1
      const shi = g.yaos.find((y) => y.shi)!.pos, ying = g.yaos.find((y) => y.ying)!.pos
      expect(Math.abs(shi - ying)).toBe(3)
    }
    expect(Object.values(count)).toEqual([8, 8, 8, 8, 8, 8, 8, 8])
  })
  it('几个熟卦的宫与世', () => {
    const k = (lines: number[]) => { const g = zhuangGua(lines.map((v) => (v ? 7 : 8)) as Toss[], new Date(2026, 0, 1, 12)); return `${g.ben.name}${g.palace}${g.kind}` }
    expect(k([1, 1, 1, 0, 0, 0])).toBe('地天泰坤宫三世')
    expect(k([0, 1, 0, 1, 0, 1])).toBe('火水未济离宫三世')
    expect(k([1, 1, 1, 1, 0, 1])).toBe('火天大有乾宫归魂')
    expect(k([0, 0, 0, 1, 0, 1])).toBe('火地晋乾宫游魂')
    expect(k([1, 0, 1, 0, 1, 0])).toBe('水火既济坎宫三世')
  })
})
