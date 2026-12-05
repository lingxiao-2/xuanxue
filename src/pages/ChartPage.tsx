import { Fragment, useState } from 'react'
import { KLineView } from '../components/KLineView'
import { BaziReading, LearnChart, NiReading } from '../components/NiReading'
import { MonthView, WeekView, YearView } from '../components/FortuneViews'
import type { AppData } from '../lib/store'
import { Timeline } from '../components/Timeline'
import { ZiweiGrid } from '../components/ZiweiGrid'
import { chartsOf } from '../lib/fortune'
import { BRANCH_MAIN_STEM, BRANCHES, dayPillar, stemIndex, ymd } from '../lib/ganzhi'
import { currentDasha, RASI_CN, VEDIC_PLANET_CN } from '../lib/parsers/vedic'
import { SIGNS } from '../lib/parsers/western'
import type { Profile } from '../lib/profile'
import { shishen } from '../lib/relations'
import { buildTimeline, PLANET_THEME, yearFrac } from '../lib/timeline'
import { liuRi } from '../lib/ziwei'

const PILLAR_LABEL = ['年', '月', '日', '时']
const fmtDeg = (d: number) => `${Math.floor(d)}°${String(Math.round((d % 1) * 60)).padStart(2, '0')}′`
const lordCn = (s: string) => s.replace('北交点', '罗睺').replace('南交点', '计都')

/** 三个体系各自的场景插画：段首铺满屏宽，底部渐隐进纸色 */
function Scene({ src, alt, credit }: { src: string; alt: string; credit?: string }) {
  return (
    <figure className="scene">
      <img src={`${import.meta.env.BASE_URL}scenes/${src}`} alt={alt} loading="lazy" decoding="async" />
      {credit && <figcaption>{credit}</figcaption>}
    </figure>
  )
}

