import { NavLink } from 'react-router-dom'
import { IconCandle, IconMoon, IconSpark, IconSwap, IconTemple } from './Icons'

const items = [
  { to: '/', label: '神殿', Icon: IconTemple },
  { to: '/miracles', label: '奇蹟', Icon: IconSpark },
  { to: '/wishes', label: '許願', Icon: IconMoon },
  { to: '/candles', label: '點燈', Icon: IconCandle },
  { to: '/market', label: '市集', Icon: IconSwap },
]

export default function Nav() {
  return (
    <nav className="nav" aria-label="主選單">
      {items.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Icon />{label}
        </NavLink>
      ))}
    </nav>
  )
}
