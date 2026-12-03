import { Check } from 'lucide-react'
import { useState } from 'react'
import { ME_ID, type Profile } from '../lib/profile'
import type { AppData } from '../lib/store'
import { ProfileEditor } from './ProfileEditor'
import { Sheet } from './Sheet'

type Update = (fn: (d: AppData) => AppData) => void
const STEPS: { focus: 'birth' | 'import' | 'xi'; title: string; text: string }[] = [
  { focus: 'birth', title: '建自己的档案', text: '核对出生日期、时间和地点。今日运势、吉时都按这个算。' },
  { focus: 'import', title: '导入命盘', text: '把排盘软件导出的文字贴进来或选文件，八字、紫微、星盘会自动读出来。' },
  { focus: 'xi', title: '设喜用神', text: '选喜用和忌神。每天的星级、宜忌、幸运色都由它推出来。' },
]

/** 首次打开的简单引导：三步，每步都打开「我」的档案并定位到对应位置 */
export function Onboarding({ data, update }: { data: AppData; update: Update }) {
  const [step, setStep] = useState<number | null>(null)
  const me = data.profiles.find((p) => p.isMe) ?? data.profiles.find((p) => p.id === ME_ID) ?? data.profiles[0]
  const steps = data.guide.steps
  const finish = () => update((d) => ({ ...d, guide: { ...d.guide, done: true } }))
  const save = (p: Profile, i: number) => {
    update((d) => {
      const s = [...d.guide.steps] as AppData['guide']['steps']
      s[i] = true
      return { ...d, profiles: d.profiles.map((x) => (x.id === p.id ? p : x)), guide: { ...d.guide, steps: s } }
    })
    setStep(null)
  }

  if (step !== null) {
    return <ProfileEditor initial={me} isNew={false} focus={STEPS[step].focus} onSave={(p) => save(p, step)} onClose={() => setStep(null)} />
  }
  const all = steps.every(Boolean)
  return (
    <Sheet
      title="先花一分钟设好"
      onClose={finish}
      footer={<><button className="btn" onClick={finish}>以后再说</button><button className="btn btn-primary" onClick={finish}>{all ? '开始用' : '先这样'}</button></>}
    >
      <p className="sheet-msg">三步做完，运势就是按你自己的命盘算的。随时可以在「我的」里改。</p>
      <ol className="guide">
        {STEPS.map((s, i) => (
          <li key={s.title} className={steps[i] ? 'done' : ''}>
            <button onClick={() => setStep(i)}>
              <span className="g-n serif">{steps[i] ? <Check size={16} strokeWidth={2} /> : i + 1}</span>
              <span className="g-t"><b>{s.title}</b><small>{s.text}</small></span>
            </button>
          </li>
        ))}
      </ol>
    </Sheet>
  )
}
