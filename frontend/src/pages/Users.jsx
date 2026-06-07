import { useState, useEffect } from 'react'
import { authApi } from '../api'
import { Users, UserPlus, Shield, CheckCircle, XCircle } from 'lucide-react'
import { format } from 'date-fns'
import { useAuth } from '../store/auth'
import toast from 'react-hot-toast'

const ROLES = [
  { value: 'admin', label: 'Admin', badge: 'badge-admin' },
  { value: 'operator', label: 'Operator', badge: 'badge-operator' },
  { value: 'qa_manager', label: 'QA Manager', badge: 'badge-qa' },
]

export default function UsersPage() {
  const { user: me } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ username: '', password: '', role: 'operator' })
  const [creating, setCreating] = useState(false)

  const loadUsers = async () => {
    try {
      const { data } = await authApi.listUsers()
      setUsers(data)
    } catch { toast.error('Failed to load users') }
    finally { setLoading(false) }
  }

  useEffect(() => { loadUsers() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.username || !form.password) return toast.error('Fill all fields')
    setCreating(true)
    try {
      await authApi.createUser(form)
      toast.success(`User "${form.username}" created`)
      setForm({ username: '', password: '', role: 'operator' })
      loadUsers()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Create failed')
    } finally { setCreating(false) }
  }

  const handleToggle = async (id) => {
    try {
      const { data } = await authApi.toggleUser(id)
      toast.success(data.message)
      loadUsers()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Action failed')
    }
  }

  const roleInfo = (role) => ROLES.find(r => r.value === role) || { label: role, badge: 'badge-admin' }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-sub">Create accounts · Assign roles · Manage access</p>
        </div>
      </div>

      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <UserPlus size={16} /> Create New User
        </div>
        <form onSubmit={handleCreate}>
          <div className="grid-3" style={{ marginBottom: 16 }}>
            <div className="field">
              <label>Username</label>
              <input type="text" placeholder="username" value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" placeholder="••••••••" value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
            </div>
            <div className="field">
              <label>Role</label>
              <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={creating}>
            {creating ? <><span className="spinner" /> Creating…</> : <><UserPlus size={14} /> Create User</>}
          </button>
        </form>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Users size={16} /> All Users ({users.length})
        </div>
        {loading ? (
          <div className="empty"><div className="spinner spinner-white" style={{ margin: '0 auto' }} /></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>#</th><th>Username</th><th>Role</th><th>Status</th><th>Created</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {users.map((u, i) => {
                  const ri = roleInfo(u.role)
                  return (
                    <tr key={u.id}>
                      <td style={{ color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{i + 1}</td>
                      <td className="td-mono" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 24, height: 24, borderRadius: '50%', background: 'var(--bg-3)', border: '1px solid var(--border-bright)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontFamily: 'var(--font-mono)', color: 'var(--text-2)', flexShrink: 0 }}>
                          {u.username.slice(0, 2).toUpperCase()}
                        </div>
                        {u.username}
                        {u.username === me?.username && <span style={{ fontSize: 10, color: 'var(--text-3)' }}>(you)</span>}
                      </td>
                      <td><span className={`badge ${ri.badge}`}>{ri.label}</span></td>
                      <td>
                        {u.is_active
                          ? <span className="badge badge-operator"><CheckCircle size={10} /> Active</span>
                          : <span className="badge badge-inactive"><XCircle size={10} /> Inactive</span>}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-2)' }}>
                        {format(new Date(u.created_at), 'dd MMM yyyy')}
                      </td>
                      <td>
                        {u.username !== me?.username && (
                          <button
                            className={`btn btn-sm ${u.is_active ? 'btn-danger' : 'btn-ghost'}`}
                            onClick={() => handleToggle(u.id)}
                          >
                            {u.is_active ? <><XCircle size={12} /> Deactivate</> : <><CheckCircle size={12} /> Activate</>}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 16, background: 'var(--bg-3)' }}>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          {ROLES.map(r => (
            <div key={r.value} style={{ flex: 1, minWidth: 160 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <Shield size={14} color="var(--text-2)" />
                <span className={`badge ${r.badge}`}>{r.label}</span>
              </div>
              <ul style={{ paddingLeft: 0, listStyle: 'none', fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                {r.value === 'admin' && ['Upload CSV', 'Verify products', 'View reports', 'Manage users'].map(p => <li key={p}>✓ {p}</li>)}
                {r.value === 'operator' && ['Verify products'].map(p => <li key={p}>✓ {p}</li>)}
                {r.value === 'qa_manager' && ['View reports'].map(p => <li key={p}>✓ {p}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
