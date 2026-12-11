// Owner: Navjot
// Task: App routing by role (step 1.8). Login -> student / staff / admin pages.
// Status: done (step 1.8)
//
// Routes:
//   /login      Login page (signed-in users are sent to their own home page)
//   /student    student pages   (role: student only)
//   /staff      staff pages     (role: staff only)
//   /admin      admin pages     (role: admin only)
//   anything else -> "/" which sends you to /login or your home page
//
// The pages below are placeholders. When a teammate finishes a real page, import it
// at the top and replace the matching placeholder in <Routes>. Nothing else changes.

import { useState } from 'react'
import { Routes, Route, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { ROLES } from './services/api'
import Login from './pages/Login'
import Navbar from './components/common/Navbar'
import Loader from './components/common/Loader'
import Button from './components/common/Button'
import StudentHome from './pages/StudentHome.jsx'
import ComplaintForm from './components/student/ComplaintForm.jsx'
import ComplaintsInbox from './components/staff/ComplaintsInbox.jsx'
import MenuEditor from './components/admin/MenuEditor.jsx'
import StaffDashboard  from './pages/StaffDashboard.jsx'

const HOME = {
  [ROLES.STUDENT]: '/student',
  [ROLES.STAFF]: '/staff',
  [ROLES.ADMIN]: '/admin',
}

const NAV_LINKS = {
  [ROLES.STUDENT]: [{ key: '/student', label: 'Home' }, { key: '/student/complaints', label: 'Complaints' }],
  [ROLES.STAFF]: [{ key: '/staff', label: 'Packing List' }, { key: '/staff/complaints', label: 'Complaints' }],
  [ROLES.ADMIN]: [
    { key: '/admin', label: 'Dashboard' },
    { key: '/admin/menu', label: 'Menu' },
    { key: '/admin/complaints', label: 'Complaints' },
  ],
}

// ---- Placeholder pages (replace when the real page is ready) ----
function Placeholder({ title, owner }) {
  return (
    <div style={{ padding: 24 }}>
      <h2 style={{ marginTop: 0 }}>{title}</h2>
      <p style={{ color: '#64748b' }}>Coming soon. This page is being built by {owner}.</p>
    </div>
  )
}
const AdminHomePage = () => <Placeholder title="Admin Dashboard" owner="Navjot" />

// ---- Shared layout: Navbar on top, page below ----
function Layout() {
  const { profile, role, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <Navbar
        title="Delicious Bite"
        user={{ name: profile?.name || 'User', role }}
        links={NAV_LINKS[role] || []}
        activeKey={pathname}
        onNavigate={(path) => navigate(path)}
        onLogout={logout}
      />
      <Outlet />
    </div>
  )
}

// ---- Only lets one role in; everyone else is redirected ----
function RequireRole({ allow }) {
  const { status, role } = useAuth()
  if (status !== 'ready') return <Navigate to="/login" replace />
  if (role !== allow) return <Navigate to={HOME[role] || '/login'} replace />
  return <Layout />
}

function LoginRoute() {
  const { status, role, login } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (status === 'ready') return <Navigate to={HOME[role] || '/login'} replace />

  async function handleLogin({ id, password, role: chosenRole }) {
    setBusy(true)
    setError('')
    try {
      await login(id, password, chosenRole)
      // on success status becomes 'ready' and this route redirects by itself
    } catch (e) {
      setError(e?.message || 'Could not sign in. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <Login onLogin={handleLogin} loading={busy} error={error} />
}

function Problem({ message }) {
  const { logout } = useAuth()
  return (
    <div style={{ padding: 32, maxWidth: 420, margin: '10vh auto', textAlign: 'center' }}>
      <p>{message}</p>
      <Button onClick={logout}>Sign out</Button>
    </div>
  )
}

export default function App() {
  const { status, role } = useAuth()

  if (status === 'loading') return <Loader fullScreen label="Checking sign-in..." />
  if (status === 'noProfile') {
    return <Problem message="Your account has no profile yet. Please ask the admin to set it up." />
  }
  if (status === 'error') {
    return <Problem message="Could not load your profile. Check your internet and try again." />
  }

  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />

      <Route element={<RequireRole allow={ROLES.STUDENT} />}>
        <Route path="/student/complaints" element={<ComplaintForm />} />
        <Route path="/student/*" element={<StudentHome />} />
      </Route>
      <Route element={<RequireRole allow={ROLES.STAFF} />}>
        <Route path="/staff/complaints" element={<ComplaintsInbox />} />
        <Route path="/staff/*" element={<StaffDashboard />} />
      </Route>
      <Route element={<RequireRole allow={ROLES.ADMIN} />}>
        <Route path="/admin/menu" element={<MenuEditor />} />
        <Route path="/admin/complaints" element={<ComplaintsInbox />} />
        <Route path="/admin/*" element={<AdminHomePage />} />
      </Route>

      <Route path="*" element={<Navigate to={status === 'ready' ? HOME[role] : '/login'} replace />} />
    </Routes>
  )
}