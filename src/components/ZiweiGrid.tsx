import { BRANCHES } from '../lib/ganzhi'
import { HUA_NAMES, type ZiweiChart } from '../lib/ziwei'

/** 地支 → 4×4 盘面里的 [行, 列]（巳午未申在上，寅丑子亥在下） */
const POS: Record<number, [number, number]> = {
  5: [1, 1], 6: [1, 2], 7: [1, 3], 8: [1, 4],
  4: [2, 1], 9: [2, 4],
  3: [3, 1], 10: [3, 4],
  2: [4, 1], 1: [4, 2], 0: [4, 3], 11: [4, 4],
}

/** 盘面上显示的辅星（其余杂曜省略，点开宫位看全部） */
const SHOWN_MINOR = ['文昌', '文曲', '左辅', '右弼', '天魁', '天钺', '禄存', '擎羊', '陀罗', '火星', '铃星', '地空', '地劫', '天马']

export function ZiweiGrid({ chart, currentDaxianBranch, liuRiBranch, mingZhu, shenZhu }: {
  chart: ZiweiChart
  currentDaxianBranch?: number
  liuRiBranch?: number
  mingZhu?: string
  shenZhu?: string
}) {
  const hua = (star: string) => {
    const i = chart.birthSihua?.indexOf(star) ?? -1
    return i >= 0 ? HUA_NAMES[i].slice(1) : null
  }
  const dx = chart.daxian?.find((d) => d.branch === currentDaxianBranch)
  return (
    <div className="zg" role="grid" aria-label="紫微斗数命盘">
      {chart.palaces.map((p) => {
        const [r, c] = POS[p.branch]
        const minors = p.minorStars.filter((s) => SHOWN_MINOR.includes(s))
        const cls = ['zg-cell', p.branch === chart.mingGong && 'is-ming', p.branch === currentDaxianBranch && 'is-dx'].filter(Boolean).join(' ')
        return (
          <div key={p.branch} className={cls} style={{ gridRow: r, gridColumn: c }} role="gridcell" aria-label={`${p.name}，${p.majorStars.join('、') || '无主星'}`}>
            <div className="zg-major">
              {p.majorStars.map((s) => (
                <span key={s} className="serif">
                  {s}
                  {p.brightness?.[s] && <small>{p.brightness[s]}</small>}
                  {hua(s) && <b className="hua">{hua(s)}</b>}
                </span>
              ))}
              {!p.majorStars.length && <span className="zg-empty">空宫</span>}
            </div>
            <div className="zg-minor">
              {minors.map((s) => (
                <span key={s}>{s}{hua(s) && <b className="hua">{hua(s)}</b>}</span>
              ))}
            </div>
            <div className="zg-foot">
              <span className="zg-name">{p.name}{p.isBody && <i>身</i>}</span>
              <span className="zg-gz">{p.ganzhi ?? BRANCHES[p.branch]}</span>
            </div>
            {p.branch === liuRiBranch && <span className="zg-today" title="今天的流日命宫">今</span>}
          </div>
        )
      })}
      <div className="zg-center" style={{ gridRow: '2 / 4', gridColumn: '2 / 4' }}>
        <p className="zg-c1 serif">
          命{chart.mingGong !== undefined ? BRANCHES[chart.mingGong] : '—'}
          <span>·</span>
          身{chart.shenGong !== undefined ? BRANCHES[chart.shenGong] : '—'}
        </p>
        {chart.wuxingJu && <p>{chart.wuxingJu.endsWith('局') ? chart.wuxingJu : `${chart.wuxingJu}局`}</p>}
        {(mingZhu || shenZhu) && <p>命主{mingZhu ?? '—'} · 身主{shenZhu ?? '—'}</p>}
        {chart.birthSihua && (
          <p className="zg-hua">
            {chart.birthSihua.map((s, i) => <span key={i}>{s}<b>{HUA_NAMES[i].slice(1)}</b></span>)}
          </p>
        )}
        {dx && <p className="zg-dx">现行大限 {dx.ganzhi} · {dx.ageFrom}–{dx.ageTo}岁</p>}
      </div>
    </div>
  )
}
