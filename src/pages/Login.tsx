import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { PageHead } from '../components/Ornaments'
import { SITE, supabase } from '../lib/supabase'
import { getPending, useProfile } from '../lib/profile'

export default function Login() {
  const { session } = useProfile()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [err, setErr] = useState('')
  if (!supabase || session) return <Navigate to="/" replace />

  // 登入後回首頁：老教徒直接進神殿，新教徒會自動被帶去取教名
  const back = SITE
  const newcomer = !!getPending()?.nickname

  async function google() {
    const { error } = await supabase!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } })
    if (error) setErr('Google 登入暫時無法使用')
  }
  async function mail(e: React.FormEvent) {
    e.preventDefault()
    setErr('')
    const { error } = await supabase!.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: back } })
    if (error) setErr(error.message.includes('not authorized') ? 'Email 登入還在準備中，請先用 Google 入教' : '寄送失敗，請確認信箱是否正確'); else setSent(true)
  }

  return (
    <div className="app">
      <div className="page" style={{ paddingBottom: 32 }}>
        {newcomer
          ? <PageHead kicker="STEP III · ENTER THE TEMPLE" title="最後一步，入教" sub="登入後，你的教名、願望和圖卡會跟著你" />
          : <PageHead kicker="WELCOME BACK" title="登入 if 教" sub="已經入教的奕教徒，用上次的方式登入就會回到神殿；第一次來的也可以從這裡入教" />}
        <section className="panel" style={{ gap: 12 }}>
          <button className="btn block" onClick={google} style={{ background: '#F5ECDD', color: 'var(--ink)' }}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>
            用 Google 帳號登入
          </button>
          <button className="btn block" disabled style={{ background: '#06C755', color: '#fff' }}>用 LINE 入教（即將開放）</button>
          <div className="note" style={{ textAlign: 'center' }}>或用 Email，收信點連結就能登入，不用密碼</div>
          {sent ? (
            <div className="parch" style={{ fontSize: 14, lineHeight: 1.7 }}>已寄出登入信到 <b>{email}</b>。<br />打開信件、點裡面的連結就完成了（可能在垃圾郵件匣）。</div>
          ) : (
            <form onSubmit={mail} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label htmlFor="email" className="label">Email</label>
              <input id="email" type="email" required className="field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
              <button className="btn ghost block" type="submit">寄登入信給我</button>
            </form>
          )}
          {err && <div style={{ color: '#E8C4C9', fontSize: 13 }}>{err}</div>}
        </section>
        <p className="note" style={{ textAlign: 'center' }}>入教即表示你同意 <Link to="/terms">服務條款與社群守則</Link> 和 <Link to="/privacy">隱私權政策</Link>。<br />善待彼此、不詐騙、不騷擾。</p>
      </div>
    </div>
  )
}
