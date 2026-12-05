import { useState } from 'react'
import type { Profile } from '../lib/profile'
import { PLANET_THEME } from '../lib/timeline'
import { currentDasha, RASI_CN, VEDIC_PLANET_CN, type VedicChart } from '../lib/parsers/vedic'
import { ymd } from '../lib/ganzhi'

const fmtDeg = (d: number) => `${Math.floor(d)}°${String(Math.round((d % 1) * 60)).padStart(2, '0')}′`
const lordCn = (s: string) => s.replace('北交点', '罗睺').replace('南交点', '计都')
const dot = (s: string) => s.replaceAll('-', '.')

/** 盘里每颗星的一个字 */
const SHORT: Record<string, string> = {
  Sun: '日', Moon: '月', Mercury: '水', Venus: '金', Mars: '火', Jupiter: '木', Saturn: '土',
  NorthNode: '罗', SouthNode: '计', Uranus: '天', Neptune: '海', Pluto: '冥',
}

const KARAKA_CN: Record<string, string> = {
  AK: '灵魂星', AmK: '事业星', BK: '兄弟星', MK: '母亲星', PiK: '父亲星', PK: '子女星', GK: '对手星', DK: '伴侣星',
}

const ARUDHA_CN: Record<string, string> = { AL: '外在形象', UL: '婚姻' }

// 北印度方盘：1–12 宫的中心点（300×300 坐标），宫位逆时针
const HOUSE_XY = [[150, 72], [75, 34], [32, 75], [75, 150], [32, 225], [75, 268], [150, 228], [225, 268], [268, 225], [225, 150], [268, 75], [225, 34]]
// 星座号写在各宫靠中心的那个角
const SIGN_XY = [[150, 132], [75, 64], [62, 80], [132, 154], [62, 228], [75, 244], [150, 176], [225, 244], [238, 228], [168, 154], [238, 80], [225, 64]]

function Kundali({ v }: { v: VedicChart }) {
  const asc = v.planets.find((p) => p.name === 'Asc')
  const byHouse: string[][] = Array.from({ length: 12 }, () => [])
  for (const p of v.planets) if (SHORT[p.name]) byHouse[p.house - 1].push(SHORT[p.name] + (p.retro ? 'ᴿ' : ''))
  return (
    <svg className="vd-kundali" viewBox="0 0 300 300" role="img" aria-label="北印度式本命盘">
      <path d="M150 1L225 76L150 150L75 76Z" className="vd-h1" />
      <path d="M1 1H299V299H1ZM1 1L299 299M299 1L1 299M150 1L299 150L150 299L1 150Z" fill="none" />
      {HOUSE_XY.map(([x, y], i) => {
        const ps = byHouse[i]
        return (
          <g key={i}>
            {asc && <text x={SIGN_XY[i][0]} y={SIGN_XY[i][1] + 4} className="vd-sn">{((asc.sign - 1 + i) % 12) + 1}</text>}
            {ps.map((t, k) => (
              <text key={k} x={x + (k % 2 ? 11 : -11) * (ps.length > 1 ? 1 : 0)} y={y + 5 + (Math.floor(k / 2) - (Math.ceil(ps.length / 2) - 1) / 2) * 17} className="vd-pl">{t}</text>
            ))}
            {i === 0 && <text x={150} y={34} className="vd-asc">命</text>}
          </g>
        )
      })}
    </svg>
  )
}

