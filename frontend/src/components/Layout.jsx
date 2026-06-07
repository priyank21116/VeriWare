import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/auth'
import { LayoutDashboard, Upload, ScanBarcode, FileBarChart2, Users, LogOut } from 'lucide-react'

const roleLabel = { admin: 'Admin', operator: 'Operator', qa_manager: 'QA Manager' }

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'operator', 'qa_manager'], end: true },
  { to: '/upload', label: 'Bulk Upload', icon: Upload, roles: ['admin'] },
  { to: '/verify', label: 'Verify Product', icon: ScanBarcode, roles: ['admin', 'operator'] },
  { to: '/report', label: 'Reports', icon: FileBarChart2, roles: ['admin', 'qa_manager'] },
  { to: '/users', label: 'User Management', icon: Users, roles: ['admin'] },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => { logout(); navigate('/login') }
  const initials = user?.username?.slice(0, 2).toUpperCase() || '??'
  const visibleNav = NAV.filter(n => n.roles.includes(user?.role))

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="wordmark">VeriWare</div>
          <div className="tagline">Verification System</div>
        </div>
        <nav className="sidebar-nav">
          <div className="nav-section-label">Navigation</div>
          {visibleNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user?.username}</div>
              <div className="user-role">{roleLabel[user?.role] || user?.role}</div>
            </div>
            <button className="logout-btn" onClick={handleLogout} title="Logout">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  )
}
