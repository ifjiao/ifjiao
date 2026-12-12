import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useProfile } from '../lib/profile'
import { useStats } from '../lib/stats'
import MusicToggle from '../components/MusicToggle'
import { musicWanted, startMusic } from '../lib/music'
import { CARDS } from '../data/cards'
import { IconCandle, IconMoon, IconSpark, IconSwap } from '../components/Icons'

const STARS = [[40, 70, 0], [320, 110, .6], [90, 300, 1], [350, 380, .3], [24, 560, 1.4], [300, 640, .9], [200, 40, 2]]

export default function Welcome() {
  const [step, setStep] = useState(0)
  const { ready, session, profile } = useProfile()
  const stats = useStats()
  if (ready && session && profile) return <Navigate to="/" replace />
  return (
    <div className="app" style={{ overflow: 'hidden' }}>
      <div className="stars" aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {STARS.map(([x, y, d], i) => <span key={i} style={{ left: x, top: y, animationDelay: `${d}s` }} />)}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 16px 0' }}>
        <Link to="/login" style={{ height: 44, display: 'flex', alignItems: 'center', padding: '0 8px', fontSize: 13, color: 'var(--gold-2)' }}>已經入教？登入</Link>
        <div style={{ display: 'flex', alignItems: 'center' }}><MusicToggle /></div>
        <Link to="/nickname" style={{ height: 44, display: 'flex', alignItems: 'center', padding: '0 8px', fontSize: 13, color: 'var(--soft)' }}>略過</Link>
      </div>

      <main key={step} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '0 28px', gap: 8 }}>
        {step === 0 && (
          <>
            <div style={{ position: 'relative', width: 190, height: 190, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="190" height="190" viewBox="0 0 190 190" aria-hidden="true" fill="none" stroke="#C9A35C" strokeWidth="1" style={{ position: 'absolute', inset: 0, animation: 'spin 40s linear infinite' }}>
                <circle cx="95" cy="95" r="92" /><circle cx="95" cy="95" r="80" strokeDasharray="2 5" />
                <path d="M95 3v14M95 173v14M3 95h14M173 95h14M30 30l10 10M150 150l10 10M30 160l10-10M150 40l10-10" />
              </svg>
              <svg width="190" height="190" viewBox="0 0 190 190" aria-hidden="true" fill="none" stroke="#E3C98E" strokeWidth="1" style={{ position: 'absolute', inset: 0, animation: 'spin 24s linear infinite reverse' }}>
                <circle cx="95" cy="95" r="64" /><path d="M95 31l6 18 18 6-18 6-6 18-6-18-18-6 18-6z" />
              </svg>
              <div className="logo" style={{ fontSize: 76, paddingRight: 6, color: 'var(--gold-2)', animation: 'glow 3s infinite' }}>if</div>
            </div>
            <div className="en rise" style={{ fontSize: 11, letterSpacing: 5, color: 'var(--gold)' }}>THE CHURCH OF IF</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10, fontSize: 16, lineHeight: 1.6 }}>
              <span className="rise" style={{ animationDelay: '.4s' }}>if 每天出門，雨都剛好停了</span>
              <span className="rise" style={{ animationDelay: '1s' }}>if 心裡想的，都剛好成真</span>
              <span className="rise" style={{ animationDelay: '1.6s' }}>if 我們願意，彼此多幫一點忙</span>
              <span className="rise" style={{ animationDelay: '2.4s', color: 'var(--gold-2)', fontWeight: 700, fontSize: 18, marginTop: 6 }}>那就不再只是「如果」</span>
            </div>
            <p className="rise" style={{ margin: '14px 0 0', fontSize: 13, lineHeight: 1.7, color: 'var(--muted)', animationDelay: '3.2s' }}>
              歡迎來到 if 教。<br />在這裡收集日常的小奇蹟，也把好運傳給下一個人。<br />我們叫彼此——奕教徒。
            </p>
          </>
        )}

        {step === 1 && (
          <>
            <div className="en rise" style={{ fontSize: 11, letterSpacing: 5, color: 'var(--gold)' }}>HOW IT WORKS</div>
            <h1 className="rise" style={{ margin: '0 0 6px', fontSize: 24, letterSpacing: 4, color: 'var(--gold-2)' }}>在 if 教可以做什麼</h1>
            {[
              [IconSpark, '分享奇蹟', '今天剛好有車位？剛好沒淋到雨？寫下來讓大家沾喜氣。'],
              [IconMoon, '偷偷許願', '願望只有你看得到。實現了，回來還願。'],
              [IconCandle, '點一盞燈', '在燭光殿點燈祈願，看著大家的燈一起亮著。'],
              [IconSwap, '以物易物', '不用錢，用你會的，換你需要的。'],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof IconSpark
              return (
                <div key={i} className="panel rise" style={{ flexDirection: 'row', alignItems: 'center', textAlign: 'left', width: '100%', animationDelay: `${0.15 * (i + 1)}s` }}>
                  <I size={30} color="#E3C98E" />
                  <div><b style={{ fontSize: 15 }}>{t as string}</b><div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.5 }}>{d as string}</div></div>
                </div>
              )
            })}
          </>
        )}

        {step === 2 && (
          <>
            <div className="en rise" style={{ fontSize: 11, letterSpacing: 5, color: 'var(--gold)' }}>YOUR PATH</div>
            <h1 className="rise" style={{ margin: 0, fontSize: 24, letterSpacing: 4, color: 'var(--gold-2)' }}>從初心信徒開始</h1>
            <div className="rise" style={{ display: 'flex', gap: 10, margin: '10px 0', animationDelay: '.2s' }}>
              {[0, 3, 6].map((i, k) => (
                <div key={i} className="mini" style={{ width: 84, transform: `rotate(${(k - 1) * 6}deg) translateY(${k === 1 ? -8 : 0}px)` }}>
                  <img src={CARDS[i].img} alt={`神諭卡 ${CARDS[i].roman} ${CARDS[i].name}`} />
                </div>
              ))}
            </div>
            <p className="rise" style={{ margin: 0, fontSize: 14, lineHeight: 1.8, color: '#D9CBB0', animationDelay: '.4s' }}>
              每天可以抽一張神諭卡。<br />分享奇蹟、幫人集氣、點燈、行善、帶朋友入教，<br />都會累積「奉獻值」，解鎖頭銜和九張圖卡；<br />每 50 點奉獻值，還能換一張「強力祈福卡」。
            </p>
          </>
        )}
      </main>

      <footer style={{ padding: '16px 24px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <div style={{ display: 'flex', gap: 8 }} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ display: 'block', height: 8, width: i === step ? 24 : 8, borderRadius: 4, background: i === step ? 'var(--gold-2)' : 'var(--line)', transition: 'all .3s' }} />
          ))}
        </div>
        {step < 2
          ? <button className="btn block" onClick={() => { if (step === 0 && musicWanted()) startMusic(); setStep(step + 1) }}>繼續</button>
          : <Link to="/nickname" className="btn block">取一個教名，入教 ✦</Link>}
        {stats?.visits ? <div className="note" style={{ textAlign: 'center' }}>已與 {stats.visits.toLocaleString()} 人次結下緣分</div> : null}
        <Link to="/login" style={{ fontSize: 14, color: 'var(--gold-2)', padding: '6px 12px' }}>已經是奕教徒了？直接登入</Link>
      </footer>
    </div>
  )
}