export function ChartView({ profile: p }: { profile: Profile }) {
  const { bazi } = chartsOf(p)
  const [now] = useState(() => new Date())
  const nowY = yearFrac(now)
  const today = ymd(now)
  const birthY = Number(p.birth.date.slice(0, 4))
  const xusui = now.getFullYear() - birthY + 1

  const rows = buildTimeline(p, bazi)
  const curDayun = bazi.dayun.find((d) => now.getFullYear() >= d.startYear && now.getFullYear() <= d.endYear)
  const zw = p.ziwei
  const curDx = zw?.daxian?.find((d) => xusui >= d.ageFrom && xusui <= d.ageTo)
  const liuRiBranch = zw ? liuRi({ ...zw, birthLunarMonth: bazi.lunarMonth, birthHourBranch: bazi.hourBranch }, now, dayPillar(now).stem).liuRi : undefined

  const exp = p.charts.bazi
  const ds = bazi.dayStem
  const showMore = !p.baziZiweiOnly
  const w = p.charts.western
  const v = p.charts.vedic
  const zy = p.charts.zhengyu
  const dasha = v ? currentDasha(v, today) : undefined

  return (
    <div className="chart">
      {/* ── 八字 ── */}
      <Scene src="cn.jpg" alt="宫宴图局部：殿阁、回廊、林木" credit="《宫宴图》（Palace Banquet）局部 · 佚名 · 大都会艺术博物馆藏" />
      <section className="block first">
        <h3 className="label">八字</h3>
        <div className="bz">
          {bazi.pillars.map((gz, i) => {
            const s = stemIndex(gz[0])
            const b = BRANCHES.indexOf(gz[1] as (typeof BRANCHES)[number])
            return (
              <div key={i} className={i === 2 ? 'bz-col is-day' : 'bz-col'}>
                <span className="bz-ss">{i === 2 ? '日主' : shishen(ds, s)}</span>
                <b className="serif">{gz[0]}</b>
                <b className="serif">{gz[1]}</b>
                <span className="bz-ss">{shishen(ds, BRANCH_MAIN_STEM[b])}</span>
                <span className="bz-lb">{PILLAR_LABEL[i]}</span>
              </div>
            )
          })}
        </div>
        <p className="soft bz-note">
          {exp?.solarTime ? `真太阳时 ${exp.solarTime.time}` : `${p.birth.time} 出生`}
          {' · '}出生后 {bazi.qiyun.years} 年 {bazi.qiyun.months} 个月起运（{bazi.qiyun.startDate.slice(0, 7)}）
          {p.xi.length > 0 && <> · 喜{p.xi.join('')} 忌{p.ji.join('') || '—'}</>}
        </p>
        <div className="dy" role="list" aria-label="大运">
          {bazi.dayun.slice(0, 9).map((d) => (
            <div key={d.startYear} role="listitem" className={d === curDayun ? 'on' : ''}>
              <b className="serif">{d.ganzhi}</b>
              <span>{d.startYear}</span>
              <span>{d.startAge}岁</span>
            </div>
          ))}
        </div>
      </section>

      <BaziReading profile={p} />
      <LearnChart profile={p} />

      {/* ── 紫微 ── */}
      <section className="block">
        <h3 className="label">紫微斗数</h3>
        {zw ? (
          <>
            <ZiweiGrid chart={zw} currentDaxianBranch={curDx?.branch} liuRiBranch={liuRiBranch} mingZhu={p.charts.zwds?.mingZhu} shenZhu={p.charts.zwds?.shenZhu} />
            <p className="soft zg-legend"><i className="lg-dx" />现行大限　<i className="lg-today">今</i>今天的流日命宫　<b className="hua">禄</b>生年四化</p>
          </>
        ) : (
          <p className="soft">还没有导入紫微盘。到「我的 → 档案」里导入。</p>
        )}
      </section>

      {zw && <NiReading profile={p} />}

      {/* ── 时间轴 ── */}
      {rows.length > 0 && (
        <section className="block">
          <h3 className="label">大运时间轴</h3>
          <Timeline rows={rows} from={birthY} to={birthY + 82} now={nowY} />
        </section>
      )}

      {showMore ? (
        <>
          {/* ── 印占 ── */}
          <Scene src="in.jpg" alt="乌代浦尔湖心宫夜宴图" credit="《阿里·辛格王在湖心宫观舞》 · Bhima，1767 · 大都会艺术博物馆藏" />
          <section className="block">
            <h3 className="label">印度占星</h3>
            {v ? (
              <>
                {dasha?.main && (
                  <div className="vd-now">
                    <div>
                      <span>主限</span>
                      <b className="serif">{lordCn(dasha.main.lord)}</b>
                      <em>到 {dasha.main.end.replaceAll('-', '.')}</em>
                    </div>
                    {dasha.sub && (
                      <div>
                        <span>子限</span>
                        <b className="serif">{lordCn(dasha.sub.lord)}</b>
                        <em>到 {dasha.sub.end.replaceAll('-', '.')}</em>
                      </div>
                    )}
                  </div>
                )}
                {dasha?.main && (
                  <p className="vd-theme">
                    这几年的主题：{PLANET_THEME[dasha.main.lord] ?? '—'}
                    {dasha.sub && <>；眼下这段：{PLANET_THEME[dasha.sub.lord] ?? '—'}</>}
                  </p>
                )}
                <dl className="kvs">
                  {v.moonNakshatra && <><dt>月宿</dt><dd>{v.moonNakshatra.cn}{v.moonNakshatra.en && <small> {v.moonNakshatra.en}</small>}{v.moonNakshatra.pada && <small> · {v.moonNakshatra.pada} 足</small>}</dd></>}
                  {(() => { const asc = v.planets.find((x) => x.name === 'Asc'); return asc && <><dt>上升</dt><dd>{RASI_CN[asc.sign - 1]} {fmtDeg(asc.deg)}</dd></> })()}
                  {(['AK', 'DK'] as const).map((code) => {
                    const k = v.karakas.find((x) => x.code === code)
                    return k && <Fragment key={code}><dt>{code === 'AK' ? 'AK 灵魂星' : 'DK 伴侣星'}</dt><dd>{VEDIC_PLANET_CN[k.planet] ?? k.planet}</dd></Fragment>
                  })}
                  {v.yogas.length > 0 && <><dt>Yoga</dt><dd>{v.yogas.map((y) => y.name).join('、')}</dd></>}
                </dl>
              </>
            ) : (
              <p className="soft">还没有导入印占盘。</p>
            )}
          </section>

          {/* ── 西占 ── */}
          <Scene src="we.jpg" alt="十五世纪铜鎏金星盘" credit="星盘 · Regiomontanus，1462 · 大都会艺术博物馆藏" />
          <section className="block">
            <h3 className="label">西洋占星</h3>
            {w ? (
              <>
                <ul className="wp">
                  {w.planets.map((x) => (
                    <li key={x.name}>
                      <span className="wp-n">{x.name}</span>
                      <span className="wp-s serif">{SIGNS[x.sign - 1]}</span>
                      <span className="wp-d">{fmtDeg(x.deg)}{x.retro && <i>逆</i>}</span>
                      <span className="wp-h">{x.house}宫</span>
                    </li>
                  ))}
                </ul>
                {w.aspects.length > 0 && (
                  <details className="more">
                    <summary>相位 {w.aspects.length} 个（容许度从小到大）</summary>
                    <ul className="asp">
                      {[...w.aspects].sort((a, b) => a.orb - b.orb).map((a, i) => (
                        <li key={i}>
                          <span>{a.a}</span>
                          <b className={/拱|六合/.test(a.type) ? 'serif soft-good' : /刑|冲/.test(a.type) ? 'serif soft-bad' : 'serif'}>{a.type}</b>
                          <span>{a.b}</span>
                          <em>{fmtDeg(a.orb)}</em>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </>
            ) : (
              <p className="soft">还没有导入西占盘。</p>
            )}
          </section>

          {/* ── 七政四余 ── */}
          {zy && (
            <section className="block">
              <h3 className="label">七政四余</h3>
              <dl className="kvs">
                {zy.ming && <><dt>命度</dt><dd>{BRANCHES[zy.ming.branch]}宫 · {zy.ming.xiu}宿</dd></>}
                {zy.shen && <><dt>身度</dt><dd>{BRANCHES[zy.shen.branch]}宫 · {zy.shen.xiu}宿</dd></>}
                {(() => {
                  const d = zy.daxian.find((x) => now.getFullYear() >= x.yearFrom && now.getFullYear() <= x.yearTo)
                  return d && <><dt>现行大限</dt><dd>{d.palace}（{BRANCHES[d.branch]}）{d.yearFrom}–{d.yearTo}</dd></>
                })()}
                {zy.geju.good.length > 0 && <><dt>喜格</dt><dd>{zy.geju.good.join('、')}</dd></>}
                {zy.geju.bad.length > 0 && <><dt>忌格</dt><dd>{zy.geju.bad.join('、')}</dd></>}
              </dl>
            </section>
          )}
        </>
      ) : (
        <p className="soft block">这个档案设了「只看八字和紫微」，西占、印占、七政四余不显示。</p>
      )}
    </div>
  )
}

type Sub = 'chart' | 'week' | 'month' | 'year' | 'kline'
const SUBS: [Sub, string][] = [['chart', '命盘'], ['week', '下周'], ['month', '每月'], ['year', '流年'], ['kline', 'K线']]

export function ChartPage({ data, update, profile }: { data: AppData; update: (fn: (d: AppData) => AppData) => void; profile: Profile }) {
  const [sub, setSub] = useState<Sub>('chart')
  return (
    <div className="page">
      <nav className="subnav" role="tablist" aria-label="命盘与运势">
        {SUBS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={sub === id} className={sub === id ? 'on' : ''} onClick={() => setSub(id)}>{label}</button>
        ))}
      </nav>
      {sub === 'chart' && <ChartView profile={profile} />}
      {sub === 'week' && <WeekView data={data} update={update} profile={profile} />}
      {sub === 'month' && <MonthView profile={profile} />}
      {sub === 'year' && <YearView profile={profile} />}
      {sub === 'kline' && <KLineView data={data} update={update} profile={profile} />}
    </div>
  )
}
