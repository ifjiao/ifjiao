import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Garland, PageHead } from '../components/Ornaments'
import { DemoNote } from '../components/Gate'
import { IconHeart, IconLock } from '../components/Icons'
import { supabase } from '../lib/supabase'
import { useProfile } from '../lib/profile'
import { useStats } from '../lib/stats'
import { shareCard } from '../lib/shareCard'

const CATS = ['工作', '財運', '感情', '健康', '小確幸']
type Wish = { id: string; category: string; body: string; fulfilled_at: string | null; thanks: string | null; created_at: string }

export default function Wishes() {
  const { profile, reload } = useProfile()
  const stats = useStats()
  const [list, setList] = useState<Wish[]>([])
  const [body, setBody] = useState('')
  const [cat, setCat] = useState('工作')
  const [busy, setBusy] = useState(false)
  const [thanking, setThanking] = useState<string | null>(null)
  const [thanks, setThanks] = useState('')
  const [publish, setPublish] = useState(false)
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    if (!supabase || !profile?.id) return
    const { data } = await supabase.from('wishes').select('*').eq('user_id', profile.id).order('created_at', { ascending: false })
    setList((data as Wish[]) ?? [])
  }, [profile?.id])
  useEffect(() => { load() }, [load])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase || !profile?.id || !body.trim()) return
    setBusy(true)
    await supabase.from('wishes').insert({ user_id: profile.id, category: cat, body: body.trim() })
    setBusy(false); setBody(''); load()
  }

  // 還願；選擇公開的話，同時發一則「心想事成」到奇蹟牆
  async function fulfill(w: Wish) {
    if (!supabase || !profile?.id) return
    const t = thanks.trim()
    await supabase.from('wishes').update({ fulfilled_at: new Date().toISOString(), thanks: t || null }).eq('id', w.id)
    if (publish) {
      const text = `✦ 願望實現了！\n「${w.body}」\n許願 ${days(w.created_at)} 天後實現${t ? `\n${t}` : ''}`.slice(0, 300)
      await supabase.from('miracles').insert({ user_id: profile.id, category: '心想事成', body: text })
      setNote('✦ 已還願，並分享到奇蹟牆讓大家沾喜氣')
    } else setNote('✦ 已還願 +10 奉獻值')
    setThanking(null); setThanks(''); setPublish(false); load(); reload()
  }

  async function share(w: Wish) {
    const d = took(w)
    const res = await shareCard({ kicker: '願望實現了', body: `「${w.body}」${w.thanks ? `\n${w.thanks}` : ''}`, stat: `許願 ${d} 天後實現`, author: profile?.nickname },
      `我在 if 教許的願望，${d} 天後實現了！你也來許個願吧`)
    if (res === 'downloaded') setNote('分享圖已下載，文字也複製好了，可以貼到 IG 或 Threads')
  }

  const days = (iso: string, until = Date.now()) => Math.max(1, Math.ceil((until - new Date(iso).getTime()) / 86400000))
  const took = (w: Wish) => days(w.created_at, w.fulfilled_at ? new Date(w.fulfilled_at).getTime() : Date.now())

  return (
    <div className="page">
      <PageHead kicker="WISHING WELL" title="許願池" />
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', border: '1px dashed var(--gold)', borderRadius: 12, padding: '10px 12px', fontSize: 13, lineHeight: 1.5, color: '#D9CBB0' }}>
        <IconLock color="#E3C98E" />
        <span>這裡的願望只有你看得到，其他奕教徒都看不到。實現之後，你可以自己決定要不要公開分享。</span>
      </div>

      <form onSubmit={add} className="arch">
        <Garland />
        <div className="inner" style={{ paddingTop: 34 }}>
          <label htmlFor="wish" style={{ fontSize: 15, fontWeight: 700, letterSpacing: 2, color: 'var(--gold-2)' }}>寫下你的願望</label>
          <textarea id="wish" className="field" rows={3} maxLength={500} value={body} onChange={(e) => setBody(e.target.value)} placeholder="說得越具體，宇宙越好接單。" />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            {CATS.map((c) => <button type="button" key={c} className={'chip' + (c === cat ? ' on' : '')} onClick={() => setCat(c)}>{c}</button>)}
          </div>
          <button className="btn block" disabled={busy || !body.trim() || !supabase}>投入許願池</button>
        </div>
      </form>

      <Link to="/blessing" style={{ display: 'flex', alignItems: 'center', gap: 12, border: '1px solid var(--gold)', borderRadius: 14, background: '#2E2450', padding: '12px 14px', color: 'var(--text)' }}>
        <IconHeart size={26} />
        <span style={{ flex: 1, fontSize: 13, lineHeight: 1.5 }}><b style={{ color: 'var(--gold-2)' }}>急需好運？開啟強力祈福</b><br />請線上的奕教徒一起幫你集氣</span>
        <span style={{ fontSize: 18, color: 'var(--gold-2)' }}>›</span>
      </Link>

      <DemoNote />
      {note && <div style={{ fontSize: 13, color: 'var(--gold-2)' }}>{note}</div>}
      {list.length > 0 && <div className="label">✦ 我的願望（{list.length}）</div>}
      {list.map((w) => (
        <div key={w.id} className="parch" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-2)' }}>
            <span>{w.category}・{w.fulfilled_at ? `許願 ${took(w)} 天後實現` : `許願第 ${days(w.created_at)} 天`}</span>
            <span style={{ color: w.fulfilled_at ? '#3F6B3A' : '#8A6A2F', fontWeight: 700 }}>{w.fulfilled_at ? '✓ 已實現' : '等待中'}</span>
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, whiteSpace: 'pre-wrap' }}>{w.body}</div>
          {w.thanks && <div style={{ fontSize: 12, color: 'var(--ink-2)' }}>還願心得：{w.thanks}</div>}
          {w.fulfilled_at && (
            <button onClick={() => share(w)} style={{ alignSelf: 'flex-start', height: 36, padding: '0 14px', borderRadius: 18, border: '1px solid var(--ink)', background: 'none', color: 'var(--ink)', fontSize: 13 }}>分享貼文 ↗</button>
          )}
          {!w.fulfilled_at && thanking !== w.id && (
            <button onClick={() => setThanking(w.id)} style={{ alignSelf: 'flex-start', height: 36, padding: '0 14px', borderRadius: 18, border: '1px solid var(--ink)', background: 'none', color: 'var(--ink)', fontSize: 13 }}>實現了！回來還願</button>
          )}
          {thanking === w.id && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label htmlFor={`t-${w.id}`} style={{ fontSize: 12 }}>想說聲謝謝嗎？（可不填）</label>
              <textarea id={`t-${w.id}`} className="field" rows={2} maxLength={300} value={thanks} onChange={(e) => setThanks(e.target.value)} />
              <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13, lineHeight: 1.5, cursor: 'pointer' }}>
                <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} style={{ width: 20, height: 20, flexShrink: 0, accentColor: '#2B2140' }} />
                <span>公開這個願望和還願心得，分享到奇蹟牆讓大家沾喜氣（不勾就只有你看得到）</span>
              </label>
              <button className="btn" style={{ background: 'var(--ink)', color: 'var(--gold-2)' }} onClick={() => fulfill(w)}>{publish ? '還願並公開分享 +10 奉獻值' : '還願 +10 奉獻值'}</button>
            </div>
          )}
        </div>
      ))}

      {stats && (
        <section className="stats" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <div className="stat"><b>{stats.wishes_fulfilled_month}</b><span>本月全站願望實現</span></div>
          <div className="stat"><b>{stats.thanks_month}</b><span>本月還願回饋</span></div>
        </section>
      )}
    </div>
  )
}
