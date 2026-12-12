import { TITLES } from '../data/cards'

export const titleName = (lv?: number | null) => TITLES.find((t) => t.lv === lv)?.name ?? '初心信徒'

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return '剛剛'
  if (s < 3600) return `${Math.floor(s / 60)} 分鐘前`
  if (s < 86400) return `${Math.floor(s / 3600)} 小時前`
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} 天前`
  return new Date(iso).toLocaleDateString('zh-TW')
}

export function timeLeft(iso: string) {
  const s = (new Date(iso).getTime() - Date.now()) / 1000
  if (s <= 0) return '已結束'
  if (s < 3600) return `${Math.ceil(s / 60)} 分鐘`
  if (s < 86400) return `${Math.floor(s / 3600)} 小時 ${Math.floor((s % 3600) / 60)} 分`
  return `${Math.ceil(s / 86400)} 天`
}

export type Author = { nickname: string; title_lv: number } | null
