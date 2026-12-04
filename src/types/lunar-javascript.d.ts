declare module 'lunar-javascript' {
  export interface DaYun {
    getGanZhi(): string
    getStartYear(): number
    getEndYear(): number
    getStartAge(): number
    getEndAge(): number
    getIndex(): number
  }
  export interface Yun {
    getStartYear(): number
    getStartMonth(): number
    getStartDay(): number
    isForward(): boolean
    getStartSolar(): Solar
    getDaYun(n?: number): DaYun[]
  }
  export interface EightChar {
    getYear(): string
    getMonth(): string
    getDay(): string
    getTime(): string
    getYun(gender: number, sect?: number): Yun
  }
  export interface Lunar {
    getYear(): number
    getMonth(): number
    getDay(): number
    getYearZhi(): string
    getYearInGanZhi(): string
    getMonthInChinese(): string
    getDayInChinese(): string
    getEightChar(): EightChar
    getJieQi(): string
    getFestivals(): string[]
    getYearInGanZhiExact(): string
    getMonthInGanZhiExact(): string
    getPrevJie(wholeDay?: boolean): JieQi
  }
  export interface JieQi {
    getName(): string
    getSolar(): Solar
  }
  export interface Solar {
    getFestivals(): string[]
    getYear(): number
    getMonth(): number
    getDay(): number
    getLunar(): Lunar
    toYmd(): string
  }
  export const Solar: {
    fromYmd(y: number, m: number, d: number): Solar
    fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): Solar
  }
  const _default: { Solar: typeof Solar }
  export default _default
}
