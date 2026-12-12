import { Link } from 'react-router-dom'
import { PageHead } from '../components/Ornaments'
import { IconLock } from '../components/Icons'
import { CARDS, TITLES, levelFor } from '../data/cards'
import { useProfile } from '../lib/profile'

export default function Me() {
  const { profile } = useProfile()
  const points = profile?.points ?? 0
  const { cur, next } = levelFor(points)
  const unlocked = new Set(profile?.unlocked ?? [1])
  const shown = TITLES.find((t) => t.lv === profile?.titleLv) ?? cur
  const pct = next ? Math.round(((points - cur.need) / (next.need - cur.need)) * 100) : 100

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
