/** 每日星象 / 行运：回归黄道，本地计算（astronomy-engine），不用 API */
import { Body, GeoVector, EclipticGeoMoon, MoonPhase, Rotation_EQJ_ECT, RotateVector, SphereFromVector, SunPosition } from 'astronomy-engine'
import type { WesternChart } from './parsers/western'

export const T_PLANETS = ['太阳', '月亮', '水星', '金星', '火星', '木星', '土星', '天王星', '海王星', '冥王星'] as const
export type TPlanet = (typeof T_PLANETS)[number]

const BODY: Record<TPlanet, Body> = {
  太阳: Body.Sun, 月亮: Body.Moon, 水星: Body.Mercury, 金星: Body.Venus, 火星: Body.Mars,
  木星: Body.Jupiter, 土星: Body.Saturn, 天王星: Body.Uranus, 海王星: Body.Neptune, 冥王星: Body.Pluto,
}

const norm = (x: number) => ((x % 360) + 360) % 360

/** 某时刻某星的回归黄道经度（当日黄道） */
export function longitude(p: TPlanet, t: Date): number {
  if (p === '太阳') return norm(SunPosition(t).elon)
  if (p === '月亮') return norm(EclipticGeoMoon(t).lon)
  const v = RotateVector(Rotation_EQJ_ECT(t), GeoVector(BODY[p], t, true))
  return norm(SphereFromVector(v).lon)
}

/** 经度日变化（度/天），负数即逆行 */
function speed(p: TPlanet, t: Date): number {
  const d = 0.5 * 864e5
  const a = longitude(p, new Date(t.getTime() - d))
  const b = longitude(p, new Date(t.getTime() + d))
  let s = b - a
  if (s > 180) s -= 360
  if (s < -180) s += 360
  return s
}

export interface SkyPlanet {
  name: TPlanet
  lon: number
  /** 1–12，白羊 = 1 */
  sign: number
  deg: number
  retro: boolean
}

export function skyAt(t: Date): SkyPlanet[] {
  return T_PLANETS.map((name) => {
    const lon = longitude(name, t)
    const retro = name !== '太阳' && name !== '月亮' && speed(name, t) < 0
    return { name, lon, sign: Math.floor(lon / 30) + 1, deg: lon % 30, retro }
  })
}

const PHASES = ['新月', '娥眉月', '上弦月', '盈凸月', '满月', '亏凸月', '下弦月', '残月']
export function moonPhase(t: Date): string {
  const a = MoonPhase(t)
  return PHASES[Math.floor(norm(a + 22.5) / 45) % 8]
}

const DAY = 864e5
/** 逆行星这次逆行的起止日（按天扫描，找停滞点） */
export function retroSpan(p: TPlanet, t: Date): { from: Date; to: Date } {
  let a = t.getTime()
  while (a > t.getTime() - 400 * DAY && speed(p, new Date(a - DAY)) < 0) a -= DAY
  let b = t.getTime()
  while (b < t.getTime() + 400 * DAY && speed(p, new Date(b + DAY)) < 0) b += DAY
  return { from: new Date(a), to: new Date(b) }
}

/** 接下来 60 天内开始逆行的（只看水金火，最影响日常） */
export function upcomingRetro(t: Date): { name: TPlanet; from: Date }[] {
  const out: { name: TPlanet; from: Date }[] = []
  for (const p of ['水星', '金星', '火星'] as TPlanet[]) {
    if (speed(p, t) < 0) continue
    for (let i = 1; i <= 60; i++) {
      const d = new Date(t.getTime() + i * DAY)
      if (speed(p, d) < 0) { out.push({ name: p, from: d }); break }
    }
  }
  return out
}

// ── 行运 vs 本命 ──

export const ASPECTS = [
  { type: '合', angle: 0 },
  { type: '六合', angle: 60 },
  { type: '刑', angle: 90 },
  { type: '拱', angle: 120 },
  { type: '冲', angle: 180 },
] as const
export type AspectType = (typeof ASPECTS)[number]['type']

const ORB: Record<TPlanet, number> = {
  太阳: 2, 月亮: 4, 水星: 2, 金星: 2, 火星: 2, 木星: 1.5, 土星: 1.5, 天王星: 1, 海王星: 1, 冥王星: 1,
}

const NATAL_KEYS = ['太阳', '月亮', '水星', '金星', '火星', '木星', '土星', '天王星', '海王星', '冥王星', '上升点', '天顶'] as const

