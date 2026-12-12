import { useCallback, useEffect, useState } from 'react'
import { Garland, PageHead } from '../components/Ornaments'
import { DemoNote, MuteNote } from '../components/Gate'
import { supabase } from '../lib/supabase'
import { canSpeak, useProfile } from '../lib/profile'
import { useStats } from '../lib/stats'

type Candle = { id: string; user_id: string; kind: string; lit_at: string; burns_until: string; profiles: { nickname: string } | null }
const KINDS = [
  { kind: '小燭', life: '燃 24 小時' },
  { kind: '祈願燭', life: '燃 7 天' },
  { kind: '長明燈', life: '燃 30 天' },
]
const DEEDS = ['捐款', '捐血', '志工', '助人', '其他'] as const

function CandleView({ c, mine, now }: { c: Candle; mine: boolean; now: number }) {
  const total = new Date(c.burns_until).getTime() - new Date(c.lit_at).getTime()
  const left = Math.max(0, new Date(c.burns_until).getTime() - now)
  const wax = 8 + 52 * (left / total)
  const speed = 1.2 + (c.id.charCodeAt(0) % 4) * 0.35
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }} title={`${c.profiles?.nickname ?? ''}的${c.kind}`}>
      <div style={{ position: 'relative', width: 22, height: 30, display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>
        <span style={{ position: 'absolute', bottom: 2, width: 26, height: 26, borderRadius: '50%', background: '#E3C98E', filter: 'blur(8px)', animation: 'glow 2.4s infinite' }} />
        <span style={{ position: 'relative', width: 10, height: 20, borderRadius: '50% 50% 45% 45% / 65% 65% 35% 35%', background: '#F6D48A', boxShadow: 'inset 0 -4px 4px #E08A3C', transformOrigin: '50% 100%', animation: `flick ${speed}s infinite` }} />
      </div>
      <span style={{ width: 2, height: 4, background: 'var(--ink)' }} />
      <span style={{ width: 18, height: wax, background: 'var(--ivory)', borderRadius: '3px 3px 1px 1px', transition: 'height 1s linear' }} />
      <span style={{ width: 28, height: 4, borderRadius: 2, background: 'var(--gold)' }} />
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

  const load = useCallback(async () => {
    if (!supabase) return
    const { data } = await supabase.from('candles').select('id,user_id,kind,lit_at,burns_until,profiles(nickname)')
      .gt('burns_until', new Date().toISOString()).order('lit_at', { ascending: false }).limit(60)
    setCandles((data as unknown as Candle[]) ?? [])
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t) }, [])
  useEffect(() => {
    if (!supabase) return
    const ch = supabase.channel('candles').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'candles' }, () => load()).subscribe()
    return () => { supabase!.removeChannel(ch) }
  }, [load])

  const mine = candles.filter((c) => c.user_id === profile?.id).length

  async function light() {
    if (!supabase || !profile?.id) return
    setMsg('')
    // burns_until 由資料庫依燈的種類計算
    const { error } = await supabase.from('candles').insert({ user_id: profile.id, kind, burns_until: new Date().toISOString() })
    if (error) { setMsg('同時最多只能點 3 盞燈喔'); return }
    setMsg('✦ 你的燈已經亮在殿裡了 +5 奉獻值'); load(); reload()
  }

  async function addDeed(e: React.FormEvent) {
    e.preventDefault()
    if (!supabase || !profile?.id) return
    const { error } = await supabase.from('good_deeds').insert({
      user_id: profile.id, kind: deed, note: note.trim() || null,
      amount: deed === '捐款' && amount ? Math.max(0, parseInt(amount, 10) || 0) : null,
    })
    if (error) { setMsg('登記失敗，請再試一次'); return }
    setNote(''); setAmount(''); setMsg('✦ 已登記善行 +5 奉獻值'); reload()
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
              style={{ minHeight: 70, borderRadius: 12, border: k.kind === kind ? '2px solid var(--gold)' : '1px solid var(--line)', background: k.kind === kind ? '#2E2450' : 'none', color: '#D9CBB0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
              <b style={{ fontSize: 14, color: k.kind === kind ? 'var(--gold-2)' : 'var(--text)' }}>{k.kind}</b><span style={{ fontSize: 11 }}>{k.life}</span>
            </button>
          ))}
        </div>
        <button className="btn block" onClick={light} disabled={!supabase || !canSpeak(profile) || mine >= 3}>
          {mine >= 3 ? '你已點了 3 盞燈' : '點亮我的燈 +5 奉獻值'}
        </button>
        <div className="note">目前點燈免費，每人同時最多 3 盞。</div>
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
        <button className="btn ghost block" disabled={!supabase || !canSpeak(profile)}>登記善行 +5 奉獻值</button>
      </form>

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
