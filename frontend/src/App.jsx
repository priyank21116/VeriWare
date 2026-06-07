import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './store/auth'
import Layout from './components/Layout'
import LoginPage from './pages/Login'
import DashboardPage from './pages/Dashboard'
import UploadPage from './pages/Upload'
import VerifyPage from './pages/Verify'
import ReportPage from './pages/Report'
import UsersPage from './pages/Users'

function Guard({ roles, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={<Guard><Layout /></Guard>}>
        <Route index element={<DashboardPage />} />
        <Route path="upload" element={<Guard roles={['admin']}><UploadPage /></Guard>} />
        <Route path="verify" element={<Guard roles={['admin', 'operator']}><VerifyPage /></Guard>} />
        <Route path="report" element={<Guard roles={['admin', 'qa_manager']}><ReportPage /></Guard>} />
        <Route path="users" element={<Guard roles={['admin']}><UsersPage /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return <AuthProvider><AppRoutes /></AuthProvider>
}
