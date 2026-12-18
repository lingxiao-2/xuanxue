import { CalendarDays, CircleUserRound, Flower2, ScrollText } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { today } from './components/DayTools'
import { ChartPage } from './pages/ChartPage'
import { DivinePage } from './pages/DivinePage'
import { FrontierPage } from './pages/FrontierPage'
import { LiuyaoPage } from './pages/LiuyaoPage'
import { LogPage } from './pages/LogPage'
import { MePage } from './pages/MePage'
import { TodayPage } from './pages/TodayPage'
import { VedicPage } from './pages/VedicPage'
import { ZhanPage } from './pages/ZhanPage'
import { Onboarding } from './components/Onboarding'
import { ZenWall } from './components/ZenWall'
import { LotusMark } from './components/LotusMark'
import { useAppData } from './lib/useAppData'

type Tab = 'today' | 'zhan' | 'liuyao' | 'frontier' | 'chart' | 'vedic' | 'divine' | 'log' | 'me'
// 占卜（旧）、记录、前沿先从导航隐藏（页面和数据都还在）；「占卜」只放六爻
const TABS: { id: Tab; label: string; Icon: typeof CalendarDays }[] = [
  { id: 'today', label: '今日', Icon: CalendarDays },
  { id: 'zhan', label: '占卜', Icon: Flower2 },
  { id: 'chart', label: '命盘', Icon: ScrollText },
  { id: 'me', label: '我的', Icon: CircleUserRound },
]

export default function App() {
  const { data, ready, update } = useAppData()
  const [tab, setTab] = useState<Tab>('today')
  // 「今日」正在看哪一天：命盘里的前后七天、择日，我的里的对答案都跟着它
  const [day, setDay] = useState(today)
  const goDay = (d: Date) => { setDay(d); setTab('today'); window.scrollTo(0, 0) }
  const profile = data.profiles.find((p) => p.id === data.activeProfileId) ?? data.profiles[0]

  return (
    <div className="app">
      <ZenWall />
      <header className="topbar">
        <h1 className="serif">玄澈<span>Daybook</span></h1>
        {!(tab === 'chart' || tab === 'vedic' || tab === 'divine') || data.profiles.length < 2 ? <LotusMark /> : null}
        {(tab === 'chart' || tab === 'vedic' || tab === 'divine') && data.profiles.length > 1 && (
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
      </header>

      <main>
        {tab === 'today' && <TodayPage data={data} update={update} view={day} setView={setDay} />}
        {tab === 'zhan' && <ZhanPage />}
        {tab === 'liuyao' && <LiuyaoPage />}
        {tab === 'frontier' && <FrontierPage />}
        {tab === 'chart' && <ChartPage data={data} update={update} profile={profile} goDay={goDay} />}
        {tab === 'vedic' && <VedicPage profile={profile} />}
        {tab === 'me' && <MePage data={data} update={update} day={day} />}
        {tab === 'divine' && <DivinePage data={data} update={update} profile={profile} />}
        {tab === 'log' && <LogPage data={data} update={update} />}
        <footer className="foot">运势按命盘推算，仅供参考</footer>
      </main>

      {ready && !data.guide.done && <Onboarding data={data} update={update} />}

      <nav className="tabbar" aria-label="主导航" style={{ '--tab-i': Math.max(0, TABS.findIndex((t) => t.id === tab)) } as CSSProperties}>
        <span className="tab-thumb" aria-hidden />
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon size={21} strokeWidth={1.3} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
