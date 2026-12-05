import { CalendarDays, CircleUserRound, ScrollText, Telescope } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ChartPage } from './pages/ChartPage'
import { DivinePage } from './pages/DivinePage'
import { FrontierPage } from './pages/FrontierPage'
import { LogPage } from './pages/LogPage'
import { MePage } from './pages/MePage'
import { TodayPage } from './pages/TodayPage'
import { Onboarding } from './components/Onboarding'
import { useAppData } from './lib/useAppData'

type Tab = 'today' | 'frontier' | 'chart' | 'divine' | 'log' | 'me'
// 占卜、记录先从导航隐藏（页面和数据都还在）
const TABS: { id: Tab; label: string; Icon: typeof CalendarDays }[] = [
  { id: 'today', label: '今日', Icon: CalendarDays },
  { id: 'frontier', label: '前沿', Icon: Telescope },
  { id: 'chart', label: '命盘', Icon: ScrollText },
  { id: 'me', label: '我的', Icon: CircleUserRound },
]

export default function App() {
  const { data, ready, update } = useAppData()
  const [tab, setTab] = useState<Tab>('today')
  // 两侧窗棂跟着滑动慢半拍：把滚动距离写进 --sy
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => document.documentElement.style.setProperty('--sy', `${window.scrollY}px`)) }
    window.addEventListener('scroll', on, { passive: true })
    return () => { window.removeEventListener('scroll', on); cancelAnimationFrame(raf) }
  }, [])
  const profile = data.profiles.find((p) => p.id === data.activeProfileId) ?? data.profiles[0]

  return (
    <div className="app">
      <div className="lattice" aria-hidden="true" />
      <header className="topbar">
        <h1 className="serif">玄澈<span>每日簿</span></h1>
        {(tab === 'chart' || tab === 'divine') && data.profiles.length > 1 && (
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
        {tab === 'today' && <TodayPage data={data} update={update} />}
        {tab === 'frontier' && <FrontierPage />}
        {tab === 'chart' && <ChartPage data={data} update={update} profile={profile} />}
        {tab === 'me' && <MePage data={data} update={update} />}
        {tab === 'divine' && <DivinePage data={data} update={update} profile={profile} />}
        {tab === 'log' && <LogPage data={data} update={update} />}
        <footer className="foot">运势按命盘推算，仅供参考</footer>
      </main>

      {ready && !data.guide.done && <Onboarding data={data} update={update} />}

      <nav className="tabbar" aria-label="主导航">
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
