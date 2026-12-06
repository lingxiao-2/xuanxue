/**
 * 印占流日：当天月亮所在星宿（恒星黄道、Lahiri），按 Tara Bala（星宿吉凶）与 Chandra Bala（月亮吉凶）判断。
 * 月亮黄经用 lunar-javascript 内置的寿星天文历月亮理论；以本人出生时刻验算，误差约 0.01°。
 */
import lunar from 'lunar-javascript'
import type { VedicChart } from './parsers/vedic'

/** 27 宿（Ashvini 起），中文名与导出文件一致 */
export const NAKSHATRA = [
  ['娄宿', 'Ashvini'], ['胃宿', 'Bharani'], ['昴宿', 'Krittika'], ['毕宿', 'Rohini'], ['觜宿', 'Mrigashira'], ['参宿', 'Ardra'],
  ['井宿', 'Punarvasu'], ['鬼宿', 'Pushya'], ['柳宿', 'Ashlesha'], ['星宿', 'Magha'], ['张宿', 'Purva Phalguni'], ['翼宿', 'Uttara Phalguni'],
  ['轸宿', 'Hasta'], ['角宿', 'Chitra'], ['亢宿', 'Swati'], ['氐宿', 'Vishakha'], ['房宿', 'Anuradha'], ['心宿', 'Jyeshtha'],
  ['尾宿', 'Mula'], ['箕宿', 'Purva Ashadha'], ['斗宿', 'Uttara Ashadha'], ['女宿', 'Shravana'], ['虚宿', 'Dhanishta'], ['危宿', 'Shatabhisha'],
  ['室宿', 'Purva Bhadrapada'], ['壁宿', 'Uttara Bhadrapada'], ['奎宿', 'Revati'],
] as const

/** Lahiri 岁差（度），线性近似，2006 年与导出值 23.943 相差不到 0.001° */
export function lahiri(date: Date): number {
  const y = 2000 + (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (365.25 * 86400000)
  return 23.85675 + (y - 2000) * 0.0139689
}

/** 月亮恒星黄经（度） */
export function moonSidereal(date: Date): number {
  const { ShouXingUtil: S } = lunar
  const jd = date.getTime() / 86400000 + 2440587.5
  const t = (jd - 2451545) / 36525
  const tt = t + S.dtT(t * 36525) / 36525
  const trop = (S.mLon(tt, -1) * 180) / Math.PI
  return (((trop - lahiri(date)) % 360) + 360) % 360
}

const TARA = [
  { name: '本命星', en: 'Janma', good: null, text: '情绪和身体都更敏感，宜照常、少冒进' },
  { name: '财富星', en: 'Sampat', good: true, text: '利求财、办事，容易有收获' },
  { name: '危险星', en: 'Vipat', good: false, text: '易有阻碍和小损失，重要的事往后放' },
  { name: '安稳星', en: 'Kshema', good: true, text: '平顺安稳，适合打理日常、照顾自己' },
  { name: '阻碍星', en: 'Pratyak', good: false, text: '容易遇到反对或拖延，少争执' },
  { name: '成就星', en: 'Sadhana', good: true, text: '利推进目标、把事做成' },
  { name: '凶险星', en: 'Naidhana', good: false, text: '精力偏低，避免冒险，早点休息' },
  { name: '朋友星', en: 'Mitra', good: true, text: '人缘好，利合作、见人' },
  { name: '挚友星', en: 'Parama Mitra', good: true, text: '最顺的一档，利开始新事、求助' },
] as const

/** 月亮行运宫位（从本命月亮数）中的吉位 */
const CHANDRA_GOOD = new Set([1, 3, 6, 7, 10, 11])

export interface VedicDay {
  /** YYYY-MM-DD */
  date: string
  nakshatra: string
  nakshatraEn: string
  /** 月亮所在星座 1–12 */
  sign: number
  tara: (typeof TARA)[number]
  /** 从本命月亮数起的第几宫 */
  chandraHouse: number
  chandraGood: boolean
  verdict: '吉' | '平' | '慎'
}

export function vedicDay(v: VedicChart, date: Date): VedicDay | undefined {
  const moon = v.planets.find((p) => p.name === 'Moon')
  if (!moon) return undefined
  const natalLon = (moon.sign - 1) * 30 + moon.deg
  const birthIdx = Math.floor(natalLon / (360 / 27))
  // 按当天中午（本地时间）取月亮位置
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)
  const lon = moonSidereal(noon)
  const idx = Math.floor(lon / (360 / 27))
  const sign = Math.floor(lon / 30) + 1
  const tara = TARA[(((idx - birthIdx) % 27) + 27) % 27 % 9]
  const chandraHouse = ((sign - moon.sign + 12) % 12) + 1
  const chandraGood = CHANDRA_GOOD.has(chandraHouse)
  const verdict = tara.good === true && chandraGood ? '吉' : tara.good === false && !chandraGood ? '慎' : '平'
  const pad = (n: number) => String(n).padStart(2, '0')
  return {
    date: `${noon.getFullYear()}-${pad(noon.getMonth() + 1)}-${pad(noon.getDate())}`,
    nakshatra: NAKSHATRA[idx][0],
    nakshatraEn: NAKSHATRA[idx][1],
    sign,
    tara,
    chandraHouse,
    chandraGood,
    verdict,
  }
}
