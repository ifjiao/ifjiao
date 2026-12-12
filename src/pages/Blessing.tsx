import { useCallback, useEffect, useState } from 'react'
import { PageHead } from '../components/Ornaments'
import { DemoNote, MuteNote } from '../components/Gate'
import { IconHeart } from '../components/Icons'
import { supabase } from '../lib/supabase'
import { canSpeak, useProfile } from '../lib/profile'
import { timeLeft, titleName, type Author } from '../lib/util'
import { shareCard } from '../lib/shareCard'

type B = { id: string; user_id: string; public_line: string; expires_at: string; profiles: Author; blessing_cheers: { user_id: string }[] }
type Mine = { id: string; public_line: string; created_at: string; expires_at: string; fulfilled_at: string | null; cheers_at_fulfil: number | null; blessing_cheers: { user_id: string }[] }

const spent = (from: string, to: string) => {
  const h = Math.max(1, Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / 3600000))
  return h < 48 ? `${h} 小時內` : `${Math.ceil(h / 24)} 天內`
}

function isoWeek() {
  const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Taipei' }))
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const day = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - day)
  const y = t.getUTCFullYear()
  const w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7)
  return `${y}-W${String(w).padStart(2, '0')}`
}

export default function Blessing() {
  const { profile, reload } = useProfile()
  const [list, setList] = useState<B[]>([])
  const [line, setLine] = useState('')
  const [msg, setMsg] = useState('')
  const freeLeft = profile ? (profile.freeCardWeek === isoWeek() ? 0 : 1) : 0
  const cards = profile?.devotionCards ?? 0
  const pts = profile?.points ?? 0

  const [mine, setMine] = useState<Mine[]>([])
  const [doing, setDoing] = useState<string | null>(null)
  const [pub, setPub] = useState(true)
  const [fnote, setFnote] = useState('')

  const loadMine = useCallback(async () => {
    if (!supabase || !profile?.id) return
    const { data } = await supabase.from('blessings').select('id,public_line,created_at,expires_at,fulfilled_at,cheers_at_fulfil,blessing_cheers(user_id)')
      .eq('user_id', profile.id).order('created_at', { ascending: false }).limit(20)
    setMine((data as unknown as Mine[]) ?? [])
  }, [profile?.id])
  useEffect(() => { loadMine() }, [loadMine])

  async function fulfil(m: Mine) {
    if (!supabase) return
    const { error } = await supabase.rpc('fulfil_blessing', { p_id: m.id, p_publish: pub, p_note: fnote.trim() || null })
    if (error) { setMsg('回報失敗，請再試一次'); return }
    setMsg(pub ? '✦ 恭喜！已分享到奇蹟牆，讓幫你集氣的人一起開心' : '✦ 恭喜願望實現！')
    setDoing(null); setFnote(''); loadMine(); reload()
  }

  async function shareMine(m: Mine) {
    const n = m.cheers_at_fulfil ?? m.blessing_cheers.length
    const t = spent(m.created_at, m.fulfilled_at!)
    const res = await shareCard({ kicker: '集氣成真', body: `「${m.public_line}」`, stat: `${n} 位奕教徒集氣・${t}實現`, author: profile?.nickname },
      `${n} 位奕教徒幫我集氣，${t}就實現了！謝謝大家 ✦`)
    if (res === 'downloaded') setMsg('分享圖已下載，文字也複製好了，可以貼到 IG 或 Threads')
  }

  const load = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('blessings').select('id,user_id,public_line,expires_at,profiles!user_id(nickname,title_lv),blessing_cheers(user_id)')
      .gt('expires_at', new Date().toISOString()).is('fulfilled_at', null).order('created_at', { ascending: false }).limit(30)
    setList((data as unknown as B[]) ?? [])
  }, [])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!supabase) return
    const ch = supabase.channel('cheers').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'blessing_cheers' }, () => load()).subscribe()
    return () => { supabase!.removeChannel(ch) }
  }, [load])

  async function cheer(b: B) {
    if (!supabase || !profile?.id || b.blessing_cheers.some((c) => c.user_id === profile.id)) return
    setList((l) => l.map((x) => (x.id === b.id ? { ...x, blessing_cheers: [...x.blessing_cheers, { user_id: profile.id! }] } : x)))
    await supabase.from('blessing_cheers').insert({ blessing_id: b.id, user_id: profile.id })
    reload()
  }

  async function use(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase || line.trim().length < 2) return
    const { error } = await supabase.rpc('use_blessing_card', { line: line.trim() })
    if (error) { setMsg(error.message.includes('沒有') ? '目前沒有可用的祈福卡' : '使用失敗，請再試一次'); return }
    setLine(''); setMsg('✦ 祈福卡已啟用，24 小時內大家都能幫你集氣'); load(); loadMine(); reload()
  }

  return (
    <div className="page">
      <PageHead kicker="PRAYER CIRCLE" title="強力祈福" sub="按下愛心，把你的好運分一點給他" />
      <DemoNote />
      {supabase && list.length === 0 && <div className="note" style={{ textAlign: 'center' }}>現在沒有人需要集氣，好運都很充足。</div>}
      {list.map((b) => {
        const done = !!profile?.id && b.blessing_cheers.some((c) => c.user_id === profile.id)
        const own = b.user_id === profile?.id
        return (
          <section key={b.id} className="panel" style={{ border: '1px solid var(--gold)', alignItems: 'center', textAlign: 'center' }}>
            <div className="note">集氣剩 {timeLeft(b.expires_at)}</div>
            <div style={{ fontSize: 14, color: 'var(--muted)' }}><span className="badge">{titleName(b.profiles?.title_lv)}</span> {b.profiles?.nickname}</div>
            <p style={{ margin: '2px 0', fontSize: 19, fontWeight: 800, lineHeight: 1.5 }}>「{b.public_line}」</p>
            <button onClick={() => cheer(b)} disabled={done || own} aria-label="幫他集氣"
              style={{ width: 76, height: 76, borderRadius: '50%', border: 0, background: done ? '#3A2F55' : 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', animation: done || own ? 'none' : 'pulse 1.6s infinite' }}>
              <IconHeart size={36} fill={done ? '#E3C98E' : '#211932'} />
            </button>
            <div><b className="en" style={{ fontSize: 24, color: 'var(--gold-2)' }}>{b.blessing_cheers.length}</b> <span style={{ fontSize: 13, color: 'var(--muted)' }}>位奕教徒集氣{done ? '・你也送出了祝福' : ''}</span></div>
          </section>
        )
      })}

      {mine.length > 0 && <div className="label">✦ 我的祈福</div>}
      {mine.map((m) => {
        const n = m.cheers_at_fulfil ?? m.blessing_cheers.length
        const live = !m.fulfilled_at && new Date(m.expires_at) > new Date()
        return (
          <section key={m.id} className="parch" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-2)' }}>
              <span>{m.fulfilled_at ? `${n} 位集氣・${spent(m.created_at, m.fulfilled_at)}實現` : live ? `集氣中・剩 ${timeLeft(m.expires_at)}` : `集氣結束・${n} 位奕教徒幫你集氣`}</span>
              <span style={{ fontWeight: 700, color: m.fulfilled_at ? '#3F6B3A' : '#8A6A2F' }}>{m.fulfilled_at ? '✓ 已實現' : live ? '進行中' : '等待好消息'}</span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>「{m.public_line}」</div>
            {m.fulfilled_at && (
              <button onClick={() => shareMine(m)} style={{ alignSelf: 'flex-start', height: 36, padding: '0 14px', borderRadius: 18, border: '1px solid var(--ink)', background: 'none', color: 'var(--ink)', fontSize: 13 }}>分享貼文 ↗</button>
            )}
            {!m.fulfilled_at && doing !== m.id && (
              <button onClick={() => { setDoing(m.id); setPub(true) }} style={{ alignSelf: 'flex-start', height: 36, padding: '0 14px', borderRadius: 18, border: '1px solid var(--ink)', background: 'none', color: 'var(--ink)', fontSize: 13 }}>實現了！回報好消息</button>
            )}
            {doing === m.id && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label htmlFor={`f-${m.id}`} style={{ fontSize: 12 }}>想對幫你集氣的人說什麼？（可不填）</label>
                <textarea id={`f-${m.id}`} className="field" rows={2} maxLength={150} value={fnote} onChange={(e) => setFnote(e.target.value)} />
                <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.5, cursor: 'pointer' }}>
                  <input type="checkbox" checked={pub} onChange={(e) => setPub(e.target.checked)} style={{ width: 20, height: 20, flexShrink: 0, accentColor: '#2B2140' }} />
                  <span>發布到奇蹟牆：「{n} 位奕教徒集氣，{spent(m.created_at, new Date().toISOString())}實現了」</span>
                </label>
                <button className="btn" style={{ background: 'var(--ink)', color: 'var(--gold-2)' }} onClick={() => fulfil(m)}>{pub ? '回報並發布奇蹟' : '回報實現'}</button>
              </div>
            )}
          </section>
        )
      })}

      <MuteNote />
      <form onSubmit={use} className="panel">
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold-2)' }}>請大家幫我集氣</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          <div className="parch"><div style={{ fontSize: 12, color: 'var(--ink-2)' }}>本週免費卡</div><div className="en" style={{ fontSize: 24, fontWeight: 700 }}>×{freeLeft}</div><div style={{ fontSize: 11, color: 'var(--ink-2)' }}>每週一重置，不累積</div></div>
          <div className="parch"><div style={{ fontSize: 12, color: 'var(--ink-2)' }}>奉獻卡</div><div className="en" style={{ fontSize: 24, fontWeight: 700 }}>×{cards}</div><div style={{ fontSize: 11, color: 'var(--ink-2)' }}>每 50 奉獻值一張，永久保存</div></div>
        </div>
        <div className="note">奉獻值 {pts}・再 {50 - (pts % 50)} 點換下一張</div>
        <label htmlFor="line" className="label">公開給大家看的一句話（許願池的內容不會公開）</label>
        <input id="line" className="field" maxLength={60} value={line} onChange={(e) => setLine(e.target.value)} placeholder="例：下週一的面試，希望能順利錄取" />
        <button className="btn block" disabled={!supabase || !canSpeak(profile) || (freeLeft + cards === 0) || line.trim().length < 2}>使用祈福卡</button>
        {msg && <div style={{ fontSize: 13, color: 'var(--gold-2)' }}>{msg}</div>}
      </form>

      <section className="panel" style={{ gap: 6 }}>
        <div style={{ fontSize: 13, color: 'var(--gold-2)', fontWeight: 700 }}>怎麼累積奉獻值</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '4px 12px', fontSize: 12, color: '#D9CBB0', lineHeight: 1.7 }}>
          <span>幫人集氣 +1</span><span>分享奇蹟 +2</span><span>點一盞燈 +5</span><span>登記善行 +5</span>
          <span>還願 +10</span><span>完成以物易物 +10</span><span>傳教成功 +10</span><span>表揚善行／被表揚 +1</span>
        </div>
      </section>
    </div>
  )
}
