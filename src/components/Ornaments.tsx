// 慕夏風藤蔓花環與花朵分隔線
const W = 300, H = 58
const P0 = [14, H - 6], P1 = [W / 2, -14], P2 = [W - 14, H - 6]
function q(t: number) {
  const x = (1 - t) ** 2 * P0[0] + 2 * (1 - t) * t * P1[0] + t * t * P2[0]
  const y = (1 - t) ** 2 * P0[1] + 2 * (1 - t) * t * P1[1] + t * t * P2[1]
  const dx = 2 * (1 - t) * (P1[0] - P0[0]) + 2 * t * (P2[0] - P1[0])
  const dy = 2 * (1 - t) * (P1[1] - P0[1]) + 2 * t * (P2[1] - P1[1])
  return { x, y, a: (Math.atan2(dy, dx) * 180) / Math.PI }
}
const leaves = Array.from({ length: 23 }, (_, k) => k + 1)
  .filter((i) => { const t = i / 24; return !(Math.abs(t - 0.5) < 0.07 || Math.abs(t - 0.22) < 0.03 || Math.abs(t - 0.78) < 0.03) })
  .map((i) => ({ ...q(i / 24), side: i % 2 ? -1 : 1 }))
const flowers = [[0.5, 6.5, '#D9A3A8'], [0.22, 4.2, '#C98E95'], [0.78, 4.2, '#C98E95']] as const

function Flower({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  return (
    <g>
      {[0, 1, 2, 3, 4].map((k) => {
        const a = ((k * 72 - 90) * Math.PI) / 180
        return <circle key={k} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={r * 0.75} fill={c} />
      })}
      <circle cx={x} cy={y} r={r * 0.55} fill="#E3C98E" />
    </g>
  )
}

export function Garland() {
  return (
    <svg className="garland" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={`M${P0[0]} ${P0[1]}Q${P1[0]} ${P1[1]} ${P2[0]} ${P2[1]}`} stroke="#8FA58B" strokeWidth="1.4" fill="none" />
      {leaves.map((l, i) => (
        <ellipse key={i} cx={l.x} cy={l.y} rx="6" ry="2.4" fill="#8FA58B"
          transform={`rotate(${l.a + l.side * 38} ${l.x} ${l.y}) translate(0 ${l.side * 4})`} />
      ))}
      {flowers.map(([t, r, c], i) => { const p = q(t); return <Flower key={i} x={p.x} y={p.y} r={r} c={c} /> })}
    </svg>
  )
}

export function Divider() {
  return (
    <div className="divider" aria-hidden="true">
      <span />
      <svg width="14" height="14" viewBox="0 0 14 14">
        <circle cx="7" cy="3.5" r="2.4" fill="#D9A3A8" /><circle cx="10.5" cy="7" r="2.4" fill="#D9A3A8" />
        <circle cx="7" cy="10.5" r="2.4" fill="#D9A3A8" /><circle cx="3.5" cy="7" r="2.4" fill="#D9A3A8" />
        <circle cx="7" cy="7" r="1.8" fill="#E3C98E" />
      </svg>
      <span />
    </div>
  )
}

export function PageHead({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <header className="head">
      <div className="kicker">✦ {kicker} ✦</div>
      <h1>{title}</h1>
      <Divider />
      {sub && <div className="sub" style={{ marginTop: 6 }}>{sub}</div>}
    </header>
  )
}

export function CardBack({ shaking }: { shaking?: boolean }) {
  return (
    <div className={'card-back' + (shaking ? ' shake' : '')}>
      <div>
        <svg width="150" height="150" viewBox="0 0 150 150" fill="none" stroke="#C9A35C" strokeWidth="1" aria-hidden="true"
          style={{ position: 'absolute', animation: 'spin 40s linear infinite' }}>
          <circle cx="75" cy="75" r="72" /><circle cx="75" cy="75" r="62" strokeDasharray="2 5" />
          <path d="M75 3v12M75 135v12M3 75h12M135 75h12M24 24l8 8M118 118l8 8M24 126l8-8M118 32l8-8" />
        </svg>
        <span className="if">if</span>
        <span className="en" style={{ fontSize: 9, letterSpacing: 4, color: '#C9A35C' }}>ORACLE</span>
      </div>
    </div>
  )
}