export interface TransitHit {
  t: TPlanet
  n: string
  type: AspectType
  orb: number
  tone: 'good' | 'hard'
  text: string
}

export function natalLon(w: WesternChart): { name: string; lon: number }[] {
  return w.planets
    .filter((x) => (NATAL_KEYS as readonly string[]).includes(x.name))
    .map((x) => ({ name: x.name, lon: (x.sign - 1) * 30 + x.deg }))
}

const T_MEAN: Record<TPlanet, { good: string; hard: string }> = {
  太阳: { good: '适合表现自己、主动一点', hard: '容易较劲，别逞强' },
  月亮: { good: '心情顺，状态在线', hard: '情绪起伏，别太当真' },
  水星: { good: '适合沟通、复习、发消息', hard: '说话容易被误会，发出去前看一遍' },
  金星: { good: '人缘好，适合约会、打扮', hard: '小心冲动消费和感情小别扭' },
  火星: { good: '有干劲，适合运动、赶作业', hard: '容易烦躁、吵架，别硬顶' },
  木星: { good: '有机会，可以大胆点', hard: '容易贪多，吃多、花多、答应多' },
  土星: { good: '踏实做事有回报', hard: '有压力、被管着，慢慢来' },
  天王星: { good: '有新鲜事、有灵感', hard: '计划容易被打乱' },
  海王星: { good: '直觉准、想象力好', hard: '容易迷糊、想多，别轻信' },
  冥王星: { good: '能下决心改掉一件事', hard: '压力大、钻牛角尖' },
}

const N_MEAN: Record<string, string> = {
  太阳: '自信', 月亮: '心情', 水星: '脑子和表达', 金星: '感情和钱', 火星: '行动力',
  木星: '运气', 土星: '责任', 天王星: '个性', 海王星: '敏感的一面', 冥王星: '内心深处',
  上升点: '形象和身体', 天顶: '学业和名声',
}

const CONJ_GOOD = new Set<TPlanet>(['太阳', '月亮', '水星', '金星', '木星'])

export function transitHits(sky: SkyPlanet[], w: WesternChart): TransitHit[] {
  const natal = natalLon(w)
  const out: TransitHit[] = []
  for (const s of sky) {
    for (const n of natal) {
      let d = Math.abs(s.lon - n.lon)
      if (d > 180) d = 360 - d
      for (const a of ASPECTS) {
        const orb = Math.abs(d - a.angle)
        if (orb > ORB[s.name]) continue
        const tone = a.type === '拱' || a.type === '六合' ? 'good' : a.type === '合' ? (CONJ_GOOD.has(s.name) ? 'good' : 'hard') : 'hard'
        const verb = a.type === '合' ? '落在' : tone === 'good' ? '帮到' : '卡住'
        out.push({ t: s.name, n: n.name, type: a.type, orb, tone, text: `${verb}你的${N_MEAN[n.name] ?? n.name}：${T_MEAN[s.name][tone]}` })
      }
    }
  }
  return out.sort((a, b) => a.orb - b.orb)
}

// ── 宫位 ──

export const HOUSE_MEAN = [
  '', '自己、形象', '钱、吃穿', '学习、说话、兄弟姐妹', '家、宿舍', '恋爱、玩、兴趣', '日常作业、身体',
  '对象、合作', '压力、别人的钱', '远方、考试、出行', '学业、名声', '朋友、社群', '独处、休息',
]

/** 黄经落在本命第几宫（Placidus 宫头） */
export function houseOf(lon: number, w: WesternChart): number | null {
  const cs = [...w.cusps].sort((a, b) => a.house - b.house)
  if (cs.length !== 12) return null
  const c = cs.map((x) => (x.sign - 1) * 30 + x.deg)
  for (let i = 0; i < 12; i++) {
    const a = c[i]
    const b = c[(i + 1) % 12]
    const span = norm(b - a)
    if (norm(lon - a) < span) return i + 1
  }
  return null
}

export const MOON_SIGN_MOOD = [
  '冲动、急，想到就做', '想吃好的、想躺着', '话多、坐不住、想聊天', '恋家、敏感、想被照顾',
  '想被看见、爱面子', '挑剔、想把事情整理好', '想跟人待着、怕冲突', '情绪深、容易多想',
  '想出去玩、想自由', '认真、想做正事', '想一个人、想法怪', '心软、容易累、想发呆',
]
