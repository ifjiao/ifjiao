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
}

/** 全站統計，只有數字。示範模式回傳 null（不顯示假數字）。 */
export function useStats() {
  const [s, setS] = useState<Stats | null>(null)
  useEffect(() => {
    if (!supabase) return
    supabase.rpc('site_stats').then(({ data }) => { if (data) setS(data as Stats) })
  }, [])
  return s
}
