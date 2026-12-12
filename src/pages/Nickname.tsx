import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Garland } from '../components/Ornaments'
import { IconDice } from '../components/Icons'
import { TITLES, levelFor } from '../data/cards'
import { getPending, randomNickname, setPending, useProfile } from '../lib/profile'
import { supabase } from '../lib/supabase'

export default function Nickname() {
  const { profile, session, createProfile, update } = useProfile()
  const nav = useNavigate()
  const [name, setName] = useState(profile?.nickname ?? (getPending()?.nickname || randomNickname()))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [rolls, setRolls] = useState(0)
  const points = profile?.points ?? 0
  const maxLv = levelFor(points).cur.lv
  const [titleLv, setTitleLv] = useState(profile?.titleLv ?? getPending()?.titleLv ?? 1)
  const title = TITLES.find((t) => t.lv === titleLv)!
  const clean = name.trim()

  async function save() {
    if (!clean || busy) return
    setBusy(true); setErr('')
    if (profile) { await update({ nickname: clean, titleLv }); nav('/'); return }
    if (supabase && !session) { setPending({ nickname: clean, titleLv }); nav('/login'); return }
    const e = await createProfile(clean, titleLv)
    setBusy(false)
    if (e) setErr(e); else nav('/')
  }

  return (
    <div className="app">
      <div className="page" style={{ paddingBottom: 32, paddingTop: 30, gap: 18 }}>
        <header className="head" style={{ padding: 0 }}>
          <div className="kicker">{profile ? 'CHANGE YOUR NAME' : 'STEP II · YOUR NAME'}</div>
          <h1>{profile ? '修改教名' : '取一個教名'}</h1>
          <div className="sub">自己取，或讓骰子替你決定</div>
        </header>

        <section className="arch">
          <Garland />
          <div className="inner" style={{ paddingTop: 40 }}>
            <div className="note">其他奕教徒會看到</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'baseline', gap: 6 }}>
              <span className="badge" style={{ fontSize: 14 }}>{title.name}</span>
              <span style={{ fontSize: 24, fontWeight: 800 }}>{clean || '你的教名'}</span>
            </div>
            <div className="note">頭銜會掛在教名前面，升級後可以換</div>
          </div>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label htmlFor="nick" className="label">教名（最多 10 個字）</label>
          <div style={{ display: 'flex', gap: 10 }}>
            <input id="nick" className="field" maxLength={10} value={name} onChange={(e) => setName(e.target.value)} placeholder="輸入你的教名" style={{ flex: 1, minWidth: 0, height: 52 }} />
            <button aria-label="擲骰子隨機取名" onClick={() => { setName(randomNickname()); setRolls(rolls + 1) }}
              style={{ width: 52, height: 52, flexShrink: 0, borderRadius: 12, border: '1px solid var(--gold)', background: '#2E2450', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ display: 'flex', transform: `rotate(${rolls * 270}deg)`, transition: 'transform .5s cubic-bezier(.3,1.6,.5,1)' }}><IconDice /></span>
            </button>
          </div>
          <div className="note">不喜歡就再擲一次骰子</div>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="label">掛在前面的頭銜</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {TITLES.map((t) => (
              <button key={t.lv} className={'chip' + (t.lv === titleLv ? ' on' : '')} disabled={t.lv > maxLv} onClick={() => setTitleLv(t.lv)}>
                {t.name}{t.lv > maxLv ? ' · 未解鎖' : ''}
              </button>
            ))}
          </div>
        </section>

        <div style={{ flex: 1 }} />
        {err && <div style={{ color: '#E8C4C9', fontSize: 13, textAlign: 'center' }}>{err}</div>}
        <button className="btn block" disabled={!clean || busy} onClick={save}>{profile ? '儲存' : '用這個教名入教 ✦'}</button>
      </div>
    </div>
  )
}