function Dashas({ v, today }: { v: VedicChart; today: string }) {
  const cur = v.dasha.findIndex((d) => today >= d.start && today < d.end)
  const [open, setOpen] = useState<number>(cur)
  return (
    <ol className="vd-dasha">
      {v.dasha.map((d, i) => (
        <li key={i} className={i === cur ? 'is-now' : today >= d.end ? 'is-past' : ''}>
          <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
            <b className="serif">{lordCn(d.lord)}</b>
            <span>{d.start.slice(0, 4)} — {d.end.slice(0, 4)}</span>
            <em>{PLANET_THEME[d.lord] ?? ''}</em>
          </button>
          {open === i && d.subs.length > 0 && (
            <ul>
              {d.subs.map((s, k) => (
                <li key={k} className={today >= s.start && today < s.end ? 'is-now' : ''}>
                  <span>{lordCn(s.lord)}</span>
                  <em>{dot(s.start)} — {dot(s.end)}</em>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  )
}

export function VedicPage({ profile: p }: { profile: Profile }) {
  const v = p.charts.vedic
  const [today] = useState(() => ymd(new Date()))
  if (!v) return <div className="page"><section className="block first"><h3 className="label">印度占星</h3><p className="soft">还没有导入印占盘，可以在「我的」里导入。</p></section></div>
  const { main, sub } = currentDasha(v, today)
  const asc = v.planets.find((x) => x.name === 'Asc')
  const savMax = Math.max(...v.sav, 1)

  return (
    <div className="page vedic">
      <section className="block first">
        <h3 className="label">当前大运</h3>
        {main ? (
          <>
            <div className="vd-now">
              <div><span>主限</span><b className="serif">{lordCn(main.lord)}</b><em>到 {dot(main.end)}</em></div>
              {sub && <div><span>子限</span><b className="serif">{lordCn(sub.lord)}</b><em>到 {dot(sub.end)}</em></div>}
            </div>
            <p className="vd-theme">
              这几年的主题：{PLANET_THEME[main.lord] ?? '—'}
              {sub && <>；眼下这段：{PLANET_THEME[sub.lord] ?? '—'}</>}
            </p>
          </>
        ) : <p className="soft">盘里没有覆盖今天的大运。</p>}
      </section>

      <section className="block">
        <h3 className="label">本命盘 D1</h3>
        <Kundali v={v} />
        <p className="vd-note">
          {asc && <>上升{RASI_CN[asc.sign - 1]} {fmtDeg(asc.deg)}。</>}
          小数字是星座号（1 白羊 … 12 双鱼），「命」所在是第一宫，宫位逆时针排；ᴿ 是逆行。{v.ayanamsa && <>岁差：{v.ayanamsa}。</>}
        </p>
      </section>

      <section className="block">
        <h3 className="label">行星</h3>
        <table className="vd-table">
          <thead><tr><th>星</th><th>星座</th><th>宫</th><th>星宿</th></tr></thead>
          <tbody>
            {v.planets.map((x) => (
              <tr key={x.name}>
                <td>{VEDIC_PLANET_CN[x.name] ?? x.name}{x.retro && <small> 逆</small>}</td>
                <td>{RASI_CN[x.sign - 1]} <small>{fmtDeg(x.deg)}</small></td>
                <td>{x.house}</td>
                <td>{x.nakshatra} <small>{x.pada} 足</small></td>
              </tr>
            ))}
          </tbody>
        </table>
        {v.moonNakshatra && <p className="vd-note">月宿：{v.moonNakshatra.cn}{v.moonNakshatra.en && ` ${v.moonNakshatra.en}`}{v.moonNakshatra.pada && ` · ${v.moonNakshatra.pada} 足`}</p>}
      </section>

      <section className="block">
        <h3 className="label">Vimsottari 大运</h3>
        <Dashas v={v} today={today} />
        <p className="vd-note">点一段可以展开子限。</p>
      </section>

      {v.karakas.length > 0 && (
        <section className="block">
          <h3 className="label">Jaimini 八星</h3>
          <dl className="kvs">
            {v.karakas.map((k) => (
              <div key={k.code} style={{ display: 'contents' }}>
                <dt>{k.code} {KARAKA_CN[k.code] ?? ''}</dt>
                <dd>{VEDIC_PLANET_CN[k.planet] ?? k.planet} <small>{k.degree.toFixed(2)}°</small></dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {v.sav.length === 12 && (
        <section className="block">
          <h3 className="label">各宫力量 SAV</h3>
          <div className="vd-sav">
            {v.sav.map((n, i) => (
              <div key={i} className={n >= 28 ? 'is-strong' : ''}>
                <em>{n}</em>
                <i style={{ height: `${Math.round((n / savMax) * 100)}%` }} />
                <span>{i + 1}</span>
              </div>
            ))}
          </div>
          <p className="vd-note">按宫位 1–12。平均约 28 分，28 及以上（金色）通常算有力。</p>
        </section>
      )}

      {v.yogas.length > 0 && (
        <section className="block">
          <h3 className="label">Yoga 组合</h3>
          <ul className="vd-yogas">
            {v.yogas.map((y) => (
              <li key={y.name}>
                <b>{y.name}</b>{y.en && <small> {y.en}</small>}
                <p>{y.desc}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {v.arudha.length > 0 && (
        <section className="block">
          <h3 className="label">Arudha 显象点</h3>
          <dl className="kvs">
            {v.arudha.map((a) => (
              <div key={a.key} style={{ display: 'contents' }}>
                <dt>{a.key}{ARUDHA_CN[a.key] ? ` ${ARUDHA_CN[a.key]}` : ''}</dt>
                <dd>{RASI_CN[a.sign - 1]} <small>第 {a.house} 宫</small></dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  )
}
