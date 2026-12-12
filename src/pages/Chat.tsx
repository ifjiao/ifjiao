import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { IconBack } from '../components/Icons'
import { supabase } from '../lib/supabase'
import { canSpeak, useProfile } from '../lib/profile'
import { timeLeft, titleName } from '../lib/util'

type ChatRow = { id: string; owner_id: string; partner_id: string; agreed_terms: string; expires_at: string; closed_at: string | null }
type Msg = { id: number; sender: string; body: string; flagged: boolean; created_at: string }
type Person = { id: string; nickname: string; title_lv: number }
const TAGS = ['準時', '品質超出預期', '溝通順暢', '很好相處']

export default function Chat() {
  const { id } = useParams()
  const { profile, reload } = useProfile()
  const [chat, setChat] = useState<ChatRow | null>(null)
  const [other, setOther] = useState<Person | null>(null)
  const [stat, setStat] = useState<{ avg_stars: number; rated: number } | null>(null)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [stars, setStars] = useState(5)
  const [tags, setTags] = useState<string[]>([])
  const [rated, setRated] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const end = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    if (!supabase || !id || !profile?.id) return
    const { data: c } = await supabase.from('chats').select('*').eq('id', id).maybeSingle()
    if (!c) return
    setChat(c as ChatRow)
    const oid = c.owner_id === profile.id ? c.partner_id : c.owner_id
    const [{ data: p }, { data: m }, { data: s }, { data: r }] = await Promise.all([
      supabase.from('profiles').select('id,nickname,title_lv').eq('id', oid).single(),
      supabase.from('messages').select('*').eq('chat_id', id).order('created_at'),
      supabase.from('trader_stats').select('avg_stars,rated').eq('user_id', oid).maybeSingle(),
      supabase.from('ratings').select('chat_id').eq('chat_id', id).eq('rater', profile.id).maybeSingle(),
    ])
    setOther(p as Person); setMsgs((m as Msg[]) ?? []); setStat(s as typeof stat); setRated(!!r)
  }, [id, profile?.id])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (!supabase || !id) return
    const ch = supabase.channel(`chat-${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${id}` }, (p) => setMsgs((m) => [...m, p.new as Msg]))
      .subscribe()
    return () => { supabase!.removeChannel(ch) }
  }, [id])
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length])

  if (!supabase) return <div className="page"><div className="note">示範模式沒有對話功能。</div></div>
  if (!chat) return <div className="page"><div className="note" style={{ textAlign: 'center', marginTop: 40 }}>找不到這場對話，或你沒有權限查看。</div></div>

  const open = !chat.closed_at && new Date(chat.expires_at) > new Date()

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const body = text.trim()
    if (!body || !profile?.id) return
    setText('')
    const { error } = await supabase!.from('messages').insert({ chat_id: chat!.id, sender: profile.id, body })
    if (error) setNote('訊息沒有送出：對話可能已到期或關閉')
  }
  async function complete() {
    if (!confirm('確定交換已經完成了嗎？完成後對話會關閉。')) return
    await supabase!.rpc('complete_trade', { cid: chat!.id }); load(); reload()
  }
  async function rate() {
    await supabase!.from('ratings').insert({ chat_id: chat!.id, rater: profile!.id, ratee: other!.id, stars, tags })
    setRated(true); setNote('謝謝你的評價')
  }
  async function block() {
    if (!confirm(`封鎖 ${other?.nickname} 之後，對方不能再向你出價。確定嗎？`)) return
    await supabase!.from('blocks').insert({ blocker: profile!.id, blocked: other!.id }); setNote('已封鎖')
  }
  async function report(e: React.FormEvent) {
    e.preventDefault()
    if (reason.trim().length < 2) return
    await supabase!.from('reports').insert({ reporter: profile!.id, target_user: other!.id, chat_id: chat!.id, reason: reason.trim() })
    setReporting(false); setReason(''); setNote('已收到檢舉，我們會盡快處理')
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', paddingBottom: 68 }}>
      <header style={{ padding: '14px 12px 10px', display: 'flex', alignItems: 'center', gap: 4, borderBottom: '1px solid var(--line-2)' }}>
        <Link to="/market" aria-label="回市集" style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IconBack color="#E3C98E" /></Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}><span className="badge">{titleName(other?.title_lv)}</span> {other?.nickname}</div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{stat ? `★ ${stat.avg_stars}・${stat.rated} 則評價` : '還沒有評價'}</div>
        </div>
      </header>
      <div style={{ padding: '10px 16px', background: 'var(--night-2)', fontSize: 12, color: '#D9CBB0' }}>
        {open ? <>⧗ 對話剩 <b style={{ color: 'var(--gold-2)' }}>{timeLeft(chat.expires_at)}</b>，到期自動關閉</> : '這場對話已關閉'}
      </div>

      <main style={{ flex: 1, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ border: '1px dashed var(--gold)', borderRadius: 12, padding: 12, fontSize: 12, lineHeight: 1.7, color: '#D9CBB0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--gold-2)', marginBottom: 4 }}>⚠ 交換安全守則</div>
          面交請約在人多的公開場所（超商、捷運站），白天為佳。<br />
          不先匯款、不提供帳戶密碼或簡訊驗證碼。<br />
          不點對方傳來的陌生連結，不改用其他平台私下聯絡。<br />
          勞務交換先講清楚範圍、時間和次數。<br />
          if 教只提供媒合，無法擔保交易，請自行判斷風險。
        </div>
        <div style={{ alignSelf: 'center', background: '#2E2450', borderRadius: 12, padding: '8px 12px', fontSize: 12, color: 'var(--gold-2)', textAlign: 'center', lineHeight: 1.6 }}>雙方已同意交換條件<br />{chat.agreed_terms}</div>
        {msgs.map((m) => {
          const me = m.sender === profile?.id
          return (
            <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: me ? 'flex-end' : 'flex-start', gap: 4 }}>
              <div style={{ maxWidth: '78%', background: me ? 'var(--gold)' : 'var(--ivory)', color: me ? 'var(--night)' : 'var(--ink)', borderRadius: me ? '14px 14px 4px 14px' : '14px 14px 14px 4px', padding: '10px 12px', fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.body}</div>
              {m.flagged && !me && (
                <div style={{ maxWidth: '86%', border: '1px solid var(--rose-2)', borderRadius: 10, padding: '6px 10px', fontSize: 12, lineHeight: 1.5, color: '#E8C4C9' }}>
                  ⚠ 這則訊息提到匯款、私下聯絡或外部連結，請提高警覺，不要先付錢。
                </div>
              )}
            </div>
          )
        })}
        <div ref={end} />

        {!open && chat.closed_at && !rated && other && (
          <section className="parch" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16 }}>
            <div style={{ fontSize: 16, fontWeight: 800, textAlign: 'center' }}>交換完成！給 {other.nickname} 一個評價</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 4 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <button key={i} onClick={() => setStars(i)} aria-label={`${i} 顆星`} style={{ width: 44, height: 44, border: 0, background: 'none', fontSize: 30, color: i <= stars ? 'var(--gold)' : '#CDB98E' }}>★</button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
              {TAGS.map((t) => {
                const on = tags.includes(t)
                return <button key={t} onClick={() => setTags(on ? tags.filter((x) => x !== t) : [...tags, t])} className="chip" style={on ? { background: 'var(--ink)', color: 'var(--ivory)', borderColor: 'var(--ink)' } : { color: 'var(--ink)', borderColor: '#B9A57A' }}>{t}</button>
              })}
            </div>
            <button className="btn" style={{ background: 'var(--ink)', color: 'var(--gold-2)' }} onClick={rate}>送出評價</button>
            <div style={{ fontSize: 11, lineHeight: 1.6, color: 'var(--ink-2)' }}>評分偏低或檢舉成立：第一次水桶禁言 7 天，第二次 30 天，第三次停權。</div>
          </section>
        )}

        {reporting && (
          <form onSubmit={report} className="panel">
            <label htmlFor="reason" style={{ fontSize: 14, fontWeight: 700, color: 'var(--gold-2)' }}>檢舉 {other?.nickname}</label>
            <textarea id="reason" className="field" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="發生了什麼事？例如：要求先匯款、騷擾、未依約交換" />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn ghost" onClick={() => setReporting(false)}>取消</button>
              <button className="btn" style={{ flex: 1 }}>送出檢舉</button>
            </div>
          </form>
        )}
        {note && <div style={{ fontSize: 13, color: 'var(--gold-2)', textAlign: 'center' }}>{note}</div>}
      </main>

      <footer style={{ borderTop: '1px solid var(--line-2)', padding: '10px 12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {open && canSpeak(profile) && (
          <form onSubmit={send} style={{ display: 'flex', gap: 8 }}>
            <label htmlFor="msg" style={{ position: 'absolute', left: -9999 }}>輸入訊息</label>
            <input id="msg" className="field" style={{ borderRadius: 22, background: 'var(--night-2)' }} value={text} onChange={(e) => setText(e.target.value)} placeholder="輸入訊息…" maxLength={1000} />
            <button aria-label="送出" style={{ width: 48, height: 48, flexShrink: 0, borderRadius: '50%', border: 0, background: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#211932" strokeWidth="2" aria-hidden="true"><path d="M4 12l16-8-6 16-2-7z" /></svg>
            </button>
          </form>
        )}
        <div style={{ display: 'flex', gap: 8 }}>
          {open && <button className="btn ghost" style={{ flex: 1, height: 44 }} onClick={complete}>✓ 已完成交換</button>}
          <button className="btn ghost" style={{ height: 44, borderColor: 'var(--line)', color: '#E8C4C9' }} onClick={() => setReporting(true)}>檢舉</button>
          <button className="btn ghost" style={{ height: 44, borderColor: 'var(--line)', color: '#E8C4C9' }} onClick={block}>封鎖</button>
        </div>
      </footer>
    </div>
  )
}
