import { useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Nav from './components/Nav'
import MusicToggle from './components/MusicToggle'
import { ProfileProvider, setPending, useProfile } from './lib/profile'
import { isDemo } from './lib/supabase'
import { bumpVisit } from './lib/stats'
import Welcome from './pages/Welcome'
import Nickname from './pages/Nickname'
import Login from './pages/Login'
import Home from './pages/Home'
import Me from './pages/Me'
import Miracles from './pages/Miracles'
import Wishes from './pages/Wishes'
import Candles from './pages/Candles'
import Blessing from './pages/Blessing'
import Market from './pages/Market'
import Chat from './pages/Chat'
import Guardian from './pages/Guardian'
import { Privacy, Terms } from './pages/Legal'

// 一載入就算一次緣分（要在各頁讀統計之前）
bumpVisit()

function Loading() {
  return (
    <div className="app" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div className="logo" style={{ fontSize: 64, color: 'var(--gold-2)', animation: 'glow 1.6s infinite' }}>if</div>
    </div>
  )
}

function Shell() {
  const { ready, session, profile, needsProfile } = useProfile()
  if (!ready) return <Loading />
  if (needsProfile) return <Navigate to="/nickname" replace />
  if (isDemo ? !profile : !session || !profile) return <Navigate to="/welcome" replace />
  return (
    <div className="app">
      {profile?.banned && <div className="parch" style={{ margin: 12, fontSize: 13 }}>你的帳號因違反社群守則已被停權。</div>}
      <Outlet />
      <MusicToggle floating />
      <Nav />
    </div>
  )
}

/** 朋友傳來的邀請連結 ?invite=xxx，先記下來，入教後送雙方奉獻值 */
function useInviteParam() {
  useEffect(() => {
    const inv = new URLSearchParams(location.search).get('invite')
    if (inv) setPending({ invite: inv })
  }, [])
}

export default function App() {
  useInviteParam()
  return (
    <ProfileProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Routes>
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/nickname" element={<Nickname />} />
          <Route path="/login" element={<Login />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route element={<Shell />}>
            <Route index element={<Home />} />
            <Route path="me" element={<Me />} />
            <Route path="miracles" element={<Miracles />} />
            <Route path="wishes" element={<Wishes />} />
            <Route path="blessing" element={<Blessing />} />
            <Route path="candles" element={<Candles />} />
            <Route path="market" element={<Market />} />
            <Route path="chat/:id" element={<Chat />} />
            <Route path="guardian" element={<Guardian />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ProfileProvider>
  )
}
