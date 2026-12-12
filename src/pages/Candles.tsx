import { useCallback, useEffect, useState } from 'react'
import { Garland, PageHead } from '../components/Ornaments'
import { DemoNote, MuteNote } from '../components/Gate'
import { supabase } from '../lib/supabase'
import { canSpeak, useProfile } from '../lib/profile'
import { useStats } from '../lib/stats'
import { timeAgo, titleName } from '../lib/util'
import { IconHeart } from '../components/Icons'

type Deed = { id: string; user_id: string; kind: string; note: string | null; amount: number | null; created_at: string; profiles: { nickname: string; title_lv: number } | null; deed_cheers: { user_id: string }[] }
type Candle = { id: string; user_id: string; kind: string; lit_at: string; burns_until: string; profiles: { nickname: string } | null }
const KINDS = [
  { kind: '小燭', life: '燃 24 小時', price: 0 },
  { kind: '祈願燭', life: '燃 7 天', price: 30 },
  { kind: '長明燈', life: '燃 30 天', price: 60 },
]
const DEEDS = ['捐款', '捐血', '志工', '助人', '其他'] as const

// 三種燈各有造型：小燭＝白色矮蠟燭、祈願燭＝紫色細長蠟燭、長明燈＝金色蓮花油燈
const LOOK: Record<string, { wax: string; band?: string; w: number; max: number; flame: number; glow: string }> = {
  小燭: { wax: '#F3EBDD', w: 14, max: 26, flame: 0.8, glow: '#E3C98E' },
  祈願燭: { wax: '#8E6BBF', band: '#E3C98E', w: 16, max: 54, flame: 1, glow: '#C9A8F0' },
  長明燈: { wax: '#C9A35C', w: 30, max: 0, flame: 1.25, glow: '#F6D48A' },
}

function Flame({ scale, glow, speed }: { scale: number; glow: string; speed: number }) {
  return (
    <div style={{ position: 'relative', width: 22 * scale, height: 30 * scale, display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
      <span style={{ position: 'absolute', bottom: 2, width: 26 * scale, height: 26 * scale, borderRadius: '50%', background: glow, filter: 'blur(8px)', animation: 'glow 2.4s infinite' }} />
      <span style={{ position: 'relative', width: 10 * scale, height: 20 * scale, borderRadius: '50% 50% 45% 45% / 65% 65% 35% 35%', background: '#F6D48A', boxShadow: 'inset 0 -4px 4px #E08A3C', transformOrigin: '50% 100%', animation: `flick ${speed}s infinite` }} />
    </div>
  )
}

/** 小圖示（選燈按鈕用） */
export function CandleIcon({ kind }: { kind: string }) {
  const l = LOOK[kind] ?? LOOK['小燭']
  if (kind === '長明燈') return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M17 3c3 4 3 7 0 9-3-2-3-5 0-9z" fill="#F6D48A" /><path d="M4 18c4 0 6 3 13 3s9-3 13-3c-1 6-6 9-13 9S5 24 4 18z" fill={l.wax} /><path d="M9 17c2-3 5-4 8-4s6 1 8 4" stroke={l.wax} strokeWidth="2" fill="none" /><rect x="13" y="27" width="8" height="3" rx="1" fill={l.wax} /></svg>
  )
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M17 3c3 4 3 7 0 9-3-2-3-5 0-9z" fill="#F6D48A" /><rect x={17 - l.w / 3} y={kind === '小燭' ? 20 : 13} width={(l.w * 2) / 3} height={kind === '小燭' ? 10 : 17} rx="2" fill={l.wax} />{l.band && <rect x={17 - l.w / 3} y="22" width={(l.w * 2) / 3} height="2" fill={l.band} />}<rect x="9" y="30" width="16" height="2" rx="1" fill="#C9A35C" /></svg>
  )
}

