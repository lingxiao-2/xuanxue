/** 合并时间轴：八字大运 / 紫微大限 / 印占大运 / 七政大限，单位为「年（带小数）」 */
import type { BaziChart } from './bazi'
import type { Profile } from './profile'

export interface TLSeg { from: number; to: number; text: string; sub?: string }
export interface TLRow { key: string; label: string; segs: TLSeg[] }

/** 「2024-11-06」→ 2024.85 */
export function yearFrac(s: string | Date): number {
  const d = typeof s === 'string' ? new Date(`${s.slice(0, 10)}T12:00:00`) : s
  const y = d.getFullYear()
  const start = new Date(y, 0, 1).getTime()
  const end = new Date(y + 1, 0, 1).getTime()
  return y + (d.getTime() - start) / (end - start)
}

/** 印占星主的白话主题（按行星本身的含义） */
export const PLANET_THEME: Record<string, string> = {
  太阳: '自我、名声、父亲、被看见',
  月亮: '情绪、母亲、家、安全感',
  火星: '行动、竞争、冲劲、兄弟',
  水星: '学习、表达、写作、买卖',
  木星: '学业、老师、贵人、成长',
  金星: '感情、审美、享受、钱',
  土星: '责任、压力、慢功夫、规矩',
  北交点: '野心、新鲜事、远方、欲望',
  南交点: '放下、内省、突然的转弯',
  罗睺: '野心、新鲜事、远方、欲望',
  计都: '放下、内省、突然的转弯',
}

export function buildTimeline(p: Profile, bazi: BaziChart): TLRow[] {
  const birthY = yearFrac(p.birth.date)
  const by = Number(p.birth.date.slice(0, 4))
  const rows: TLRow[] = []

  const dy = bazi.dayun
  if (dy.length) {
    rows.push({
      key: 'bazi',
      label: '八字大运',
      segs: [
        { from: birthY, to: dy[0].startYear, text: '童限' },
        ...dy.map((d) => ({ from: d.startYear, to: d.endYear + 1, text: d.ganzhi, sub: `${d.startAge}岁` })),
      ],
    })
  }

  const zx = p.ziwei?.daxian
  if (zx?.length) {
    rows.push({
      key: 'zwds',
      label: '紫微大限',
      segs: zx.map((d) => {
        const from = d.startYear ?? by + d.ageFrom - 1
        return { from, to: from + (d.ageTo - d.ageFrom + 1), text: d.ganzhi, sub: `${d.ageFrom}–${d.ageTo}` }
      }),
    })
  }

  if (!p.baziZiweiOnly) {
    const v = p.charts.vedic
    if (v?.dasha.length) {
      rows.push({
        key: 'vedic',
        label: '印占大运',
        segs: v.dasha.map((d) => ({ from: yearFrac(d.start), to: yearFrac(d.end), text: d.lord.replace('北交点', '罗睺').replace('南交点', '计都'), sub: d.start.slice(0, 4) })),
      })
    }
    const z = p.charts.zhengyu
    if (z?.daxian.length) {
      rows.push({
        key: 'zhengyu',
        label: '七政大限',
        segs: z.daxian.map((d) => ({ from: d.yearFrom, to: d.yearTo + 1, text: d.palace.replace(/宫$/, ''), sub: `${d.ageFrom}–${d.ageTo}` })),
      })
    }
  }
  return rows
}

export function segAt(row: TLRow, y: number) {
  return row.segs.find((s) => y >= s.from && y < s.to)
}
