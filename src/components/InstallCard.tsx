import { useEffect, useState } from 'react'
import { canPrompt, isIOS, isStandalone, onInstallChange, promptInstall } from '../lib/install'

/** 「加入主畫面」說明卡。已經從主畫面打開就不顯示。 */
export default function InstallCard({ compact = false }: { compact?: boolean }) {
  const [, force] = useState(0)
  const [hidden, setHidden] = useState(() => { try { return compact && localStorage.getItem('if_install_hide') === '1' } catch { return false } })
  useEffect(() => onInstallChange(() => force((n) => n + 1)), [])
  if (isStandalone() || hidden) return null
  const ios = isIOS()
  const android = canPrompt()
  return (
    <section className="panel" style={{ border: '1px solid var(--gold)', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" width={40} height={40} style={{ borderRadius: 10 }} />
        <div style={{ flex: 1, fontSize: 13, lineHeight: 1.5 }}>
          <b style={{ color: 'var(--gold-2)' }}>把 if 教加入主畫面</b><br />像 App 一樣一鍵打開，全螢幕、沒有網址列
        </div>
        {compact && <button aria-label="不再顯示" onClick={() => { setHidden(true); try { localStorage.setItem('if_install_hide', '1') } catch { /* 忽略 */ } }}
          style={{ background: 'none', border: 0, color: 'var(--soft)', fontSize: 18, width: 36, height: 36 }}>×</button>}
      </div>
      {android ? (
        <button className="btn block" onClick={() => promptInstall()}>加入主畫面 ✦</button>
      ) : ios ? (
        <div className="note" style={{ lineHeight: 1.7 }}>用 <b>Safari</b> 打開這個網站 → 點下方的「分享」<span aria-hidden="true">⬆︎</span> → 往下找「加入主畫面」→ 按「新增」。<br />（在 LINE、IG 裡打開的話，先點右上角選「用 Safari 開啟」）</div>
      ) : (
        <div className="note" style={{ lineHeight: 1.7 }}>用 <b>Chrome</b> 打開這個網站 → 點右上角「⋮」→ 選「加到主畫面」或「安裝應用程式」。</div>
      )}
    </section>
  )
}
