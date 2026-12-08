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
    /** 建除十二神：建 除 满 平 定 执 破 危 成 收 开 闭 */
    getZhiXing(): string
    /** 值日天神：青龙 明堂 天刑 朱雀 金匮 天德 白虎 玉堂 天牢 玄武 司命 勾陈 */
    getDayTianShen(): string
    /** 黄道 / 黑道 */
    getDayTianShenType(): string
    /** 黄历宜 */
    getDayYi(): string[]
    /** 黄历忌 */
    getDayJi(): string[]
    getYearInGanZhiExact(): string
    getMonthInGanZhiExact(): string
    getDayInGanZhi(): string
    /** 日柱所在旬的空亡，如「子丑」 */
    getDayXunKong(): string
    getPrevJie(wholeDay?: boolean): JieQi
    getPrevJieQi(wholeDay?: boolean): JieQi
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
  /** 寿星天文历：t 为 J2000 起算的儒略世纪数（力学时），返回弧度 */
  export const ShouXingUtil: {
    mLon(t: number, n: number): number
    dtT(t: number): number
  }
  const _default: { Solar: typeof Solar; ShouXingUtil: typeof ShouXingUtil }
  export default _default
}
