import type { ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Community } from './pages/Community'
import { EditProfile } from './pages/EditProfile'
import { ExchangeDetail } from './pages/ExchangeDetail'
import { Exchanges } from './pages/Exchanges'
import { Join } from './pages/Join'
import { Landing } from './pages/Landing'
import { Market } from './pages/Market'
import { Matches } from './pages/Matches'
import { StudentProfile } from './pages/StudentProfile'
import { ButtonLink, Empty } from './ui/kit'
import { Layout } from './ui/Layout'
import { useApp } from './ui/useApp'

/** Pages that need a signed-in student. `key` restarts the page when the demo student changes. */
function Private({ children }: { children: ReactNode }) {
  const { me } = useApp()
  const { pathname } = useLocation()
  return me ? <div key={me.id}>{children}</div> : <Navigate to="/join" state={{ from: pathname }} replace />
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="join" element={<Join />} />
        <Route path="market" element={<Market />} />
        <Route path="students/:id" element={<StudentProfile />} />
        <Route path="community" element={<Community />} />
        <Route path="matches" element={<Private><Matches /></Private>} />
        <Route path="exchanges" element={<Private><Exchanges /></Private>} />
        <Route path="exchanges/:id" element={<Private><ExchangeDetail /></Private>} />
        <Route path="profile" element={<Private><EditProfile /></Private>} />
        <Route path="*" element={<Empty title="Page not found" action={<ButtonLink to="/market">Go to the marketplace</ButtonLink>}>That address does not lead anywhere.</Empty>} />
      </Route>
    </Routes>
  )
}
