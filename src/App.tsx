import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import Nav from './components/Nav'
import { ProfileProvider, useProfile } from './lib/profile'
import Welcome from './pages/Welcome'
import Nickname from './pages/Nickname'
import Home from './pages/Home'
import Me from './pages/Me'
import Soon from './pages/Soon'

function Shell() {
  const { profile } = useProfile()
  if (!profile) return <Navigate to="/welcome" replace />
  return (
    <div className="app">
      <Outlet />
      <Nav />
    </div>
  )
}

export default function App() {
  return (
    <ProfileProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/nickname" element={<Nickname />} />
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
