import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHead } from '../components/Ornaments'
import { IconLock } from '../components/Icons'
import { CARDS, TITLES, levelFor } from '../data/cards'
import { useProfile } from '../lib/profile'
import InstallCard from '../components/InstallCard'
import { SITE, supabase } from '../lib/supabase'

export default function Me() {
  const { profile, signOut } = useProfile()
  const points = profile?.points ?? 0
  const { cur, next } = levelFor(points)
  const unlocked = new Set(profile?.unlocked ?? [1])
  const shown = TITLES.find((t) => t.lv === profile?.titleLv) ?? cur
  const pct = next ? Math.round(((points - cur.need) / (next.need - cur.need)) * 100) : 100
  const [copied, setCopied] = useState(false)

  async function invite() {
    const url = `${SITE}welcome?invite=${profile?.id ?? ''}`
    const text = `我在 if 教收集每天的小奇蹟，你也來入教吧！`
    try {
      if (navigator.share) await navigator.share({ title: 'if 教入教邀請', text, url })
      else { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true) }
    } catch { /* 取消分享 */ }
  }

  return (
    <div className="page">
      <PageHead kicker="MY ARCANA" title="我的頭銜與圖卡" />
      <section className="panel" style={{ border: '1px solid var(--gold)' }}>
        <div className="en" style={{ fontSize: 12, color: 'var(--gold)' }}>LV.{cur.lv}</div>
        <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 2 }}>{cur.name}</div>
        <div style={{ fontSize: 13, color: '#D9CBB0' }}>顯示為：<span className="badge">{shown.name}</span> {profile?.nickname}</div>
        <div style={{ height: 8, borderRadius: 4, background: 'var(--line-2)' }}>
          <div style={{ width: `${pct}%`, height: 8, borderRadius: 4, background: 'var(--gold)' }} />
        </div>
        <div className="note">奉獻值 {points}{next ? ` / ${next.need}・下一級「${next.name}」` : '・已達最高位階'}</div>
        <Link to="/nickname" className="btn ghost" style={{ height: 40 }}>修改教名與頭銜</Link>
        <button onClick={() => signOut()} style={{ background: 'none', border: 0, color: 'var(--soft)', fontSize: 13, height: 36 }}>登出</button>
      </section>

      <Link to="/guardian" style={{ display: 'flex', alignItems: 'center', gap: 12, border: '1px solid var(--gold)', borderRadius: 14, background: '#2E2450', padding: '12px 14px', color: 'var(--text)' }}>
        <span style={{ fontSize: 26, color: 'var(--gold-2)' }}>✧</span>
        <span style={{ flex: 1, fontSize: 13, lineHeight: 1.5 }}><b style={{ color: 'var(--gold-2)' }}>我的好運守護原型</b><br />5 題小測驗＋你的 if 教紀錄，算出守護你的神諭卡</span>
        <span style={{ fontSize: 18, color: 'var(--gold-2)' }}>›</span>
      </Link>

      <InstallCard />

      <Newsletter />

      <section className="panel" style={{ border: '1px solid var(--gold)' }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold-2)' }}>傳教・好運渲染力</div>
        <div className="note">朋友用你的邀請連結入教，你們兩個都 +10 奉獻值，並結成羈絆。</div>
        <button className="btn block" onClick={invite}>分享我的入教邀請 ✦</button>
        {copied && <div style={{ fontSize: 13, color: 'var(--gold-2)' }}>邀請連結已複製，可以貼給朋友了</div>}
      </section>

      <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="label">✦ 神諭圖卡收藏 {unlocked.size} / {CARDS.length}</div>
        <div className="deck">
          {CARDS.map((c) =>
            unlocked.has(c.id) ? (
              <div key={c.id} className="mini">
                <img src={c.img} alt={`神諭卡 ${c.roman} ${c.name}`} loading="lazy" />
                <span className="tag"><span className="en">{c.roman}</span> · {c.name}</span>
              </div>
            ) : (
              <div key={c.id} className="mini locked">
                <IconLock size={24} />
                <span className="en" style={{ color: 'var(--gold)' }}>{c.roman}</span>
                <span>{c.unlock}</span>
              </div>
            ),
          )}
        </div>
      </section>
    </div>
  )
}

/** 電子報訂閱開關（需本人主動同意，可隨時取消） */
function Newsletter() {
  const { session } = useProfile()
  const [on, setOn] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!supabase || !session) return
    supabase.from('newsletter_subs').select('subscribed').eq('user_id', session.user.id).maybeSingle()
      .then(({ data }) => setOn(!!data?.subscribed))
  }, [session])
  if (!supabase || on === null) return null
  async function toggle() {
    setBusy(true)
    const { error } = await supabase!.rpc('set_newsletter', { p_on: !on, p_source: 'me' })
    if (!error) setOn(!on)
    setBusy(false)
  }
  return (
    <section className="panel" style={{ border: '1px solid var(--gold)' }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold-2)' }}>if 教電子報</div>
      <div className="note">新圖卡、節日限定燈和活動消息，會寄到你登入用的 Email：{session?.user.email}。不會轉給任何人，隨時可以取消。</div>
      <button className={on ? 'btn ghost block' : 'btn block'} disabled={busy} onClick={toggle}>
        {on ? '已訂閱・點這裡取消' : '訂閱電子報 ✉'}
      </button>
    </section>
  )
}
