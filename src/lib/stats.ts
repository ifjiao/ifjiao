import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export type Stats = {
  miracles_today: number
  wishes_fulfilled_month: number
  thanks_month: number
  candles_lit: number
  good_deeds: number
  donated: number
  members: number
  visits?: number
}

/** 全站統計，只有數字。示範模式回傳 null（不顯示假數字）。 */
export function useStats() {
  const [s, setS] = useState<Stats | null>(null)
  useEffect(() => {
    if (!supabase) return
    visitDone.then(() => supabase!.rpc('site_stats')).then(({ data }) => { if (data) setS(data as Stats) })
  }, [])
  return s
}

/** 每個瀏覽器每次造訪只算一次緣分 */
let bumped = false
let visitDone: Promise<unknown> = Promise.resolve()
export function bumpVisit() {
  if (!supabase || bumped) return
  bumped = true
  try { if (sessionStorage.getItem('if_visit')) return; sessionStorage.setItem('if_visit', '1') } catch { /* 無痕模式 */ }
  visitDone = Promise.resolve(supabase.rpc('bump_visit')).catch(() => {})
}
