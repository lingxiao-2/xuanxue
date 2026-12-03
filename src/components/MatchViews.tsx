import { useState } from 'react'
import { chartsOf } from '../lib/fortune'
import { STEMS } from '../lib/ganzhi'
import { ELEMENT_LUCK } from '../lib/lucky'
import { dayMasterElement, match, yearAnimal } from '../lib/match'
import { natal } from '../lib/natal'
import type { Profile } from '../lib/profile'
import { TarotCardFace } from './TarotView'

function PersonPick({ profiles, value, onChange, label }: { profiles: Profile[]; value: string; onChange: (id: string) => void; label: string }) {
  return (
    <label className="f-row">
      <span>{label}</span>
      <select className="field" value={value} onChange={(e) => onChange(e.target.value)}>
        {profiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
  )
}

const NeedMore = () => <p className="soft">至少要有两个档案。到「我的 → 档案」里添加朋友、室友，导入或填好生日就能合。</p>

export function MatchView({ profiles, activeId }: { profiles: Profile[]; activeId: string }) {
  const [aId, setA] = useState(activeId)
  const [bId, setB] = useState(() => profiles.find((p) => p.id !== activeId)?.id ?? activeId)
  if (profiles.length < 2) return <section className="block first"><h3 className="label">合盘</h3><NeedMore /></section>
  const a = profiles.find((p) => p.id === aId) ?? profiles[0]
  const b = profiles.find((p) => p.id === bId) ?? profiles[1]
  const m = a.id !== b.id ? match(a, b) : null
  return (
    <section className="block first">
      <h3 className="label">合盘</h3>
      <div className="f-2">
        <PersonPick profiles={profiles} value={a.id} onChange={setA} label="甲" />
        <PersonPick profiles={profiles} value={b.id} onChange={setB} label="乙" />
      </div>
      {!m ? (
        <p className="soft">选两个不同的人。</p>
      ) : (
        <>
          <div className="mt">
            <div className="mt-p"><b className="serif">{STEMS[chartsOf(a).bazi.dayStem]}</b><span>{a.name} · {yearAnimal(a)}</span></div>
            <div className="mt-s"><b className="serif">{m.score}</b><span>{m.label}</span></div>
            <div className="mt-p"><b className="serif">{STEMS[chartsOf(b).bazi.dayStem]}</b><span>{b.name} · {yearAnimal(b)}</span></div>
          </div>
          <ul className="pts">
            {m.points.map((p, i) => (
              <li key={i} className={p.score > 0 ? 'up' : p.score < 0 ? 'down' : ''}>
                <span className="pts-s">{p.score > 0 ? `+${p.score}` : p.score < 0 ? `−${-p.score}` : '±0'}</span>
                <span>{p.text}</span>
              </li>
            ))}
          </ul>
          <p className="soft f-hint">只按两人的八字（日干、日支、生肖）和各自喜忌推算。</p>
        </>
      )}
    </section>
  )
}

/** 宿舍五行关系图：每人一个点（日主五行），相生实线红箭头、相克虚线灰箭头、同五行细线 */
function RoomGraph({ people }: { people: Profile[] }) {
  const n = people.length
  const R = n <= 2 ? 0 : 100
  const pts = people.map((p, i) => {
    const ang = n === 2 ? Math.PI * i : (Math.PI * 2 * i) / n - Math.PI / 2
    const x = n === 2 ? 160 + (i === 0 ? -90 : 90) : 160 + R * Math.cos(ang)
    const y = n === 2 ? 150 : 150 + R * Math.sin(ang)
    return { p, x, y, e: dayMasterElement(p) }
  })
  const edges: { x1: number; y1: number; x2: number; y2: number; kind: 'gen' | 'ctrl' | 'same' }[] = []
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const m = match(pts[i].p, pts[j].p)
      let [s, t] = [pts[i], pts[j]]
      let kind: 'gen' | 'ctrl' | 'same' = 'same'
      if (m.flow === 'a-gen-b') kind = 'gen'
      else if (m.flow === 'b-gen-a') { kind = 'gen'; [s, t] = [t, s] }
      else if (m.flow === 'a-ctrl-b') kind = 'ctrl'
      else if (m.flow === 'b-ctrl-a') { kind = 'ctrl'; [s, t] = [t, s] }
      const dx = t.x - s.x
      const dy = t.y - s.y
      const len = Math.hypot(dx, dy) || 1
      const off = 30
      edges.push({ x1: s.x + (dx / len) * off, y1: s.y + (dy / len) * off, x2: t.x - (dx / len) * (off + 4), y2: t.y - (dy / len) * (off + 4), kind })
    }
  }
  return (
    <svg className="room" viewBox="0 0 320 300" role="img" aria-label="宿舍五行关系图">
      <defs>
        <marker id="ah-gen" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" className="ah-gen" /></marker>
        <marker id="ah-ctrl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" className="ah-ctrl" /></marker>
      </defs>
      {edges.map((e, i) => (
        <line key={i} {...e} className={`ed ed-${e.kind}`} markerEnd={e.kind === 'same' ? undefined : `url(#ah-${e.kind})`} />
      ))}
      {pts.map(({ p, x, y, e }) => (
        <g key={p.id} transform={`translate(${x} ${y})`}>
          <circle r="26" className="nd" />
          <text className="nd-e" dy="8">{e}</text>
          <text className="nd-n" dy="46">{p.name}</text>
        </g>
      ))}
    </svg>
  )
}

