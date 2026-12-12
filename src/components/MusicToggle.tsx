import { useEffect, useState } from 'react'
import { isMusicOn, onMusic, startMusic, stopMusic } from '../lib/music'

/** 配樂開關：小圓鈕。floating = 固定在畫面右下（神殿內頁用） */
export default function MusicToggle({ floating = false }: { floating?: boolean }) {
  const [on, setOn] = useState(isMusicOn())
  useEffect(() => onMusic(setOn), [])
  const pos: React.CSSProperties = floating
    ? { position: 'fixed', right: 'max(14px, calc(50vw - 216px))', bottom: 92, zIndex: 30 }
    : {}
  return (
    <button
      onClick={() => (on ? stopMusic() : startMusic())}
      aria-label={on ? '關閉配樂' : '開啟配樂'}
      aria-pressed={on}
      style={{
        ...pos, height: 36, minWidth: 36, padding: floating ? 0 : '0 12px', borderRadius: 18,
        border: '1px solid var(--gold)', background: on ? '#2E2450' : 'rgba(20,14,40,.8)',
        color: 'var(--gold-2)', fontSize: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
      }}>
      <span style={{ display: 'inline-block', animation: on ? 'glow 2.4s infinite' : 'none', opacity: on ? 1 : 0.55 }}>♪</span>
      {!floating && <span>{on ? '配樂開' : '開啟配樂'}</span>}
    </button>
  )
}
