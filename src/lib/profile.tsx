import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { rand } from '../data/cards'
import { supabase } from './supabase'

export type Profile = {
  id?: string
  nickname: string
  titleLv: number
  points: number
  devotionCards: number
  freeCardWeek?: string | null
  mutedUntil?: string | null
  banned?: boolean
  unlocked: number[]
  lastDraw?: { date: string; cardId: number }
}

const KEY = 'ifjiao.profile.v1'
const PENDING = 'ifjiao.pending'

function readLocal<T>(k: string): T | null {
  try { const raw = localStorage.getItem(k); return raw ? (JSON.parse(raw) as T) : null } catch { return null }
}
function writeLocal(k: string, v: unknown) {
  try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)) } catch { /* 忽略 */ }
}

/** 台北時間的今天 YYYY-MM-DD */
export function todayTaipei() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date())
}

/** 入教前先暫存教名與頭銜，登入回來後建立帳號資料 */
export type Pending = { nickname: string; titleLv: number; invite?: string; newsletter?: boolean }
export const setPending = (p: Partial<Pending>) => writeLocal(PENDING, { ...readLocal<Pending>(PENDING), ...p })
export const getPending = () => readLocal<Pending>(PENDING)

type Ctx = {
  ready: boolean
  session: Session | null
  profile: Profile | null
  /** 已登入但還沒建立教名 */
  needsProfile: boolean
  createProfile: (nickname: string, titleLv: number) => Promise<string | null>
  update: (patch: Partial<Profile>) => Promise<void>
  reload: () => Promise<void>
  signOut: () => Promise<void>
}
const ProfileCtx = createContext<Ctx>(null!)

async function fetchProfile(uid: string): Promise<Profile | null> {
  const sb = supabase!
  const [{ data: p }, { data: cards }, { data: draw }] = await Promise.all([
    sb.from('profiles').select('*').eq('id', uid).maybeSingle(),
    sb.from('unlocked_cards').select('card_id').eq('user_id', uid),
    sb.from('draws').select('card_id, day').eq('user_id', uid).eq('day', todayTaipei()).maybeSingle(),
  ])
  if (!p) return null
  return {
    id: p.id, nickname: p.nickname, titleLv: p.title_lv, points: p.points, devotionCards: p.devotion_cards,
    freeCardWeek: p.free_card_week, mutedUntil: p.muted_until, banned: p.banned,
    unlocked: (cards ?? []).map((c) => c.card_id),
    lastDraw: draw ? { date: draw.day, cardId: draw.card_id } : undefined,
  }
}

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(() => (supabase ? null : readLocal<Profile>(KEY)))

  const load = useCallback(async (s: Session | null) => {
    setSession(s)
    if (!supabase) { setReady(true); return }
    if (!s) { setProfile(null); setReady(true); return }
    await supabase.rpc('refresh_unlocks')
    setProfile(await fetchProfile(s.user.id))
    setReady(true)
  }, [])

  useEffect(() => {
    if (!supabase) { setReady(true); return }
    supabase.auth.getSession().then(({ data }) => load(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { load(s) })
    return () => sub.subscription.unsubscribe()
  }, [load])

  useEffect(() => { if (!supabase) writeLocal(KEY, profile) }, [profile])

  const createProfile: Ctx['createProfile'] = async (nickname, titleLv) => {
    if (!supabase) {
      setProfile({ nickname, titleLv, points: 0, devotionCards: 0, unlocked: [1] })
      return null
    }
    const uid = session?.user.id
    if (!uid) return '請先登入'
    const { error } = await supabase.from('profiles').insert({ id: uid, nickname, title_lv: titleLv })
    if (error) return '教名儲存失敗，請再試一次'
    const pend = getPending()
    if (pend?.invite) await supabase.rpc('claim_invite', { inviter: pend.invite })
    if (pend?.newsletter) await supabase.rpc('set_newsletter', { p_on: true, p_source: 'join' })
    writeLocal(PENDING, null)
    await load(session)
    return null
  }

  const update: Ctx['update'] = async (patch) => {
    if (!supabase) { setProfile((p) => (p ? { ...p, ...patch } : p)); return }
    if (!profile?.id) return
    const row: Record<string, unknown> = {}
    if (patch.nickname !== undefined) row.nickname = patch.nickname
    if (patch.titleLv !== undefined) row.title_lv = patch.titleLv
    if (Object.keys(row).length) await supabase.from('profiles').update(row).eq('id', profile.id)
    if (patch.lastDraw) await supabase.from('draws').insert({ user_id: profile.id, day: patch.lastDraw.date, card_id: patch.lastDraw.cardId })
    setProfile((p) => (p ? { ...p, ...patch } : p))
  }

  const value: Ctx = {
    ready, session, profile,
    needsProfile: !!supabase && !!session && !profile,
    createProfile, update,
    reload: () => load(session),
    signOut: async () => { if (supabase) await supabase.auth.signOut(); else setProfile(null) },
  }
  return <ProfileCtx.Provider value={value}>{children}</ProfileCtx.Provider>
}

export const useProfile = () => useContext(ProfileCtx)

/** 現在能不能發言（沒被水桶） */
export function canSpeak(p: Profile | null) {
  if (!p || p.banned) return false
  return !p.mutedUntil || new Date(p.mutedUntil) < new Date()
}

const ADJ = [
  '不帶傘的', '命帶車位的', '發票中獎的', '剛好趕上捷運的', '被月光照到的', '撿到零錢的', '早餐多一顆蛋的', '晴天的', '準時下班的', '抽到好籤的',
  '紅燈都變綠燈的', '外送提早到的', '手搖飲半糖的', '買一送一的', '排隊排第一的', '不用加班的', '被貓選中的', '下雨剛好到家的', '公車剛好來的', '睡到自然醒的',
  '找到停車格的', '小籠包多一顆的', '咖啡續杯的', '彩虹看見的', '整點報時的', '剛好有零錢的', '沒踩到水坑的', '電量百分百的', '冷氣剛好涼的', '收到紅包的',
  '午餐沒踩雷的', '流星許願的', '被陽光親到的', '超商集點滿的', '鹹酥雞加辣的', '颱風假的', '幸運草口袋的', '夜市套圈圈的', '週五晚上的', '剛發薪的',
]
const NOUN = [
  '小狐狸', '貓頭鷹', '白鹿', '小星星', '蘑菇', '水母', '小麻雀', '藍鯨', '海獺', '百合',
  '石虎', '台灣黑熊', '藍鵲', '柴犬', '橘貓', '水豚', '刺蝟', '小企鵝', '綿羊', '兔兔',
  '月亮', '雲朵', '彩虹', '流星', '燭火', '向日葵', '玉蘭花', '珍奶', '鳳梨酥', '小籠包',
  '魔法師', '旅人', '占星師', '守護者', '小精靈', '吟遊詩人', '小天使', '燈籠', '幸運貓', '紙飛機',
]
let lastNick = ''
export const randomNickname = (): string => {
  const pick = (arr: string[]) => arr[Math.floor(rand() * arr.length)]
  let n = ''
  do { n = pick(ADJ) + pick(NOUN) } while (n === lastNick || n.length > 10)
  lastNick = n
  return n
}
