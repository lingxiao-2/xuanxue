/**
 * 黄历：建除十二神、值日天神（黄道黑道）、宜忌，全部由 lunar-javascript（6tail，MIT）按《协纪辨方书》体系算出
 */
import lunar from 'lunar-javascript'
import { GAN_ZS, JIANCHU_ZS, JIEQI_ZS, shenZs, ZHI_ZS } from '../data/zhishi'

export interface HuangLi { /** 当前所在节气 */ jieqi: string; zhiXing: string; shen: string; huangDao: boolean; yi: string[]; ji: string[] }

export function huangli(d: Date): HuangLi {
  const l = lunar.Solar.fromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate()).getLunar()
  return { jieqi: l.getPrevJieQi(true).getName(), zhiXing: l.getZhiXing(), shen: l.getDayTianShen(), huangDao: l.getDayTianShenType() === '黄道', yi: l.getDayYi(), ji: l.getDayJi() }
}

/** 每日一识：按天轮着讲今天的天干、地支、建除、值神、节气 */
export function dailyZhishi(d: Date, gz: string, dayNo: number): { topic: string; text: string } {
  const h = huangli(d)
  const all: [string, string | undefined][] = [
    [`今天的天干 · ${gz[0]}`, GAN_ZS[gz[0]]],
    [`今天的地支 · ${gz[1]}`, ZHI_ZS[gz[1]]],
    [`建除 · ${h.zhiXing}日`, JIANCHU_ZS[h.zhiXing] && `${JIANCHU_ZS[h.zhiXing]}这是建除本身的意思；黄历上当天实际的宜忌，还要和其他神煞合起来定，所以两者不一定一致。`],
    [`值神 · ${h.shen}`, shenZs(h.shen)],
    [`节气 · ${h.jieqi}`, JIEQI_ZS[h.jieqi]],
  ]
  const ok = all.filter((x): x is [string, string] => !!x[1])
  const [topic, text] = ok[((dayNo % ok.length) + ok.length) % ok.length]
  return { topic, text }
}
