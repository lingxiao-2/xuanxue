import { useState } from 'react'
import { MatchView, NatalView, RoomView } from '../components/MatchViews'
import { MeihuaView } from '../components/MeihuaView'
import { TarotView } from '../components/TarotView'
import type { Profile } from '../lib/profile'
import type { AppData } from '../lib/store'

type Sub = 'tarot' | 'meihua' | 'match' | 'room' | 'natal'
const SUBS: [Sub, string][] = [['tarot', '塔罗'], ['meihua', '梅花'], ['match', '合盘'], ['room', '速配'], ['natal', '本命']]

export function DivinePage({ data, update, profile }: { data: AppData; update: (fn: (d: AppData) => AppData) => void; profile: Profile }) {
  const [sub, setSub] = useState<Sub>('tarot')
  return (
    <div className="page">
      <nav className="subnav" role="tablist" aria-label="占卜">
        {SUBS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={sub === id} className={sub === id ? 'on' : ''} onClick={() => setSub(id)}>{label}</button>
        ))}
      </nav>
      {sub === 'tarot' && <TarotView data={data} update={update} />}
      {sub === 'meihua' && <MeihuaView data={data} update={update} />}
      {sub === 'match' && <MatchView profiles={data.profiles} activeId={profile.id} />}
      {sub === 'room' && <RoomView profiles={data.profiles} />}
      {sub === 'natal' && <NatalView profile={profile} />}
    </div>
  )
}
