import { CalendarDays, Layers, NotebookPen, PiggyBank, Settings, SquareCheckBig } from 'lucide-react'
import { useState } from 'react'
import { TodayPage } from './pages/TodayPage'
import { useAppData } from './lib/useAppData'

type Tab = 'today' | 'tarot' | 'money' | 'check' | 'mood'
const TABS: { id: Tab; label: string; Icon: typeof CalendarDays }[] = [
  { id: 'today', label: '今日', Icon: CalendarDays },
  { id: 'tarot', label: '塔罗', Icon: Layers },
  { id: 'money', label: '攒钱', Icon: PiggyBank },
  { id: 'check', label: '打卡', Icon: SquareCheckBig },
  { id: 'mood', label: '心情', Icon: NotebookPen },
]

export default function App() {
  const { data, update } = useAppData()
  const [tab, setTab] = useState<Tab>('today')
  const profile = data.profiles.find((p) => p.id === data.activeProfileId) ?? data.profiles[0]

  return (
    <div className="app">
      <header className="topbar">
        <h1 className="serif">玄澈每日簿</h1>
        <button className="icon-btn" aria-label="设置">
          <Settings size={20} strokeWidth={1.6} />
        </button>
      </header>

      {tab === 'today' && data.profiles.length > 0 && (
        <div className="who" role="tablist" aria-label="看谁的运势">
          {data.profiles.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={p.id === profile.id}
              className={p.id === profile.id ? 'on' : ''}
              onClick={() => update((d) => ({ ...d, activeProfileId: p.id }))}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      <main>
        {tab === 'today' ? <TodayPage profile={profile} /> : <p className="card muted">这一页在确认首页风格后制作。</p>}
        <footer className="foot">运势按八字和紫微推算，仅供参考</footer>
      </main>

      <nav className="tabbar" aria-label="主导航">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon size={22} strokeWidth={1.5} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
