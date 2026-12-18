import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './glass.css'
import './zen.css'
import App from './App.tsx'
import { setupAutoUpdate } from './lib/pwa'

setupAutoUpdate()

// 请浏览器不要在空间紧张时自动清掉本地数据（不支持就算了）
void navigator.storage?.persist?.().catch(() => {})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
