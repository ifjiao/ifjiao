import { useCallback, useEffect, useState } from 'react'
import { PageHead } from '../components/Ornaments'
import { DemoNote, MuteNote } from '../components/Gate'
import { supabase } from '../lib/supabase'
import { canSpeak, useProfile } from '../lib/profile'
import { timeAgo, titleName, type Author } from '../lib/util'
import { shareCard } from '../lib/shareCard'

const CATS = ['天氣之子', '命帶停車格', '發票中獎', '巧遇貴人', '心想事成', '集氣成真', '其他'] as const
const POST_CATS = CATS.filter((c) => c !== '集氣成真')
const ICON: Record<string, string> = { 天氣之子: '☼', 命帶停車格: 'P', 發票中獎: '✉', 巧遇貴人: '✧', 心想事成: '☾', 集氣成真: '♥', 其他: '✦' }

type Row = { id: string; user_id: string | null; category: string; body: string; is_system: boolean; created_at: string; profiles: Author; miracle_cheers: { user_id: string }[] }

export default function Miracles() {
  const { profile, reload } = useProfile()
  const [rows, setRows] = useState<Row[]>([])
  const [filter, setFilter] = useState<string>('全部')
  const [body, setBody] = useState('')
  const [cat, setCat] = useState<string>('天氣之子')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [shareMsg, setShareMsg] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    let q = supabase.from('miracles').select('id,user_id,category,body,is_system,created_at,profiles!user_id(nickname,title_lv),miracle_cheers(user_id)')
      .order('created_at', { ascending: false }).limit(50)
    if (filter !== '全部') q = q.eq('category', filter)
    const { data } = await q
    setRows((data as unknown as Row[]) ?? [])
  }, [filter])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!supabase) return
    const ch = supabase.channel('miracles').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'miracles' }, () => load()).subscribe()
    return () => { supabase!.removeChannel(ch) }
  }, [load])

  async function post(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase || !profile?.id || body.trim().length < 2) return
    setBusy(true); setMsg('')
    const { error } = await supabase.from('miracles').insert({ user_id: profile.id, category: cat, body: body.trim() })
    setBusy(false)
    if (error) { setMsg('發布失敗，請再試一次'); return }
    setBody(''); setMsg('已獻上奇蹟 +2 奉獻值'); load(); reload()
  }

  async function share(r: Row) {
    const kicker = r.category === '集氣成真' ? '集氣成真' : r.category === '心想事成' ? '願望實現了' : `今日奇蹟・${r.category}`
    const body = r.body.replace(/^✦ (願望實現了！|集氣成真！)\n/, '')
    const res = await shareCard({ kicker, body, author: r.profiles?.nickname }, `我在 if 教分享了一個小奇蹟 ✦ ${body.split('\n')[0]}`)
    if (res === 'downloaded') setShareMsg('分享圖已下載，文字也複製好了，可以貼到 IG 或 Threads')
  }

  async function cheer(r: Row) {
    if (!supabase || !profile?.id || r.miracle_cheers.some((c) => c.user_id === profile.id)) return
    setRows((rs) => rs.map((x) => (x.id === r.id ? { ...x, miracle_cheers: [...x.miracle_cheers, { user_id: profile.id! }] } : x)))
    await supabase.from('miracle_cheers').insert({ miracle_id: r.id, user_id: profile.id })
  }

  return (
    <div className="page">
      <PageHead kicker="WALL OF MIRACLES" title="奇蹟牆" sub="今天，你也被好運選中了嗎？" />
      <MuteNote />
      {canSpeak(profile) && (
        <form onSubmit={post} className="parch" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label htmlFor="mir" style={{ fontSize: 13, fontWeight: 700, color: '#5E4A1E' }}>獻上今天的奇蹟</label>
          <textarea id="mir" className="field" rows={3} maxLength={300} value={body} onChange={(e) => setBody(e.target.value)} placeholder="例：走出公司雨就停了、停車場剛好空出一格…" />
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {POST_CATS.map((c) => (
              <button type="button" key={c} onClick={() => setCat(c)} className="chip"
                style={c === cat ? { background: 'var(--ink)', color: 'var(--ivory)', borderColor: 'var(--ink)' } : { color: '#5E4A1E', borderColor: '#B9A57A' }}>{c}</button>
            ))}
          </div>
          <button className="btn" disabled={busy || body.trim().length < 2} style={{ background: 'var(--ink)', color: 'var(--gold-2)' }}>發布 ✦</button>
          {msg && <div style={{ fontSize: 13, color: '#5E4A1E' }}>{msg}</div>}
        </form>
      )}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {['全部', ...CATS].map((c) => <button key={c} className={'chip' + (c === filter ? ' on' : '')} onClick={() => setFilter(c)}>{c}</button>)}
      </div>

      <DemoNote />
      {shareMsg && <div style={{ fontSize: 13, color: 'var(--gold-2)' }}>{shareMsg}</div>}
      {supabase && rows.length === 0 && <div className="note" style={{ textAlign: 'center' }}>還沒有人分享，成為第一個吧！</div>}
      {rows.map((r) => {
        const cheered = !!profile?.id && r.miracle_cheers.some((c) => c.user_id === profile.id)
        return r.is_system ? (
          <article key={r.id} className="panel" style={{ border: '1px dashed var(--sage)', background: '#1F2430' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#B9CBB5' }}><span>✧ 神殿小精靈・系統</span><span>{timeAgo(r.created_at)}</span></div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: '#DDE6DA' }}>{r.body}</p>
          </article>
        ) : (
          <article key={r.id} className="panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)' }}>
              <span style={{ color: 'var(--gold-2)' }}>{ICON[r.category]} · {r.category}</span><span>{timeAgo(r.created_at)}</span>
            </div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{r.body}</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--muted)' }}><span className="badge">{titleName(r.profiles?.title_lv)}</span> {r.profiles?.nickname}</span>
              {r.user_id === profile?.id && (
                <button onClick={() => share(r)} style={{ height: 36, padding: '0 12px', borderRadius: 18, border: '1px solid var(--gold)', background: 'none', color: 'var(--gold-2)', fontSize: 13, marginLeft: 'auto' }}>分享貼文 ↗</button>
              )}
              <button onClick={() => cheer(r)} disabled={cheered || r.user_id === profile?.id}
                style={{ height: 36, padding: '0 14px', borderRadius: 18, border: '1px solid var(--gold)', background: cheered ? 'var(--gold)' : 'none', color: cheered ? 'var(--night)' : 'var(--gold-2)', fontSize: 13 }}>
                沾喜氣 ✦ {r.miracle_cheers.length}
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}
