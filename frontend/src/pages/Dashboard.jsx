import { useAuth } from '../store/auth'
import { ShieldCheck, Upload, ScanBarcode, FileBarChart2, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

const CARDS = [
  {
    icon: Upload, label: 'Bulk Upload', sub: 'Import CSV product data',
    to: '/upload', roles: ['admin'], color: 'accent',
  },
  {
    icon: ScanBarcode, label: 'Verify Product', sub: 'Scan & verify by WID',
    to: '/verify', roles: ['admin', 'operator'], color: 'green',
  },
  {
    icon: FileBarChart2, label: 'Reports', sub: 'Verification activity logs',
    to: '/report', roles: ['admin', 'qa_manager'], color: 'yellow',
  },
  {
    icon: Users, label: 'User Management', sub: 'Create & manage users',
    to: '/users', roles: ['admin'], color: 'accent',
  },
]

const colorMap = { accent: 'var(--accent)', green: 'var(--green)', yellow: 'var(--yellow)' }
const dimMap = { accent: 'var(--accent-dim)', green: 'var(--green-dim)', yellow: 'var(--yellow-dim)' }

const roleLabel = { admin: 'Administrator', operator: 'Warehouse Operator', qa_manager: 'QA Manager' }

export default function DashboardPage() {
  const { user } = useAuth()
  const visible = CARDS.filter(c => c.roles.includes(user?.role))

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.username}</h1>
          <p className="page-sub">{roleLabel[user?.role]} · VeriWare v1.0</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={16} color="var(--green)" />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--green)' }}>SYSTEM ONLINE</span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
        {visible.map(({ icon: Icon, label, sub, to, color }) => (
          <Link key={to} to={to} style={{ textDecoration: 'none' }}>
            <div className="card" style={{ transition: 'border-color 0.2s, transform 0.15s', cursor: 'pointer' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = colorMap[color]; e.currentTarget.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = ''; e.currentTarget.style.transform = '' }}
            >
              <div style={{ width: 40, height: 40, borderRadius: 8, background: dimMap[color], display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
                <Icon size={20} color={colorMap[color]} />
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15, color: 'var(--text)', marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 12, color: 'var(--text-2)' }}>{sub}</div>
            </div>
          </Link>
        ))}
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-3)', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10 }}>Your Access Level</div>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {visible.map(c => (
            <span key={c.to} style={{ background: 'var(--bg-3)', border: '1px solid var(--border-bright)', borderRadius: 4, padding: '4px 10px', fontSize: 12, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
              {c.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
