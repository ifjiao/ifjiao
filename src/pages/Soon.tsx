import { PageHead } from '../components/Ornaments'

export default function Soon({ kicker, title, sub }: { kicker: string; title: string; sub: string }) {
  return (
    <div className="page">
      <PageHead kicker={kicker} title={title} sub={sub} />
      <div className="panel" style={{ alignItems: 'center', textAlign: 'center', padding: 28 }}>
        <div className="en" style={{ fontSize: 32, color: 'var(--gold-2)' }}>if</div>
        <div style={{ fontSize: 15 }}>神殿還在蓋，這一區即將開放</div>
      </div>
    </div>
  )
}
