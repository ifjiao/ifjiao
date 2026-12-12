import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** 沒有設定 Supabase 時（本機預覽），網站會用瀏覽器暫存當示範模式 */
export const supabase = url && key ? createClient(url, key) : null
export const isDemo = !supabase

/** 網站根網址（含子路徑），例如 https://xxx.github.io/ifjiao/ */
export const SITE = `${location.origin}${import.meta.env.BASE_URL}`
