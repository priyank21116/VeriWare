import { useState } from 'react'
import { verifyApi } from '../api'
import { FileBarChart2, Download, Search, AlertCircle } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

function isExpired(dateStr) { return new Date(dateStr) < new Date() }

export default function ReportPage() {
  const today = format(new Date(), 'yyyy-MM-dd')
  const monthAgo = format(new Date(Date.now() - 30 * 86400000), 'yyyy-MM-dd')

  const [start, setStart] = useState(monthAgo)
  const [end, setEnd] = useState(today)
  const [loading, setLoading] = useState(false)
  const [logs, setLogs] = useState(null)

  const fetchReport = async () => {
    if (!start || !end) return toast.error('Select both dates')
    setLoading(true)
    try {
      const { data } = await verifyApi.report(start, end)
      setLogs(data)
      if (!data.length) toast('No verification events in this range', { icon: '📭' })
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load report')
    } finally {
      setLoading(false)
    }
  }

  const downloadCSV = () => {
    if (!logs?.length) return
    const header = 'ID,WID,EAN,Mfg Date,Expiry Date,Verified By,Verified At,Photo'
    const rows = logs.map(l => [
      l.id, l.wid_checked, l.ean,
      l.manufacturing_date, l.expiry_date,
      l.username, l.verified_at,
      l.image_path || '',
    ].join(','))
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `report_${start}_${end}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Verification Report</h1>
          <p className="page-sub">Audit all product verification events by date range</p>
        </div>
        {logs?.length > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={downloadCSV}>
            <Download size={14} /> Export CSV
          </button>
        )}
      </div>

      <div className="card">
        <div className="date-row">
          <div className="field">
            <label>Start Date</label>
            <input type="date" value={start} onChange={e => setStart(e.target.value)} />
          </div>
          <div className="field">
            <label>End Date</label>
            <input type="date" value={end} onChange={e => setEnd(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={fetchReport} disabled={loading}>
            {loading ? <span className="spinner" /> : <Search size={14} />}
            {loading ? 'Loading…' : 'Generate'}
          </button>
        </div>
      </div>

      {logs && (
        <div style={{ marginTop: 16 }}>
          {logs.length > 0 ? (
            <>
              <div className="grid-3" style={{ marginBottom: 16 }}>
                <div className="stat-card">
                  <div className="stat-label">Total Events</div>
                  <div className="stat-value accent">{logs.length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Expired Products</div>
                  <div className="stat-value red">{logs.filter(l => isExpired(l.expiry_date)).length}</div>
                </div>
                <div className="stat-card">
                  <div className="stat-label">Unique Operators</div>
                  <div className="stat-value green">{new Set(logs.map(l => l.username)).size}</div>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>WID</th>
                      <th>EAN</th>
                      <th>Mfg Date</th>
                      <th>Expiry Date</th>
                      <th>Verified By</th>
                      <th>Timestamp</th>
                      <th>Photo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((log, i) => {
                      const exp = isExpired(log.expiry_date)
                      return (
                        <tr key={log.id}>
                          <td style={{ color: 'var(--text-3)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{i + 1}</td>
                          <td className="td-mono">{log.wid_checked}</td>
                          <td className="td-mono" style={{ color: 'var(--text-2)' }}>{log.ean}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{format(new Date(log.manufacturing_date), 'dd MMM yyyy')}</td>
                          <td>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: exp ? 'var(--red)' : 'var(--green)' }}>
                              {exp && <AlertCircle size={11} style={{ display: 'inline', marginRight: 4 }} />}
                              {format(new Date(log.expiry_date), 'dd MMM yyyy')}
                            </span>
                          </td>
                          <td style={{ fontSize: 12 }}>{log.username}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-2)' }}>
                            {format(new Date(log.verified_at), 'dd MMM HH:mm')}
                          </td>
                          <td>
                            {log.image_path ? (
                              <a href={verifyApi.imageUrl(log.image_path)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>View</a>
                            ) : <span style={{ color: 'var(--text-3)', fontSize: 11 }}>—</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="card">
              <div className="empty">
                <div className="empty-icon"><FileBarChart2 size={32} color="var(--text-3)" /></div>
                <div className="empty-text">No verification events found in selected range</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