function CandleView({ c, mine, now }: { c: Candle; mine: boolean; now: number }) {
  const total = new Date(c.burns_until).getTime() - new Date(c.lit_at).getTime()
  const left = Math.max(0, new Date(c.burns_until).getTime() - now)
  const ratio = left / total
  const l = LOOK[c.kind] ?? LOOK['小燭']
  const speed = 1.2 + (c.id.charCodeAt(0) % 4) * 0.35
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }} title={`${c.profiles?.nickname ?? ''}的${c.kind}`}>
      <Flame scale={l.flame} glow={l.glow} speed={speed} />
      {c.kind === '長明燈' ? (
        // 蓮花油燈：燈油隨時間變少
        <div style={{ position: 'relative', width: 34, height: 20, marginTop: -2 }}>
          <svg width="34" height="20" viewBox="0 0 34 20" aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
            <path d="M1 4c4 0 6 3 16 3S29 4 33 4c-1 8-7 12-16 12S2 12 1 4z" fill={l.wax} />
            <path d="M5 5c2-3 6-4 12-4s10 1 12 4" stroke={l.wax} strokeWidth="1.6" fill="none" />
            <path d={`M${6 + (1 - ratio) * 4} 8h${22 - (1 - ratio) * 8}`} stroke="#7A4E1E" strokeWidth="2.2" strokeLinecap="round" opacity={0.25 + ratio * 0.6} />
            <rect x="12" y="16" width="10" height="4" rx="1" fill={l.wax} />
          </svg>
        </div>
      ) : (
        <>
          <span style={{ width: 2, height: 4, background: 'var(--ink)' }} />
          <span style={{ position: 'relative', width: l.w, height: 6 + (l.max - 6) * ratio, background: l.wax, borderRadius: '3px 3px 1px 1px', transition: 'height 1s linear', overflow: 'hidden' }}>
            {l.band && <span style={{ position: 'absolute', left: 0, right: 0, bottom: 6, height: 2, background: l.band }} />}
          </span>
          <span style={{ width: l.w + 10, height: 4, borderRadius: 2, background: 'var(--gold)' }} />
        </>
      )}
      <span style={{ marginTop: 4, fontSize: 10, color: mine ? 'var(--gold-2)' : 'var(--soft)', maxWidth: 52, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {mine ? '你' : c.profiles?.nickname}
      </span>
    </div>
  )
}

