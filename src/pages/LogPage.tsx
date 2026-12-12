import { useState } from 'react'
import { AccuracyView } from '../components/AccuracyView'
import { CheckinView } from '../components/CheckinView'
import { DietView } from '../components/DietView'
import { EnglishView } from '../components/EnglishView'
import { EuropeView } from '../components/EuropeView'
import { MoodView } from '../components/MoodView'
import { SavingsView } from '../components/SavingsView'
import type { AppData } from '../lib/store'

type Sub = 'save' | 'check' | 'diet' | 'mood' | 'acc' | 'europe' | 'english'
const SUBS: [Sub, string][] = [['save', '攒钱'], ['check', '打卡'], ['diet', '饮食'], ['mood', '心情'], ['acc', '准确率'], ['europe', '欧洲'], ['english', '英语']]

/** 自我监督：只记在本人档案名下，不跟着顶部切换档案 */
export function LogPage({ data, update }: { data: AppData; update: (fn: (d: AppData) => AppData) => void }) {
  const [sub, setSub] = useState<Sub>('save')
  return (
    <div className="page">
      <nav className="subnav" role="tablist" aria-label="记录">
        {SUBS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={sub === id} className={sub === id ? 'on' : ''} onClick={() => setSub(id)}>{label}</button>
        ))}
      </nav>
      {sub === 'save' && <SavingsView data={data} update={update} />}
      {sub === 'check' && <CheckinView data={data} update={update} />}
      {sub === 'diet' && <DietView data={data} update={update} />}
      {sub === 'mood' && <MoodView data={data} update={update} />}
      {sub === 'acc' && <AccuracyView data={data} />}
      {sub === 'europe' && <EuropeView data={data} update={update} />}
      {sub === 'english' && <EnglishView data={data} update={update} />}
    </div>
  )
}
