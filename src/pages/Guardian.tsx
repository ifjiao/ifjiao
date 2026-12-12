import { useEffect, useState } from 'react'
import { CardBack, PageHead } from '../components/Ornaments'
import { DemoNote } from '../components/Gate'
import { CARDS, cardById } from '../data/cards'
import { ARCHETYPES, QUIZ, scoreArchetype, type Stats } from '../data/archetypes'
import { useProfile } from '../lib/profile'
import { supabase } from '../lib/supabase'
import { shareCard } from '../lib/shareCard'

export default function Guardian() {
  const { profile, session } = useProfile()
  const [answers, setAnswers] = useState<number[] | null>(null)
  const [stats, setStats] = useState<Stats | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [quiz, setQuiz] = useState<number[] | null>(null) // 作答中
  const [reveal, setReveal] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (!supabase || !session) { setLoaded(true); return }
    Promise.all([
      supabase.from('archetype_quiz').select('answers').eq('user_id', session.user.id).maybeSingle(),
      supabase.rpc('my_archetype_stats'),
    ]).then(([q, st]) => {
      if (q.data?.answers) { setAnswers(q.data.answers as number[]); setReveal(true) }
      if (st.data) setStats(st.data as Stats)
      setLoaded(true)
    })
  }, [session])

  async function pick(i: number) {
    const next = [...(quiz ?? []), i]
    if (next.length < QUIZ.length) { setQuiz(next); return }
    setQuiz(null); setAnswers(next); setReveal(false)
    if (supabase && session) await supabase.from('archetype_quiz').upsert({ user_id: session.user.id, answers: next, taken_at: new Date().toISOString() })
    setTimeout(() => setReveal(true), 300)
  }

  if (!loaded) return <div className="page"><PageHead kicker="MY GUARDIAN" title="好運守護原型" /></div>

  // 作答畫面
  if (quiz) {
    const n = quiz.length
    const Q = QUIZ[n]
    return (
      <div className="page">
        <PageHead kicker={`QUESTION ${n + 1} / ${QUIZ.length}`} title="好運守護原型" />
        <div style={{ display: 'flex', gap: 6 }} aria-hidden="true">
          {QUIZ.map((_, i) => <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= n ? 'var(--gold)' : 'var(--line)' }} />)}
        </div>
        <section key={n} className="panel rise" style={{ border: '1px solid var(--gold)', gap: 12 }}>
          <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.5, color: 'var(--gold-2)' }}>{Q.q}</div>
          {Q.options.map((o, i) => (
            <button key={i} onClick={() => pick(i)} className="btn ghost block" style={{ height: 'auto', minHeight: 52, padding: '12px 16px', lineHeight: 1.5, textAlign: 'left', justifyContent: 'flex-start' }}>{o.text}</button>
          ))}
        </section>
        {n > 0 && <button onClick={() => setQuiz(quiz.slice(0, -1))} style={{ background: 'none', border: 0, color: 'var(--soft)', fontSize: 13, height: 40 }}>‹ 上一題</button>}
      </div>
    )
  }

  // 還沒測驗
  if (!answers) {
    return (
      <div className="page">
        <PageHead kicker="MY GUARDIAN" title="好運守護原型" sub="5 題小測驗，找到守護你的那張神諭卡" />
        <DemoNote />
        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, margin: '6px 0' }}>
          {[0, 8, 3].map((i, k) => (
            <div key={i} className="mini" style={{ width: 86, transform: `rotate(${(k - 1) * 7}deg) translateY(${k === 1 ? -10 : 0}px)` }}>
              <img src={CARDS[i].img} alt="" />
            </div>
          ))}
        </div>
        <section className="panel" style={{ textAlign: 'center', alignItems: 'center' }}>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.8, color: '#D9CBB0' }}>
            九張神諭卡，各自守護一種好運的樣子。<br />回答 5 個小問題，再加上你在 if 教的分享、集氣、點燈和善行，<br />會算出你的「主守護」和「副守護」。
          </p>
          <button className="btn block" onClick={() => setQuiz([])} disabled={!profile}>開始測驗 ✦</button>
          <div className="note">結果只有你看得到，要不要分享由你決定。</div>
        </section>
      </div>
    )
  }

  const { main, sub, actions } = scoreArchetype(answers, stats, profile?.points ?? 0)
  const A = ARCHETYPES[main], card = cardById(main), subCard = cardById(sub)

  async function share() {
    const res = await shareCard({
      kicker: '我的好運守護原型',
      body: `${card.roman} ${card.name}\n${A.values.join('・')}\n${A.line}`,
      stat: `副守護：${subCard.roman} ${subCard.name}`,
      cardImg: card.img,
    }, `我的 if 教好運守護原型是「${card.name}」：${A.line} ✦ 你的是哪一張？`)
    if (res === 'downloaded') setMsg('小卡已下載，文字也複製好了，可以貼到 IG 或 Threads')
  }

  return (
    <div className="page">
      <PageHead kicker="MY GUARDIAN" title="你的好運守護原型" />
      <div className={'flip' + (reveal ? ' flipped' : '')} style={{ alignSelf: 'center' }}>
        <div className="flip-inner">
          <div className="face"><CardBack /></div>
          <div className="face front"><img src={card.img} alt={`神諭卡 ${card.roman} ${card.name}`} /></div>
        </div>
      </div>
      <section className="rise" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center', animationDelay: '.5s' }}>
        <div className="card-name"><span className="roman">{card.roman}</span><span className="zh">{card.name}</span></div>
        <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--gold-2)' }}>{A.line}</div>
        <div style={{ display: 'flex', gap: 8 }}>{A.values.map((v) => <span key={v} className="badge" style={{ fontSize: 13 }}>{v}</span>)}</div>
        <p style={{ margin: 0, fontSize: 14, lineHeight: 1.8, color: '#D9CBB0' }}>{A.desc}</p>
      </section>
      <section className="panel" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <div className="mini" style={{ width: 54, flexShrink: 0 }}><img src={subCard.img} alt="" /></div>
        <div style={{ fontSize: 13, lineHeight: 1.6 }}>
          <div style={{ color: 'var(--gold-2)', fontWeight: 700 }}>副守護：{subCard.roman} {subCard.name}</div>
          <div style={{ color: 'var(--muted)' }}>{ARCHETYPES[sub].line}</div>
        </div>
      </section>
      <button className="btn block" onClick={share}>分享我的守護小卡 ↗</button>
      {msg && <div style={{ fontSize: 13, color: 'var(--gold-2)', textAlign: 'center' }}>{msg}</div>}
      <div className="note" style={{ textAlign: 'center' }}>
        依據：5 題小測驗＋你在 if 教的 {actions} 次行動。<br />越常分享、集氣、點燈、行善，結果會越貼近真正的你，每次打開都會依最新紀錄更新。
      </div>
      <button onClick={() => setQuiz([])} style={{ background: 'none', border: 0, color: 'var(--soft)', fontSize: 13, height: 40 }}>重新做小測驗</button>
    </div>
  )
}
