import { useState } from 'react'
import type { AppData, TarotRecord } from '../lib/store'
import { newId, pushRecord } from '../lib/store'
import { card, draw, meaning, SPREADS, spreadSummary, type DrawnCard, type SpreadId } from '../lib/tarot'
import { SUIT_THEME } from '../lib/tarot-data'
import { HistoryList } from './divine-bits'

const CN = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '廿一']
const SUIT_GLYPH = { 权杖: '杖', 圣杯: '杯', 宝剑: '剑', 星币: '币' } as const

export function TarotCardFace({ d, flipped, onFlip, delay = 0 }: { d: DrawnCard; flipped: boolean; onFlip?: () => void; delay?: number }) {
  const c = card(d.id)
  const glyph = c.major !== null ? CN[c.major] : SUIT_GLYPH[c.suit!]
  return (
    <button
      className={`tc${flipped ? ' flipped' : ''}`}
      style={{ animationDelay: `${delay}ms` }}
      onClick={onFlip}
      disabled={flipped || !onFlip}
      aria-label={flipped ? `${d.position}：${c.name}${d.reversed ? '逆位' : '正位'}` : `${d.position}，点一下翻开`}
    >
      <span className="tc-inner">
        <span className="tc-back" aria-hidden><i /></span>
        <span className="tc-front">
          <span className="tc-no">{c.major !== null ? 'MAJOR' : c.suit}</span>
          <b className={`tc-glyph serif${d.reversed ? ' rev' : ''}`}>{glyph}</b>
          <span className="tc-name serif">{c.name}</span>
          <span className={d.reversed ? 'tc-ori rev' : 'tc-ori'}>{d.reversed ? '逆位' : '正位'}</span>
        </span>
      </span>
      <span className="tc-pos">{d.position}</span>
    </button>
  )
}

export function TarotView({ data, update }: { data: AppData; update: (fn: (d: AppData) => AppData) => void }) {
  const [spread, setSpread] = useState<SpreadId>('sbs')
  const [question, setQuestion] = useState('')
  const [cur, setCur] = useState<TarotRecord | null>(null)
  const [flipped, setFlipped] = useState<boolean[]>([])

  const doDraw = () => {
    const rec: TarotRecord = { id: newId(), at: new Date().toISOString(), question: question.trim(), spread, cards: draw(spread), accurate: null }
    update((d) => ({ ...d, tarot: pushRecord(d.tarot, rec) }))
    setCur(rec)
    setFlipped(rec.cards.map(() => false))
  }
  const open = (r: TarotRecord) => {
    setCur(r)
    setFlipped(r.cards.map(() => true))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const all = flipped.length > 0 && flipped.every(Boolean)

  return (
    <>
      <section className="block first">
        <h3 className="label">塔罗</h3>
        <input className="field" placeholder="心里想着的问题（可不写）" maxLength={60} value={question} onChange={(e) => setQuestion(e.target.value)} />
        <div className="seg seg-wide" role="radiogroup" aria-label="牌阵">
          {(Object.keys(SPREADS) as SpreadId[]).map((s) => (
            <button key={s} role="radio" aria-checked={spread === s} className={spread === s ? 'on' : ''} onClick={() => setSpread(s)}>{SPREADS[s].name}</button>
          ))}
        </div>
        <button className="btn btn-primary btn-wide" onClick={doDraw}>洗牌 · 抽牌</button>
      </section>

      {cur && (
        <section className="block" key={cur.id}>
          {cur.question && <p className="tq serif">「{cur.question}」</p>}
          <div className={`spread n${cur.cards.length}`}>
            {cur.cards.map((d, i) => (
              <TarotCardFace key={i} d={d} flipped={flipped[i]} delay={i * 90} onFlip={() => setFlipped((f) => f.map((v, j) => (j === i ? true : v)))} />
            ))}
          </div>
          {!all && (
            <p className="soft center">
              点牌翻开，或 <button className="link" onClick={() => setFlipped(cur.cards.map(() => true))}>全部翻开</button>
            </p>
          )}
          {cur.cards.some((_, i) => flipped[i]) && (
            <ol className="reading">
              {cur.cards.map((d, i) =>
                flipped[i] ? (
                  <li key={i}>
                    <span className="rd-pos">{d.position}</span>
                    <div>
                      <b className="serif">{card(d.id).name}<em>{d.reversed ? '逆位' : '正位'}</em></b>
                      <p>{meaning(d)}</p>
                      {card(d.id).suit && <small>{card(d.id).suit}：{SUIT_THEME[card(d.id).suit!]}</small>}
                    </div>
                  </li>
                ) : null,
              )}
            </ol>
          )}
          {all && cur.cards.length > 1 && <p className="rd-sum">{spreadSummary(cur.cards)}</p>}
        </section>
      )}

      <section className="block">
        <h3 className="label">塔罗记录</h3>
        <HistoryList
          items={data.tarot}
          onOpen={open}
          render={(r) => r.cards.map((d) => `${card(d.id).name}${d.reversed ? '(逆)' : ''}`).join(' · ')}
          onVerdict={(id, v) => update((d) => ({ ...d, tarot: d.tarot.map((x) => (x.id === id ? { ...x, accurate: v } : x)) }))}
          onRemove={(id) => update((d) => ({ ...d, tarot: d.tarot.filter((x) => x.id !== id) }))}
        />
      </section>
    </>
  )
}
