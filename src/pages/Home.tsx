import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CardBack, Divider, Garland } from '../components/Ornaments'
import { IconCandle, IconMoon, IconSpark, IconSwap } from '../components/Icons'
import { cardById, drawCard, TITLES } from '../data/cards'
import { todayTaipei, useProfile } from '../lib/profile'
import { useStats } from '../lib/stats'
import { SITE } from '../lib/supabase'
import { IconHeart } from '../components/Icons'
import InstallCard from '../components/InstallCard'

export default function Home() {
  const { profile, update } = useProfile()
  const today = todayTaipei()
  const drawnToday = profile?.lastDraw?.date === today ? cardById(profile.lastDraw.cardId) : null
  const [phase, setPhase] = useState<'idle' | 'shaking' | 'done'>(drawnToday ? 'done' : 'idle')
  const card = drawnToday
  const stats = useStats()
  const title = TITLES.find((t) => t.lv === (profile?.titleLv ?? 1))!

  function draw() {
    if (phase !== 'idle') return
    setPhase('shaking')
    const c = drawCard()
    setTimeout(() => {
      update({ lastDraw: { date: today, cardId: c.id } })
      setPhase('done')
    }, 1300)
  }

  async function share() {
    if (!card) return
    const text = `我今天在 if 教抽到神諭卡「${card.roman} ${card.name}」：${card.oracle}`
    try {
      if (navigator.share) await navigator.share({ title: 'if 教・今日神諭', text, url: SITE })
      else { await navigator.clipboard.writeText(`${text} ${SITE}`); alert('已複製，可以貼給朋友了') }
    } catch { /* 使用者取消分享 */ }
  }

  return (
    <div className="page" style={{ paddingTop: 0 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 0 0' }}>
        <div>
          <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: 4, color: 'var(--gold-2)', display: 'flex', alignItems: 'baseline', gap: 6 }}><span className="logo" style={{ fontSize: 40 }}>if</span>教</div>
          <div className="en" style={{ fontSize: 10, letterSpacing: 3, color: 'var(--gold)' }}>TEMPLE OF FORTUNE</div>
        </div>
        <Link to="/me" aria-label="我的頭銜與圖卡" style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text)' }}>
          <span style={{ textAlign: 'right', fontSize: 12, lineHeight: 1.4 }}>
            <span className="badge">{title.name}</span><br />{profile?.nickname}
          </span>
          <span style={{ width: 44, height: 44, borderRadius: '50%', border: '1px solid var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="en">
            {title.roman}
          </span>
        </Link>
      </header>

      <section className="arch">
        <Garland />
        <div className="inner" style={{ paddingTop: 30 }}>
          <div className="en" style={{ fontSize: 12, letterSpacing: 4, color: 'var(--gold)' }}>{card ? `NO. ${card.roman} · 今日神諭` : "TODAY'S ORACLE · 今日神諭"}</div>
          <div className={'flip' + (phase === 'done' ? ' flipped' : '')}>
            <div className="flip-inner">
              <div className="face"><CardBack shaking={phase === 'shaking'} /></div>
              <div className="face front">
                {card && <img src={card.img} alt={`神諭卡 ${card.roman} ${card.name}`} />}
              </div>
            </div>
          </div>
          {card ? (
            <div className="rise" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, animationDelay: '.6s' }}>
              <div className="card-name"><span className="roman">{card.roman}</span><span className="zh">{card.name}</span></div>
              <Divider />
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.7, color: '#E6DACB' }}>{card.oracle}</p>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>今日宜：{card.good}</div>
              <button className="btn ghost" style={{ marginTop: 4 }} onClick={share}>把神諭傳給朋友</button>
              <div className="note">明天再來抽一張</div>
            </div>
          ) : (
            <>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#D9CBB0' }}>閉上眼睛，想著今天最在意的事，<br />然後抽一張牌。</p>
              <button className="btn" onClick={draw} disabled={phase !== 'idle'}>{phase === 'shaking' ? '神諭降臨中…' : '抽今日神諭'}</button>
            </>
          )}
        </div>
      </section>

      {stats && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="label">✦ 奕教徒一起見證</div>
          <div className="stats">
            <div className="stat"><b>{stats.miracles_today}</b><span>今日奇蹟</span></div>
            <div className="stat"><b>{stats.wishes_fulfilled_month}</b><span>本月願望實現</span></div>
            <div className="stat"><b>{stats.candles_lit}</b><span>此刻燈火</span></div>
          </div>
          <div className="note" style={{ textAlign: 'center' }}>
            if 教已與 <b style={{ color: 'var(--gold-2)' }}>{(stats.visits ?? 0).toLocaleString()}</b> 人次結下緣分・<b style={{ color: 'var(--gold-2)' }}>{stats.members}</b> 位奕教徒
          </div>
        </section>
      )}

      <InstallCard compact />

      <Link to="/guardian" style={{ display: 'flex', alignItems: 'center', gap: 12, border: '1px solid var(--gold)', borderRadius: 14, background: '#2E2450', padding: '12px 14px', color: 'var(--text)' }}>
        <span style={{ fontSize: 26, color: 'var(--gold-2)' }}>✧</span>
        <span style={{ flex: 1, fontSize: 13, lineHeight: 1.5 }}><b style={{ color: 'var(--gold-2)' }}>你的好運守護原型是？</b><br />5 題小測驗，找到守護你的那張神諭卡</span>
        <span style={{ fontSize: 13, color: 'var(--gold-2)' }}>去測驗 ›</span>
      </Link>

      <Link to="/blessing" style={{ display: 'flex', alignItems: 'center', gap: 12, border: '1px solid var(--gold)', borderRadius: 14, background: '#2E2450', padding: '12px 14px', color: 'var(--text)' }}>
        <IconHeart size={26} />
        <span style={{ flex: 1, fontSize: 13, lineHeight: 1.5 }}><b style={{ color: 'var(--gold-2)' }}>強力祈福</b><br />看看誰需要大家幫忙集氣</span>
        <span style={{ fontSize: 13, color: 'var(--gold-2)' }}>去集氣 ›</span>
      </Link>

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        {[
          ['/miracles', IconSpark, '分享奇蹟', '今天也被好運選中'],
          ['/wishes', IconMoon, '偷偷許願', '只有你自己看得到'],
          ['/candles', IconCandle, '點一盞燈', '燭光殿'],
          ['/market', IconSwap, '以物易物', '用你會的，換你要的'],
        ].map(([to, Icon, t, s]) => {
          const I = Icon as typeof IconSpark
          return (
            <Link key={to as string} to={to as string} className="parch" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <I color="#8A6A2F" />
              <span style={{ fontSize: 15, fontWeight: 700 }}>{t as string}</span>
              <span style={{ fontSize: 11, color: 'var(--ink-2)' }}>{s as string}</span>
            </Link>
          )
        })}
      </section>
    </div>
  )
}
