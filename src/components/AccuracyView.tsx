import { accuracyAll } from '../lib/log'
import type { AppData } from '../lib/store'

/** 汇总所有标过「准 / 不准」的记录 */
export function AccuracyView({ data }: { data: AppData }) {
  const a = accuracyAll([
    { name: '下周预言', items: data.prophecy.flatMap((r) => r.days) },
    { name: '塔罗', items: data.tarot },
    { name: '梅花易数', items: data.meihua },
  ])
  return (
    <>
      <section className="block first">
        <h3 className="label">总的准确率</h3>
        {a.rate === null ? (
          <p className="soft">还没有标过准不准。在「命盘 · 下周」存下预言，或在「占卜」的记录后面点「准 / 不准」，这里就会汇总。</p>
        ) : (
          <>
            <p className="acc-big serif">{a.rate}<small>%</small></p>
            <p className="soft">标了 {a.marked} 次，准 {a.hit} 次</p>
          </>
        )}
      </section>
      <section className="block">
        <h3 className="label">分开看</h3>
        <ul className="acc-rows">
          {a.rows.map((r) => (
            <li key={r.name}>
              <div className="row-between">
                <span>{r.name}</span>
                <span className="acc-n">{r.rate === null ? <span className="soft">没标过</span> : <><b className="serif">{r.rate}%</b><small>（{r.hit}/{r.marked}）</small></>}</span>
              </div>
              <span className="hb-track" aria-hidden><i style={{ width: `${r.rate ?? 0}%` }} /></span>
              <small className="soft">共 {r.total} 条，{r.total - r.marked} 条还没标</small>
            </li>
          ))}
        </ul>
        <p className="soft f-hint gap-top">次数少的时候百分比波动很大，标满二三十次再看比较有意义。</p>
      </section>
    </>
  )
}
