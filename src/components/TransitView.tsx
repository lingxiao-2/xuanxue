import { useMemo, useState } from 'react'
import { SIGNS } from '../lib/parsers/western'
import type { Profile } from '../lib/profile'
import { HOUSE_MEAN, MOON_SIGN_MOOD, houseOf, moonPhase, retroSpan, skyAt, transitHits, upcomingRetro } from '../lib/transits'

const fmtDeg = (d: number) => `${Math.floor(d)}°${String(Math.floor((d % 1) * 60)).padStart(2, '0')}′`
const md = (d: Date) => `${d.getMonth() + 1}月${d.getDate()}日`
const DAY = 864e5

/** 星象：当天行星位置、逆行、月亮，和本命盘的行运相位 */
export default function TransitView({ profile: p }: { profile: Profile }) {
  const [off, setOff] = useState(0)
  const [base] = useState(() => {
    const d = new Date()
    d.setHours(12, 0, 0, 0)
    return d
  })
  const t = useMemo(() => new Date(base.getTime() + off * DAY), [base, off])
  const w = p.charts.western

  const sky = useMemo(() => skyAt(t), [t])
  const moon = sky[1]
  const phase = useMemo(() => moonPhase(t), [t])
  const retros = useMemo(() => sky.filter((s) => s.retro).map((s) => ({ ...s, span: retroSpan(s.name, t) })), [sky, t])
  const soon = useMemo(() => upcomingRetro(t), [t])
  const hits = useMemo(() => (w ? transitHits(sky, w) : []), [sky, w])
  const houses = useMemo(
    () => (w ? (['太阳', '月亮', '木星', '土星'] as const).map((n) => ({ n, h: houseOf(sky.find((s) => s.name === n)!.lon, w) })) : []),
    [sky, w],
  )

  return (
    <div className="chart">
      <div className="tr-nav">
        <button onClick={() => setOff((x) => x - 1)} aria-label="前一天">‹</button>
        <b className="serif">{off === 0 ? '今天' : md(t)}</b>
        <button onClick={() => setOff((x) => x + 1)} aria-label="后一天">›</button>
        {off !== 0 && <button className="tr-back" onClick={() => setOff(0)}>回今天</button>}
      </div>

      <section className="block first">
        <h3 className="label">今日天象</h3>
        <p>
          月亮在<b className="serif">{SIGNS[moon.sign - 1]}</b> · {phase}
        </p>
        <p className="soft">大家今天的情绪基调：{MOON_SIGN_MOOD[moon.sign - 1]}。</p>
        {retros.length > 0 ? (
          <ul className="tr-retro">
            {retros.map((r) => (
              <li key={r.name}>
                <b>{r.name}逆行</b> {md(r.span.from)} – {md(r.span.to)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="soft">今天没有行星逆行。</p>
        )}
        {soon.length > 0 && (
          <p className="soft">
            快要逆行：{soon.map((s) => `${s.name}（${md(s.from)}起）`).join('、')}
          </p>
        )}
      </section>

      <section className="block">
        <h3 className="label">行星位置</h3>
        <ul className="wp">
          {sky.map((x) => (
            <li key={x.name}>
              <span className="wp-n">{x.name}</span>
              <span className="wp-s serif">{SIGNS[x.sign - 1]}</span>
              <span className="wp-d">{fmtDeg(x.deg)}{x.retro && <i>逆</i>}</span>
              <span className="wp-h">{w ? `${houseOf(x.lon, w) ?? '-'}宫` : ''}</span>
            </li>
          ))}
        </ul>
      </section>

      {w ? (
        <>
          <section className="block">
            <h3 className="label">和{p.isMe ? '你' : p.name}的星盘</h3>
            {hits.length > 0 ? (
              <ul className="tr-hits">
                {hits.map((h, i) => (
                  <li key={i}>
                    <div>
                      行运{h.t} <b className={h.tone === 'good' ? 'serif soft-good' : 'serif soft-bad'}>{h.type}</b> 本命{h.n}
                      <em>{fmtDeg(h.orb)}</em>
                    </div>
                    <p className="soft">{h.text}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="soft">今天行星和本命盘没有紧密相位，平平常常的一天。</p>
            )}
          </section>
          <section className="block">
            <h3 className="label">落在哪一宫</h3>
            <ul className="tr-hits">
              {houses.filter((x) => x.h).map((x) => (
                <li key={x.n}>
                  <div>{x.n}在第{x.h}宫</div>
                  <p className="soft">{x.n === '月亮' ? '今天心思放在' : x.n === '太阳' ? '这个月重心在' : x.n === '木星' ? '这段时间容易有机会的地方：' : '这段时间有压力、要下功夫的地方：'}{HOUSE_MEAN[x.h!]}</p>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : (
        <p className="soft block">导入西占盘以后，这里能看今天的星象和本命盘的关系。</p>
      )}
    </div>
  )
}
