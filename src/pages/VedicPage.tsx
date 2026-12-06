import { useState } from 'react'
import type { Profile } from '../lib/profile'
import { PLANET_THEME } from '../lib/timeline'
import { currentDasha, RASI_CN, VEDIC_PLANET_CN, type VedicChart } from '../lib/parsers/vedic'
import { ymd } from '../lib/ganzhi'
import report from '../data/vedic-report.json'
import { vedicDay, type Segment } from '../lib/vedicDaily'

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

interface Report {
  method: string
  chartKey: string
  overview: string
  boards: { title: string; body: string[]; basis?: string }[]
  career?: { body: string[]; basis?: string }
  love?: { body: string[]; basis?: string }
  periods?: { lord: string; start: string; end: string; note: string; now?: boolean }[]
}
const REPORT = report as Report

/** 报告只对它写的那张盘显示：用上升星座 + 度数对上 */
function reportFor(v: VedicChart): Report | undefined {
  const asc = v.planets.find((p) => p.name === 'Asc')
  if (!asc) return undefined
  const [sign, deg] = REPORT.chartKey.split('-')
  const m = /(\d+)°(\d+)/.exec(deg ?? '')
  return m && Number(sign) === asc.sign && Math.abs(Number(m[1]) + Number(m[2]) / 60 - asc.deg) < 0.02 ? REPORT : undefined
}

function Reading({ r }: { r: Report }) {
  const [open, setOpen] = useState<number>(-1)
  const part = (title: string, x: { body: string[]; basis?: string }, i: number) => (
    <li key={title} className={open === i ? 'is-open' : ''}>
      <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}><b className="serif">{title}</b><span>{open === i ? '收起' : '展开'}</span></button>
      {open === i && (
        <div>
          {x.body.map((t, k) => <p key={k}>{t}</p>)}
          {x.basis && <small>依据：{x.basis}</small>}
        </div>
      )}
    </li>
  )
  return (
    <>
      <section className="block">
        <h3 className="label">本命总览</h3>
        <p className="vd-overview">{r.overview}</p>
      </section>
      <section className="block">
        <h3 className="label">十大板块</h3>
        <ul className="vd-read">{r.boards.map((b, i) => part(b.title, b, i))}</ul>
      </section>
      {(r.career || r.love) && (
        <section className="block">
          <h3 className="label">职业与感情</h3>
          <ul className="vd-read">
            {r.career && part('职业', r.career, 100)}
            {r.love && part('感情', r.love, 101)}
          </ul>
        </section>
      )}
      {r.periods && r.periods.length > 0 && (
        <section className="block">
          <h3 className="label">每段大运</h3>
          <ol className="vd-periods">
            {r.periods.map((x, i) => (
              <li key={i} className={x.now ? 'is-now' : ''}>
                <b className="serif">{lordCn(x.lord)}</b><span>{x.start} — {x.end}</span>
                <p>{x.note}</p>
              </li>
            ))}
          </ol>
        </section>
      )}
      <p className="vd-note">{r.method}。由 AI 按盘面数据写成，仅供参考。</p>
    </>
  )
}

const HOUSE_TEXT: Record<number, string> = {
  1: '回到本命月亮的星座，心情稳', 2: '花钱、口舌上留意', 3: '有冲劲，利主动', 4: '容易想家、情绪起伏', 5: '思虑多，少做重大决定',
  6: '利解决问题、处理琐事', 7: '利见人、合作', 8: '精力偏低，宜休息', 9: '运气一般，按部就班', 10: '利工作、办正事', 11: '利收获、社交', 12: '容易疲惫，少花钱',
}

const hm = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`
const segTime = (s: Segment, i: number, n: number) => (i === 0 ? `${hm(s.end)} 前` : i === n - 1 ? `${hm(s.start)} 起` : `${hm(s.start)}–${hm(s.end)}`)

/** 印占流日：今天 + 接下来 6 天 */
function VedicToday({ v }: { v: VedicChart }) {
  const [days] = useState(() => { const n = new Date(); return Array.from({ length: 7 }, (_, i) => vedicDay(v, new Date(n.getFullYear(), n.getMonth(), n.getDate() + i))).filter((d) => d !== undefined) })
  const t = days[0]
  if (!t) return null
  return (
    <section className="block first">
      <h3 className="label">今日流日</h3>
      <div className="vd-day">
        <b className={`serif vd-v vd-v-${t.verdict}`}>{t.verdict}</b>
        <div>
          <p>月亮在<b>{t.nakshatra}</b> <small>{t.nakshatraEn}</small>，{RASI_CN[t.sign - 1]}座</p>
          <p>星宿：{t.tara.name} <small>{t.tara.en}</small> · {t.tara.text}</p>
          <p>月亮：本命月亮起第 {t.chandraHouse} 宫 · {HOUSE_TEXT[t.chandraHouse]}</p>
        </div>
      </div>
      {t.segments.length > 1 && (
        <ol className="vd-segs">
          {t.segments.map((s, i) => (
            <li key={i}>
              <span>{segTime(s, i, t.segments.length)}</span>
              <b className={`vd-v-${s.verdict}`}>{s.verdict}</b>
              <em>{s.nakshatra} · {s.tara.name} · {RASI_CN[s.sign - 1]}第 {s.chandraHouse} 宫</em>
            </li>
          ))}
        </ol>
      )}
      <ol className="vd-week">
        {days.slice(1).map((d) => (
          <li key={d.date}>
            <span>{Number(d.date.slice(5, 7))}.{Number(d.date.slice(8))}</span>
            <b className={`vd-v-${d.verdict}`}>{d.verdict}</b>
            <em>{d.nakshatra} · {d.tara.name}{d.segments.length > 1 && <small> · {d.segments.slice(1).map((x, k) => `${hm(x.start)} 转${x.nakshatra !== d.segments[k].nakshatra ? x.nakshatra : `${RASI_CN[x.sign - 1]}座`}${x.verdict}`).join('，')}</small>}</em>
          </li>
        ))}
      </ol>
      <p className="vd-note">大字和每天一档按当天中午的月亮；月亮在当天换星宿或换星座时，下面列出各段的时间。星宿吉凶（Tara Bala）从你的本命月宿数起，月亮吉凶（Chandra Bala）从本命月亮所在星座数起。两样都好为「吉」，都不好为「慎」。</p>
    </section>
  )
}

export function VedicPage({ profile: p }: { profile: Profile }) {
  const v = p.charts.vedic
  const [today] = useState(() => ymd(new Date()))
  const [view, setView] = useState<'read' | 'chart'>('read')
  if (!v) return <div className="page"><section className="block first"><h3 className="label">印度占星</h3><p className="soft">还没有导入印占盘，可以在「我的」里导入。</p></section></div>
  const { main, sub } = currentDasha(v, today)
  const asc = v.planets.find((x) => x.name === 'Asc')
  const savMax = Math.max(...v.sav, 1)
  const r = reportFor(v)
  const tabs = r ? <nav className="subnav" role="tablist" aria-label="印占">{([['read', '解读'], ['chart', '盘面']] as const).map(([id, label]) => <button key={id} role="tab" aria-selected={view === id} className={view === id ? 'on' : ''} onClick={() => setView(id)}>{label}</button>)}</nav> : null
  if (r && view === 'read') return <div className="page vedic">{tabs}<VedicToday v={v} /><Reading r={r} /></div>

  return (
    <div className="page vedic">
      {tabs}
      <VedicToday v={v} />
      <section className="block">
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