export function RoomView({ profiles }: { profiles: Profile[] }) {
  const [sel, setSel] = useState<string[]>(() => profiles.slice(0, 4).map((p) => p.id))
  if (profiles.length < 2) return <section className="block first"><h3 className="label">室友速配</h3><NeedMore /></section>
  const people = profiles.filter((p) => sel.includes(p.id))
  const pairs = people.flatMap((a, i) => people.slice(i + 1).map((b) => match(a, b))).sort((x, y) => y.score - x.score)
  return (
    <>
      <section className="block first">
        <h3 className="label">室友 · 朋友速配</h3>
        <div className="chips wrap" role="group" aria-label="选人">
          {profiles.map((p) => (
            <button key={p.id} aria-pressed={sel.includes(p.id)} className={`pill${sel.includes(p.id) ? ' on' : ''}`} onClick={() => setSel((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))}>
              {p.name}
            </button>
          ))}
        </div>
        {people.length < 2 ? <p className="soft">至少选两个人。</p> : (
          <>
            <RoomGraph people={people} />
            <p className="soft room-legend"><i className="lg-gen" />相生（箭头指向被生的人）<i className="lg-ctrl" />相克　<i className="lg-same" />同五行</p>
          </>
        )}
      </section>
      {pairs.length > 0 && (
        <section className="block">
          <h3 className="label">两两配对</h3>
          <ul className="pairs">
            {pairs.map((m) => (
              <li key={m.a.id + m.b.id}>
                <span className="pr-n">{m.a.name} × {m.b.name}</span>
                <b className="serif">{m.score}</b>
                <span className="pr-l">{m.label}</span>
                <span className="pr-why">{m.points.reduce((best, p) => (Math.abs(p.score) > Math.abs(best.score) ? p : best), m.points[0]).text}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

export function NatalView({ profile: p }: { profile: Profile }) {
  const n = natal(p)
  return (
    <>
      <section className="block first">
        <h3 className="label">{p.name}的本命小档案</h3>
        <div className="nt-ln">
          <b className="serif">{n.lifeNumber}</b>
          <div><span>生命灵数</span><p>{n.lifeText}</p></div>
        </div>
      </section>
      <section className="block">
        <h3 className="label">本命塔罗</h3>
        <div className="spread n2">
          <TarotCardFace d={{ id: n.tarot.personality.id, reversed: false, position: '人格牌' }} flipped />
          <TarotCardFace d={{ id: n.tarot.soul.id, reversed: false, position: '灵魂牌' }} flipped />
        </div>
        <dl className="kvs">
          <dt>人格牌</dt><dd>{n.tarot.personality.name}：{n.tarot.personality.text}</dd>
          <dt>灵魂牌</dt><dd>{n.tarot.soul.name}：{n.tarot.soul.text}</dd>
        </dl>
      </section>
      <section className="block">
        <h3 className="label">幸运</h3>
        <dl className="kvs">
          <dt>五行</dt><dd>{n.luck.elements.join('、')}{p.xi.length ? '（喜用）' : '（没设喜用，按日主推）'}</dd>
          <dt>颜色</dt><dd>{n.luck.colors.join('、')}</dd>
          <dt>方位</dt><dd>{n.luck.directions.join('、')}</dd>
          <dt>数字</dt><dd>{n.luck.numbers.join(' ')}</dd>
          <dt>小物件</dt><dd>{n.luck.elements.map((e) => LUCK_ITEM[e]).join('；')}</dd>
        </dl>
      </section>
      <section className="block">
        <h3 className="label">月宿 · 贵人 · 合拍生肖</h3>
        <dl className="kvs">
          <dt>月宿</dt>
          <dd>{n.moon ? <>{n.moon.cn}{n.moon.en && <small> {n.moon.en}</small>}{n.moon.pada && <small> · {n.moon.pada} 足</small>}</> : <span className="soft">{p.baziZiweiOnly ? '只看八字紫微时不显示' : '导入印占盘后显示'}</span>}</dd>
          <dt>属相</dt><dd>{n.animal}</dd>
          <dt>贵人</dt><dd>属{n.guiren.map((g) => g.animal).join('、属')}的人（天乙贵人{n.guiren.map((g) => g.branch).join('')}）</dd>
          <dt>合拍</dt><dd>{n.harmony.map((h) => `属${h.animal}（${h.why}）`).join('、')}</dd>
          <dt>易冲</dt><dd>属{n.clash}的人，相处多些耐心</dd>
        </dl>
      </section>
    </>
  )
}

const LUCK_ITEM: Record<keyof typeof ELEMENT_LUCK, string> = {
  木: '绿植、木质小物、书',
  火: '暖色灯、红绳',
  土: '陶瓷、石头摆件',
  金: '银饰、金属书签、白色小物',
  水: '水杯、玻璃、黑色或深蓝的小物',
}
