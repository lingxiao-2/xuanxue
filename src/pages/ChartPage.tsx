import { lazy, Suspense, useState } from 'react'
import { ZeriPanel } from '../components/DayTools'
import { KLineView } from '../components/KLineView'
import { BaziReading, LearnChart, NiReading } from '../components/NiReading'
import { MonthView, WeekView, YearView } from '../components/FortuneViews'
import type { AppData } from '../lib/store'
import { Timeline } from '../components/Timeline'
import { ZiweiGrid } from '../components/ZiweiGrid'
import { chartsOf } from '../lib/fortune'
import { BRANCH_MAIN_STEM, BRANCHES, dayPillar, stemIndex } from '../lib/ganzhi'
import { SIGNS } from '../lib/parsers/western'
import type { Profile } from '../lib/profile'
import { shishen } from '../lib/relations'
import { buildTimeline, yearFrac } from '../lib/timeline'
import { liuRi } from '../lib/ziwei'

const TransitView = lazy(() => import('../components/TransitView'))

const PILLAR_LABEL = ['年', '月', '日', '时']
const fmtDeg = (d: number) => `${Math.floor(d)}°${String(Math.round((d % 1) * 60)).padStart(2, '0')}′`

export function ChartView({ profile: p }: { profile: Profile }) {
  const { bazi } = chartsOf(p)
  const [now] = useState(() => new Date())
  const nowY = yearFrac(now)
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
  const zy = p.charts.zhengyu

  return (
    <div className="chart">
      {/* ── 八字 ── */}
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
          {/* ── 西占 ── */}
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

type Sub = 'chart' | 'sky' | 'zeri' | 'week' | 'month' | 'year' | 'kline'
const SUBS: [Sub, string][] = [['chart', '命盘'], ['week', '每天'], ['zeri', '择日'], ['month', '每月'], ['year', '流年'], ['kline', 'K线'], ['sky', '星象']]

export function ChartPage({ data, update, profile, goDay }: { data: AppData; update: (fn: (d: AppData) => AppData) => void; profile: Profile; goDay: (d: Date) => void }) {
  const [sub, setSub] = useState<Sub>('chart')
  return (
    <div className="page">
      <nav className="subnav" role="tablist" aria-label="命盘与运势">
        {SUBS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={sub === id} className={sub === id ? 'on' : ''} onClick={() => setSub(id)}>{label}</button>
        ))}
      </nav>
      {sub === 'chart' && <ChartView profile={profile} />}
      {sub === 'zeri' && <ZeriPanel data={data} goDay={goDay} />}
      {sub === 'week' && <WeekView data={data} update={update} profile={profile} goDay={goDay} />}
      {sub === 'month' && <MonthView profile={profile} />}
      {sub === 'year' && <YearView profile={profile} />}
      {sub === 'sky' && <Suspense fallback={<p className="soft block">正在算星象…</p>}><TransitView profile={profile} /></Suspense>}
      {sub === 'kline' && <KLineView data={data} update={update} profile={profile} />}
    </div>
  )
}
