import { useEffect, useMemo, useRef, useState } from 'react'
import { guaText, isMoving, isYang, randomCoins, TOSS_NAME, tossOf, zhuangGua, type Coins, type Liuyao, type Toss } from '../lib/liuyao'

/** 点「解卦」：把卦复制下来，跳到这个 Claude 会话里粘贴 */
const CLAUDE_SESSION = 'https://claude.ai/code/session_014rZfQ62ATCrc3Du8P4iT5a'
const KEY = 'xuanche.liuyao.history'
const POS = ['初', '二', '三', '四', '五', '上']

/** 12×12 像素铜钱：外圆、方孔；字面在孔四边各一个「字」，背面是光面 */
function PixelCoin({ back }: { back: boolean }) {
  const px: [number, number, string][] = []
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) {
    const d = Math.hypot(x - 5.5, y - 5.5)
    if (d > 6) continue
    const inHole = x >= 5 && x <= 6 && y >= 5 && y <= 6
    if (inHole) continue
    const holeRim = x >= 4 && x <= 7 && y >= 4 && y <= 7
    let c = d > 5 ? 'var(--ly-coin-dark)' : holeRim ? 'var(--ly-coin-dark)' : 'var(--ly-coin)'
    if (!back && !holeRim && d <= 5 && ((x === 5 || x === 6) && (y === 2 || y === 9) || (y === 5 || y === 6) && (x === 2 || x === 9))) c = 'var(--ly-coin-dark)'
    if (back && d <= 5 && d > 3.6 && x + y < 9) c = 'var(--ly-coin-hi)'
    px.push([x, y, c])
  }
  return (
    <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-label={back ? '背' : '字'}>
      {px.map(([x, y, c]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={c} />)}
    </svg>
  )
}

/** 像素爻：阳一整条，阴中间断开 */
function Bar({ yang, moving }: { yang: boolean; moving?: boolean }) {
  return <span className={`ly-bar${yang ? '' : ' yin'}${moving ? ' mv' : ''}`}><i /><i /></span>
}

