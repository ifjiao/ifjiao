import { useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Nav from './components/Nav'
import { ProfileProvider, setPending, useProfile } from './lib/profile'
import { isDemo } from './lib/supabase'
import Welcome from './pages/Welcome'
import Nickname from './pages/Nickname'
import Login from './pages/Login'
import Home from './pages/Home'
import Me from './pages/Me'
import Soon from './pages/Soon'

function Loading() {
  return (
    <div className="app" style={{ alignItems: 'center', justifyContent: 'center' }}>
      <div className="en" style={{ fontSize: 40, color: 'var(--gold-2)', animation: 'glow 1.6s infinite' }}>if</div>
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
      <BrowserRouter>
        <Routes>
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/nickname" element={<Nickname />} />
          <Route path="/login" element={<Login />} />
          <Route element={<Shell />}>
            <Route index element={<Home />} />
            <Route path="me" element={<Me />} />
            <Route path="miracles" element={<Soon kicker="WALL OF MIRACLES" title="奇蹟牆" sub="今天，你也被好運選中了嗎？" />} />
            <Route path="wishes" element={<Soon kicker="WISHING WELL" title="許願池" sub="只有你看得到的願望" />} />
            <Route path="candles" element={<Soon kicker="HALL OF CANDLES" title="燭光殿" sub="為某個願望點一盞燈" />} />
            <Route path="market" element={<Soon kicker="BARTER BAZAAR" title="以物易物市集" sub="不用錢，用你會的換你要的" />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ProfileProvider>
  )
}
