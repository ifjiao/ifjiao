import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

// 先把教名、頭銜、今日抽卡記在瀏覽器裡；接上 Supabase 後會同步到帳號。
export type Profile = {
  nickname: string
  titleLv: number
  points: number
  unlocked: number[]
  lastDraw?: { date: string; cardId: number }
}

const KEY = 'ifjiao.profile.v1'

function read(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Profile) : null
  } catch {
    return null
  }
}
function write(p: Profile | null) {
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p))
    else localStorage.removeItem(KEY)
  } catch { /* 無痕模式等情況，忽略 */ }
}

/** 台北時間的今天 YYYY-MM-DD */
export function todayTaipei() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date())
}

type Ctx = { profile: Profile | null; setProfile: (p: Profile | null) => void; update: (patch: Partial<Profile>) => void }
const ProfileCtx = createContext<Ctx>(null!)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setP] = useState<Profile | null>(() => read())
  useEffect(() => write(profile), [profile])
  const value: Ctx = {
    profile,
    setProfile: setP,
    update: (patch) => setP((p) => (p ? { ...p, ...patch } : p)),
  }
  return <ProfileCtx.Provider value={value}>{children}</ProfileCtx.Provider>
}

export const useProfile = () => useContext(ProfileCtx)

const ADJ = ['不帶傘的', '命帶車位的', '發票中獎的', '剛好趕上捷運的', '被月光照到的', '撿到零錢的', '早餐多一顆蛋的', '晴天的', '準時下班的', '抽到好籤的']
const NOUN = ['小狐狸', '貓頭鷹', '白鹿', '小星星', '蘑菇', '水母', '小麻雀', '藍鯨', '海獺', '百合']
export const randomNickname = () =>
  ADJ[Math.floor(Math.random() * ADJ.length)] + NOUN[Math.floor(Math.random() * NOUN.length)]