interface Saved { at: number; question: string; text: string }
const loadHist = (): Saved[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

export function LiuyaoPage() {
  const [question, setQuestion] = useState('')
  const [tosses, setTosses] = useState<Toss[]>([])
  const [coins, setCoins] = useState<Coins>([true, false, true])
  const [flipping, setFlipping] = useState(false)
  const [start, setStart] = useState<Date | null>(null)
  const [copied, setCopied] = useState(false)
  const [hist, setHist] = useState<Saved[]>(loadHist)
  const timer = useRef<number>(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const done = tosses.length === 6
  const gua: Liuyao | null = useMemo(() => (done && start ? zhuangGua(tosses, start, question.trim()) : null), [done, start, tosses, question])
  const text = gua ? guaText(gua) : ''

  const tossOnce = () => {
    if (flipping || done) return
    const t0 = start ?? new Date()
    if (!start) setStart(t0)
    setFlipping(true)
    timer.current = window.setTimeout(() => {
      const c = randomCoins()
      setCoins(c)
      setFlipping(false)
      setTosses((ts) => (ts.length < 6 ? [...ts, tossOf(c)] : ts))
    }, 650)
  }
  // 一口气摇完：每摇完一次，由 effect 接着摇下一次
  const [auto, setAuto] = useState(false)
  useEffect(() => { if (auto && !flipping && tosses.length < 6) tossOnce(); if (tosses.length === 6) setAuto(false) }, [auto, flipping, tosses.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => { setTosses([]); setStart(null); setCopied(false); setAuto(false) }

  const copy = () => {
    if (!gua) return
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopied(true)
    const next = [{ at: Date.now(), question: gua.question, text }, ...hist.filter((h) => h.text !== text)].slice(0, 12)
    setHist(next)
    localStorage.setItem(KEY, JSON.stringify(next))
  }

  return (
    <div className="page ly">
      <header className="ly-head">
        <p className="ly-kicker">LIU YAO · 电子摇卦</p>
        <h2>六爻</h2>
        <p className="ly-sub">心里默念所问，一事一问。三枚铜钱摇六次，从初爻往上记。</p>
      </header>

      <label className="ly-box ly-q">
        <span>所问之事</span>
        <textarea rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="愿你所问皆有回音，所行皆是坦途。" disabled={tosses.length > 0} />
      </label>

      <section className="ly-box ly-table" aria-live="polite">
        <div className={`ly-coins${flipping ? ' flip' : ''}`}>
          {coins.map((b, i) => <span key={i} className="ly-coin" style={{ animationDelay: `${i * 60}ms` }}><PixelCoin back={b} /></span>)}
        </div>
        <p className="ly-now">
          {flipping ? '摇……' : tosses.length ? `第 ${tosses.length} 次：${coins.filter(Boolean).length} 背 · ${TOSS_NAME[tosses[tosses.length - 1]]}` : '还没摇'}
        </p>
        <ol className="ly-stack">
          {[5, 4, 3, 2, 1, 0].map((i) => {
            const t = tosses[i]
            return (
              <li key={i} className={t ? 'on' : ''}>
                <em>{POS[i]}</em>
                {t ? <><Bar yang={isYang(t)} moving={isMoving(t)} /><b>{isMoving(t) ? (isYang(t) ? '○' : '×') : ''}</b></> : <span className="ly-bar ghost"><i /><i /></span>}
              </li>
            )
          })}
        </ol>
        {!done ? (
          <div className="ly-acts">
            <button className="ly-btn main" onClick={() => tossOnce()} disabled={flipping}>摇一次（{tosses.length}/6）</button>
            <button className="ly-btn" onClick={() => setAuto(true)} disabled={flipping || auto}>一口气摇完</button>
          </div>
        ) : (
          <div className="ly-acts"><button className="ly-btn" onClick={reset}>重新摇</button></div>
        )}
      </section>

      {gua && (
        <section className="ly-box ly-gua">
          <div className="ly-names">
            <div><small>本卦</small><strong>{gua.ben.name}</strong><span>{gua.palace}{gua.kind} · 属{gua.palaceElement}</span></div>
            {gua.bian ? <div><small>变卦</small><strong>{gua.bian.name}</strong><span>{gua.yaos.filter((y) => y.moving).map((y) => `${POS[y.pos - 1]}爻`).join('、')}动</span></div>
              : <div><small>静卦</small><strong>无动爻</strong><span>只看本卦</span></div>}
          </div>
          <p className="ly-time">{gua.month}月　{gua.day}日　旬空 {gua.xunkong}</p>
          <table className="ly-zhuang">
            <tbody>
              {[...gua.yaos].reverse().map((y) => (
                <tr key={y.pos} className={y.moving ? 'mv' : ''}>
                  <td className="shen">{y.shen}</td>
                  <td className="qin">
                    {y.liuqin}<b>{y.ganzhi[1]}{y.element}</b>
                    {(y.kong || y.yuepo) && <i>{y.kong ? '空' : ''}{y.yuepo ? '破' : ''}</i>}
                    {y.fu && <small>伏 {y.fu.liuqin}{y.fu.ganzhi[1]}{y.fu.element}</small>}
                  </td>
                  <td><Bar yang={y.yang} moving={y.moving} /></td>
                  <td className="sy">{y.shi ? '世' : y.ying ? '应' : ''}{y.moving ? (y.yang ? '○' : '×') : ''}</td>
                  <td className="bian">{y.bian ? <>→ {y.bian.liuqin}<b>{y.bian.ganzhi[1]}{y.bian.element}</b>{y.bian.kong && <i>空</i>}</> : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <a className="ly-btn main wide" href={CLAUDE_SESSION} target="_blank" rel="noreferrer" onClick={copy}>解卦 → 去问 Claude</a>
          <p className="ly-tip">{copied ? '卦已经复制好了，到会话里长按输入框粘贴、发送就行。' : '点了会先把卦复制下来，再打开和 Claude 的会话。'}</p>
        </section>
      )}

      {hist.length > 0 && (
        <section className="ly-hist">
          <h3>摇过的卦</h3>
          <ul>
            {hist.map((h) => {
              const d = new Date(h.at)
              return (
                <li key={h.at}>
                  <span>{d.getMonth() + 1}/{d.getDate()} {String(d.getHours()).padStart(2, '0')}:{String(d.getMinutes()).padStart(2, '0')}</span>
                  <b>{h.question || '（未写所问）'}</b>
                  <em>{h.text.split('\n')[3]?.replace(/^本卦：/, '').replace(/（.*?）/, '')}</em>
                  <a href={CLAUDE_SESSION} target="_blank" rel="noreferrer" onClick={() => navigator.clipboard?.writeText(h.text).catch(() => {})}>再问</a>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
