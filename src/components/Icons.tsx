type P = { size?: number; color?: string; fill?: string }
const base = (size = 22, color = 'currentColor') => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 1.6, 'aria-hidden': true as const })

export const IconTemple = ({ size, color }: P) => <svg {...base(size, color)}><path d="M4 21V10a8 8 0 0 1 16 0v11M2 21h20M9 21v-6h6v6" /></svg>
export const IconSpark = ({ size, color }: P) => <svg {...base(size, color)}><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" /></svg>
export const IconMoon = ({ size, color }: P) => <svg {...base(size, color)}><path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z" /></svg>
export const IconCandle = ({ size, color }: P) => <svg {...base(size, color)}><path d="M12 3c1.5 2 3 3.5 3 5.5a3 3 0 0 1-6 0C9 6.5 10.5 5 12 3zM9 12h6v9H9z" /></svg>
export const IconSwap = ({ size, color }: P) => <svg {...base(size, color)}><path d="M4 8h15l-4-4M20 16H5l4 4" /></svg>
export const IconLock = ({ size, color }: P) => <svg {...base(size, color)}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
export const IconBack = ({ size, color }: P) => <svg {...base(size, color)}><path d="M15 5l-7 7 7 7" /></svg>
export const IconHeart = ({ size = 22, fill = '#E3C98E' }: P) => <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
export const IconDice = ({ size = 28, color = '#E3C98E' }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.5} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" />
    {[[8, 8], [16, 8], [12, 12], [8, 16], [16, 16]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill={color} />)}
  </svg>
)