export default function Candles() {
  const { profile, reload } = useProfile()
  const stats = useStats()
  const [candles, setCandles] = useState<Candle[]>([])
  const [kind, setKind] = useState('祈願燭')
  const [now, setNow] = useState(Date.now())
  const [msg, setMsg] = useState('')
  const [deed, setDeed] = useState<string>('捐血')
  const [note, setNote] = useState('')
  const [amount, setAmount] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [isPublic, setIsPublic] = useState(true)
  const [deeds, setDeeds] = useState<Deed[]>([])
  const [paying, setPaying] = useState(false)
  const [prices, setPrices] = useState<Record<string, number>>({})
  const orderNo = new URLSearchParams(location.search).get('order')

  // 價格以資料庫為準
  useEffect(() => {
    if (!supabase) return
    supabase.from('candle_prices').select('kind,price').then(({ data }) => {
      if (data) setPrices(Object.fromEntries(data.map((r) => [r.kind, r.price])))
    })
  }, [])

  // 從綠界付款頁回來：等付款結果通知
  useEffect(() => {
    if (!supabase || !orderNo) return
    let tries = 0
    setMsg('正在確認付款結果…')
    const t = setInterval(async () => {
      tries++
      const { data } = await supabase!.from('candle_orders').select('status,kind').eq('trade_no', orderNo).maybeSingle()
      if (data?.status === '已付款') { clearInterval(t); setMsg(`✦ 付款完成，你的${data.kind}已經亮在殿裡了 +5 奉獻值`); load(); reload() }
      else if (data?.status === '付款失敗') { clearInterval(t); setMsg('付款沒有成功，燈還沒點亮。可以再試一次。') }
      else if (tries > 20) { clearInterval(t); setMsg('還沒收到付款結果。如果你選的是 ATM 或超商代碼，繳費完成後燈就會自動亮起。') }
    }, 3000)
    return () => clearInterval(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderNo])

  const load = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('candles').select('id,user_id,kind,lit_at,burns_until,profiles!user_id(nickname)')
      .gt('burns_until', new Date().toISOString()).order('lit_at', { ascending: false }).limit(60)
    setCandles((data as unknown as Candle[]) ?? [])
  }, [])

  const loadDeeds = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('good_deeds').select('id,user_id,kind,note,amount,created_at,profiles!user_id(nickname,title_lv),deed_cheers(user_id)')
      .eq('is_public', true).order('created_at', { ascending: false }).limit(30)
    setDeeds((data as unknown as Deed[]) ?? [])
  }, [])

  useEffect(() => { load(); loadDeeds() }, [load, loadDeeds])
  useEffect(() => {
    if (!supabase) return
    const ch = supabase.channel('deeds').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'deed_cheers' }, () => loadDeeds()).subscribe()
    return () => { supabase!.removeChannel(ch) }
  }, [loadDeeds])

  async function cheerDeed(d: Deed) {
    if (!supabase || !profile?.id || d.user_id === profile.id || d.deed_cheers.some((c) => c.user_id === profile.id)) return
    setDeeds((ds) => ds.map((x) => (x.id === d.id ? { ...x, deed_cheers: [...x.deed_cheers, { user_id: profile.id! }] } : x)))
    await supabase.from('deed_cheers').insert({ deed_id: d.id, user_id: profile.id })
    reload()
  }
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (!supabase) return
    const ch = supabase.channel('candles').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'candles' }, () => load()).subscribe()
    return () => { supabase!.removeChannel(ch) }
  }, [load])

  const priceOf = (k: string) => prices[k] ?? KINDS.find((x) => x.kind === k)!.price

  // 建立訂單 → 送到綠界付款頁
  const isFree = priceOf(kind) === 0

  async function light() {
    if (!supabase || !profile?.id || paying) return
    setMsg('')
    if (isFree) {
      // 免費小燭：直接點亮（每人同時一盞，由資料庫把關）
      const { error } = await supabase.from('candles').insert({ user_id: profile.id, kind, burns_until: new Date().toISOString() })
      if (error) { setMsg('你已經有一盞小燭亮著了，等它燃盡再點，或改點祈願燭、長明燈'); return }
      setMsg('✦ 你的小燭已經亮在殿裡了 +5 奉獻值'); load(); reload(); return
    }
    if (!agreed) return
    setPaying(true)
    const { data, error } = await supabase.functions.invoke('ecpay-checkout', { body: { kind, agreed } })
    if (error || !data?.action) { setPaying(false); setMsg(data?.error ?? '暫時無法建立訂單，請稍後再試'); return }
    const form = document.createElement('form')
    form.method = 'POST'; form.action = data.action
    for (const [k, v] of Object.entries(data.fields as Record<string, string>)) {
      const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; form.appendChild(i)
    }
    document.body.appendChild(form); form.submit()
  }

  async function addDeed(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase || !profile?.id) return
    const { error } = await supabase.from('good_deeds').insert({
      user_id: profile.id, kind: deed, note: note.trim() || null, is_public: isPublic,
      amount: deed === '捐款' && amount ? Math.max(0, parseInt(amount, 10) || 0) : null,
    })
    if (error) { setMsg('登記失敗，請再試一次'); return }
    setNote(''); setAmount(''); setMsg(isPublic ? '✦ 已登記並公開善行 +5 奉獻值，大家可以為你按愛心了' : '✦ 已登記善行 +5 奉獻值（只有你看得到）'); reload(); loadDeeds()
  }

  return (
    <div className="page">
      <PageHead kicker="HALL OF CANDLES" title="燭光殿" sub={stats ? `此刻有 ${stats.candles_lit} 盞燈為某個願望亮著` : '為某個願望點一盞燈'} />
      <style>{`@keyframes flick{0%,100%{transform:scale(1,1) rotate(-2deg)}35%{transform:scale(.92,1.1) rotate(2deg)}70%{transform:scale(1.05,.95) rotate(-1deg)}}`}</style>

      <section className="arch">
        <Garland />
        <div className="inner" style={{ background: 'var(--night-3)', paddingTop: 52, minHeight: 200 }}>
          {candles.length === 0
            ? <div className="note">{supabase ? '殿裡還很暗，點亮第一盞燈吧' : '示範模式'}</div>
            : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '14px 4px', alignItems: 'end', width: '100%' }}>
                {candles.map((c) => <CandleView key={c.id} c={c} mine={c.user_id === profile?.id} now={now} />)}
              </div>
            )}
        </div>
      </section>
      <div className="note" style={{ textAlign: 'center' }}>每一盞燈都會隨時間慢慢燃燼。點燈只公開教名，願望內容不公開。</div>

      <MuteNote />
      <section className="panel">
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold-2)' }}>點一盞燈</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
          {KINDS.map((k) => (
            <button key={k.kind} onClick={() => setKind(k.kind)}
              style={{ minHeight: 104, borderRadius: 12, border: k.kind === kind ? '2px solid var(--gold)' : '1px solid var(--line)', background: k.kind === kind ? '#2E2450' : 'none', color: '#D9CBB0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <CandleIcon kind={k.kind} /><b style={{ fontSize: 14, color: k.kind === kind ? 'var(--gold-2)' : 'var(--text)' }}>{k.kind}</b><span style={{ fontSize: 11 }}>{k.life}</span><span className="en" style={{ fontSize: 13, color: 'var(--gold-2)' }}>{priceOf(k.kind) === 0 ? '免費' : `NT$ ${priceOf(k.kind)}`}</span>
            </button>
          ))}
        </div>
        {!isFree && <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 12, lineHeight: 1.6, color: '#D9CBB0', cursor: 'pointer' }}>
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0, accentColor: '#C9A35C' }} />
          <span>我了解點燈屬於線上數位服務，付款完成後燈會立即點亮、開始燃燒，因此同意不適用七天解除權（不退費）。詳見<a href={`${import.meta.env.BASE_URL}terms`}>服務條款</a>。</span>
        </label>}
        <button className="btn block" onClick={light} disabled={!supabase || !canSpeak(profile) || (!isFree && !agreed) || paying}>
          {paying ? '前往付款中…' : isFree ? '免費點亮小燭 +5 奉獻值' : `付款 NT$ ${priceOf(kind)}，點亮${kind}`}
        </button>
        <div className="note">付款由綠界科技處理，可用信用卡、Apple Pay、ATM 轉帳或超商代碼。if 教不會取得你的卡號。點燈收入用來維持 if 教的運作。</div>
        {msg && <div style={{ fontSize: 13, color: 'var(--gold-2)' }}>{msg}</div>}
      </section>

      <form onSubmit={addDeed} className="panel">
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold-2)' }}>把善意傳出去</div>
        <div className="note">捐款請直接透過公益團體的官方管道完成，if 教不經手任何款項；完成後回來登記就好。</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {DEEDS.map((d) => <button type="button" key={d} className={'chip' + (d === deed ? ' on' : '')} onClick={() => setDeed(d)}>{d}</button>)}
        </div>
        {deed === '捐款' && (
          <>
            <label htmlFor="amt" className="label">金額（選填，會加進全站公開的善積）</label>
            <input id="amt" className="field" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))} placeholder="例如 500" />
          </>
        )}
        <label htmlFor="deednote" className="label">做了什麼（選填）</label>
        <input id="deednote" className="field" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="例如：幫鄰居顧貓三天" />
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className={'chip' + (isPublic ? ' on' : '')} onClick={() => setIsPublic(true)}>公開，讓大家表揚</button>
          <button type="button" className={'chip' + (!isPublic ? ' on' : '')} onClick={() => setIsPublic(false)}>只有我看得到</button>
        </div>
        <button className="btn ghost block" disabled={!supabase || !canSpeak(profile)}>登記善行 +5 奉獻值</button>
      </form>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="label">✦ 善行榜・為他們按愛心表揚</div>
        {supabase && deeds.length === 0 && <div className="note">還沒有公開的善行，成為第一個吧。</div>}
        {deeds.map((d) => {
          const done = !!profile?.id && d.deed_cheers.some((c) => c.user_id === profile.id)
          const own = d.user_id === profile?.id
          return (
            <article key={d.id} className="panel" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ fontSize: 12, color: 'var(--muted)' }}><span className="badge">{titleName(d.profiles?.title_lv)}</span> {d.profiles?.nickname}・{timeAgo(d.created_at)}</div>
                <div style={{ fontSize: 15, lineHeight: 1.6 }}><b style={{ color: 'var(--gold-2)' }}>{d.kind}</b>{d.kind === '捐款' && d.amount ? ` NT$ ${d.amount.toLocaleString()}` : ''}{d.note ? `・${d.note}` : ''}</div>
              </div>
              <button onClick={() => cheerDeed(d)} disabled={done || own} aria-label="按愛心表揚"
                style={{ flexShrink: 0, minWidth: 64, height: 44, borderRadius: 22, border: '1px solid var(--gold)', background: done ? 'var(--gold)' : 'none', color: done ? 'var(--night)' : 'var(--gold-2)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 14 }}>
                <IconHeart size={18} fill={done ? '#211932' : '#E3C98E'} />{d.deed_cheers.length}
              </button>
            </article>
          )
        })}
      </section>

      {stats && (
        <section className="stats" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
          <div className="stat"><b>{stats.good_deeds.toLocaleString()}</b><span>全站善行</span></div>
          <div className="stat"><b>NT$ {stats.donated.toLocaleString()}</b><span>奕教徒回報捐給公益的金額</span></div>
        </section>
      )}
      <DemoNote />
    </div>
  )
}
