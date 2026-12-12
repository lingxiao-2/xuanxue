import { useState } from 'react'
import type { Profile } from '../lib/profile'
import { LiuyaoPage } from './LiuyaoPage'
import { VedicPage } from './VedicPage'

/** 占卜：印占和六爻合成一页，顶上点一下切换 */
type Sub = 'vedic' | 'liuyao'
const SUBS: [Sub, string][] = [['vedic', '印占'], ['liuyao', '六爻']]

export function ZhanPage({ profile }: { profile: Profile }) {
  const [sub, setSub] = useState<Sub>('vedic')
  return (
    <>
      <nav className="subnav" role="tablist" aria-label="占卜">
        {SUBS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={sub === id} className={sub === id ? 'on' : ''} onClick={() => setSub(id)}>{label}</button>
        ))}
      </nav>
      {sub === 'vedic' && <VedicPage profile={profile} />}
      {sub === 'liuyao' && <LiuyaoPage />}
    </>
  )
}
