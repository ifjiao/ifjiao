import { canSpeak, useProfile } from '../lib/profile'
import { isDemo } from '../lib/supabase'
import { timeLeft } from '../lib/util'

/** 示範模式或被水桶時的提示 */
export function DemoNote() {
  if (!isDemo) return null
  return <div className="note" style={{ textAlign: 'center' }}>示範模式：網站接上資料庫後，這裡的內容會即時和所有奕教徒同步。</div>
}

export function MuteNote() {
  const { profile } = useProfile()
  if (!profile || canSpeak(profile)) return null
  return (
    <div className="parch" style={{ fontSize: 13, lineHeight: 1.6 }}>
      {profile.banned ? '你的帳號已被停權。' : `你目前在水桶中，還有 ${timeLeft(profile.mutedUntil!)} 才能發言。`}
    </div>
  )
}
