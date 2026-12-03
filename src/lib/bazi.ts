/** 八字排盘：四柱 + 大运（男顺女逆，按节气算起运岁数），用 lunar-javascript */
import lunar from 'lunar-javascript'
import { branchIndex, stemIndex } from './ganzhi'

export interface BirthInfo {
  /** YYYY-MM-DD */
  date: string
  /** HH:mm（真太阳时） */
  time: string
  gender: 'female' | 'male'
}

export interface DaYunItem {
  ganzhi: string
  startYear: number
  endYear: number
  startAge: number
  endAge: number
}

export interface BaziChart {
  pillars: [string, string, string, string]
  dayStem: number
  branches: [number, number, number, number]
  /** 起运：出生后 x 年 y 月 z 天 */
  qiyun: { years: number; months: number; days: number; forward: boolean; startDate: string }
  dayun: DaYunItem[]
  lunarMonth: number
  hourBranch: number
}

export function paipan(b: BirthInfo): BaziChart {
  const [y, m, d] = b.date.split('-').map(Number)
  const [hh, mm] = b.time.split(':').map(Number)
  const solar = lunar.Solar.fromYmdHms(y, m, d, hh, mm || 0, 0)
  const l = solar.getLunar()
  const ec = l.getEightChar()
  const pillars = [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()] as [string, string, string, string]
  const yun = ec.getYun(b.gender === 'male' ? 1 : 0)
  const dayun = yun
    .getDaYun(10)
    .filter((x) => x.getGanZhi())
    .map((x) => ({
      ganzhi: x.getGanZhi(),
      startYear: x.getStartYear(),
      endYear: x.getEndYear(),
      startAge: x.getStartAge(),
      endAge: x.getEndAge(),
    }))
  return {
    pillars,
    dayStem: stemIndex(pillars[2][0]),
    branches: pillars.map((p) => branchIndex(p[1])) as [number, number, number, number],
    qiyun: {
      years: yun.getStartYear(),
      months: yun.getStartMonth(),
      days: yun.getStartDay(),
      forward: yun.isForward(),
      startDate: yun.getStartSolar().toYmd(),
    },
    dayun,
    lunarMonth: Math.abs(l.getMonth()),
    hourBranch: branchIndex(pillars[3][1]),
  }
}

export function currentDaYun(chart: BaziChart, year: number) {
  return chart.dayun.find((d) => year >= d.startYear && year <= d.endYear)
}
