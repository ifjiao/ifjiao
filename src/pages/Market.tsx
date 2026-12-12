import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { PageHead } from '../components/Ornaments'
import { DemoNote, MuteNote } from '../components/Gate'
import { IconSwap } from '../components/Icons'
import { supabase } from '../lib/supabase'
import { canSpeak, useProfile } from '../lib/profile'
import { timeAgo, titleName, type Author } from '../lib/util'

const KINDS = ['物品', '專業技能', '勞力代辦'] as const
type Offer = { id: string; user_id: string; offer: string; status: string; profiles: Author }
type Trade = { id: string; user_id: string; kind: string; need: string; offer: string; area: string | null; status: string; created_at: string; profiles: Author; trade_offers: Offer[] }
type Chat = { id: string; agreed_terms: string; expires_at: string; closed_at: string | null }

export default function Market() {
  const { profile } = useProfile()
  const nav = useNavigate()
  const [kind, setKind] = useState<string>('全部')
  const [q, setQ] = useState('')
  const [trades, setTrades] = useState<Trade[]>([])
  const [chats, setChats] = useState<Chat[]>([])
  const [posting, setPosting] = useState(false)
  const [form, setForm] = useState({ kind: '物品', need: '', offer: '', area: '' })
  const [bidFor, setBidFor] = useState<string | null>(null)
  const [bid, setBid] = useState('')
  const [days, setDays] = useState(30)
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    let query = supabase.from('trades').select('*, profiles!user_id(nickname,title_lv), trade_offers(id,user_id,offer,status,profiles!user_id(nickname,title_lv))')
      .in('status', ['開放中', '交換中']).order('created_at', { ascending: false }).limit(50)
    if (kind !== '全部') query = query.eq('kind', kind)
    const [{ data }, { data: cs }] = await Promise.all([
      query,
      supabase.from('chats').select('id,agreed_terms,expires_at,closed_at').order('created_at', { ascending: false }),
    ])
    setTrades((data as unknown as Trade[]) ?? [])
    setChats((cs as Chat[]) ?? [])
  }, [kind])
  useEffect(() => { load() }, [load])

  async function post(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase || !profile?.id) return
    const { error } = await supabase.from('trades').insert({ user_id: profile.id, kind: form.kind, need: form.need.trim(), offer: form.offer.trim(), area: form.area.trim() || null })
    if (error) { setMsg('發布失敗，請確認需求和提供都有填（至少 2 個字）'); return }
    setForm({ kind: '物品', need: '', offer: '', area: '' }); setPosting(false); setMsg(''); load()
  }

  async function sendBid(t: Trade) {
    if (!supabase || !profile?.id || bid.trim().length < 2) return
    const { error } = await supabase.from('trade_offers').insert({ trade_id: t.id, user_id: profile.id, offer: bid.trim() })
    if (error) { setMsg('出價失敗'); return }
    setBid(''); setBidFor(null); setMsg('已送出你的交換條件，等對方回覆'); load()
  }

  async function accept(o: Offer) {
    if (!supabase) return
    const { data, error } = await supabase.rpc('accept_offer', { oid: o.id, days })
    if (error || !data) { setMsg('開啟對話失敗'); return }
    nav(`/chat/${data}`)
  }

  async function decline(o: Offer) {
    if (!supabase) return
    await supabase.from('trade_offers').update({ status: '已婉拒' }).eq('id', o.id)
    load()
  }

  const shown = trades.filter((t) => !q.trim() || (t.need + t.offer + (t.area ?? '')).includes(q.trim()))
  const openChats = chats.filter((c) => !c.closed_at && new Date(c.expires_at) > new Date())

  return (
    <div className="page">
      <PageHead kicker="BARTER BAZAAR" title="以物易物市集" sub="不用錢，用你會的換你要的" />

      {openChats.length > 0 && (
        <section className="panel" style={{ border: '1px solid var(--gold)' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--gold-2)' }}>我的交換對話</div>
          {openChats.map((c) => (
            <Link key={c.id} to={`/chat/${c.id}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, color: 'var(--text)', fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--line-2)' }}>
              <span>{c.agreed_terms}</span><span style={{ color: 'var(--gold-2)', flexShrink: 0 }}>前往 ›</span>
            </Link>
          ))}
        </section>
      )}

      <label htmlFor="q" style={{ position: 'absolute', left: -9999 }}>搜尋交換需求</label>
      <input id="q" className="field" style={{ borderRadius: 22, background: 'var(--night-2)' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜尋：海報設計、搬家、甜點…" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {['全部', ...KINDS].map((k) => <button key={k} className={'chip' + (k === kind ? ' on' : '')} onClick={() => setKind(k)}>{k}</button>)}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, fontSize: 11, color: 'var(--muted)', textAlign: 'center' }}>
        {['開出條件', '對方出價', '開啟限時對話', '完成互評'].map((s, i) => (
          <span key={s} style={{ flex: 1 }}><b className="en" style={{ display: 'block', fontSize: 15, color: 'var(--gold-2)' }}>{['I', 'II', 'III', 'IV'][i]}</b>{s}</span>
        ))}
      </div>

      <MuteNote />
      {msg && <div style={{ fontSize: 13, color: 'var(--gold-2)' }}>{msg}</div>}

      {posting ? (
        <form onSubmit={post} className="panel">
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold-2)' }}>發布交換需求</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {KINDS.map((k) => <button type="button" key={k} className={'chip' + (k === form.kind ? ' on' : '')} onClick={() => setForm({ ...form, kind: k })}>{k}</button>)}
          </div>
          <label htmlFor="need" className="label">我需要</label>
          <input id="need" className="field" maxLength={100} value={form.need} onChange={(e) => setForm({ ...form, need: e.target.value })} placeholder="例：設計一張市集活動海報" />
          <label htmlFor="offer" className="label">我能提供</label>
          <input id="offer" className="field" maxLength={100} value={form.offer} onChange={(e) => setForm({ ...form, offer: e.target.value })} placeholder="例：手作甜點兩盒，可面交" />
          <label htmlFor="area" className="label">地區（選填）</label>
          <input id="area" className="field" maxLength={20} value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder="例：高雄" />
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn ghost" onClick={() => setPosting(false)}>取消</button>
            <button className="btn" style={{ flex: 1 }}>發布</button>
          </div>
        </form>
      ) : (
        <button className="btn block" disabled={!supabase || !canSpeak(profile)} onClick={() => setPosting(true)}>＋ 發布我的交換需求</button>
      )}

      <DemoNote />
      {supabase && shown.length === 0 && <div className="note" style={{ textAlign: 'center' }}>市集還很安靜，發布第一個交換需求吧。</div>}

      {shown.map((t) => {
        const mine = t.user_id === profile?.id
        const myBid = t.trade_offers.find((o) => o.user_id === profile?.id)
        const pending = t.trade_offers.filter((o) => o.status === '待回覆')
        return (
          <article key={t.id} className="parch" style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-2)', gap: 8 }}>
              <span>{titleName(t.profiles?.title_lv)}・{t.profiles?.nickname}{t.area ? `・${t.area}` : ''}</span>
              <span>{t.status === '交換中' ? '交換中' : mine ? `${pending.length} 人出價` : timeAgo(t.created_at)}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 28px minmax(0,1fr)', alignItems: 'center', gap: 6 }}>
              <div style={{ border: '1px solid #B9A57A', borderRadius: 10, padding: 8 }}><div style={{ fontSize: 11, color: '#8A6A2F', fontWeight: 700 }}>我需要</div><div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.45 }}>{t.need}</div></div>
              <IconSwap size={28} color="#8A6A2F" />
              <div style={{ border: '1px solid #B9A57A', borderRadius: 10, padding: 8 }}><div style={{ fontSize: 11, color: '#8A6A2F', fontWeight: 700 }}>我能提供</div><div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.45 }}>{t.offer}</div></div>
            </div>

            {mine && t.status === '開放中' && pending.map((o) => (
              <div key={o.id} style={{ borderTop: '1px solid #E0D2B5', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13, lineHeight: 1.5 }}><b>{titleName(o.profiles?.title_lv)}・{o.profiles?.nickname}</b>：{o.offer}</div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>對話期限
                    <select className="field" style={{ width: 'auto', padding: '6px 8px' }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
                      <option value={3}>3 天</option><option value={7}>7 天</option><option value={30}>30 天</option><option value={92}>3 個月（上限）</option>
                    </select>
                  </label>
                  <button className="btn" style={{ height: 38, background: 'var(--ink)', color: 'var(--gold-2)' }} onClick={() => accept(o)}>同意・開對話</button>
                  <button style={{ height: 38, border: 0, background: 'none', color: 'var(--ink-2)', fontSize: 13 }} onClick={() => decline(o)}>婉拒</button>
                </div>
              </div>
            ))}

            {!mine && t.status === '開放中' && (myBid ? (
              <div style={{ fontSize: 13, color: 'var(--ink-2)' }}>你的出價：{myBid.offer}（{myBid.status}）</div>
            ) : bidFor === t.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label htmlFor={`bid-${t.id}`} style={{ fontSize: 12 }}>你願意用什麼交換？</label>
                <input id={`bid-${t.id}`} className="field" maxLength={150} value={bid} onChange={(e) => setBid(e.target.value)} placeholder="例：海報＋限動版本，換甜點三盒" />
                <button className="btn" style={{ background: 'var(--ink)', color: 'var(--gold-2)' }} onClick={() => sendBid(t)}>送出交換條件</button>
              </div>
            ) : (
              <button className="btn" disabled={!canSpeak(profile)} style={{ height: 40, background: 'var(--ink)', color: 'var(--gold-2)' }} onClick={() => setBidFor(t.id)}>提出我的交換條件</button>
            ))}
          </article>
        )
      })}
      <div className="note">同意後會開啟站內限時對話，不需要交換 LINE 或電話。if 教只提供媒合，無法擔保交易，請自行判斷風險。</div>
    </div>
  )
}
