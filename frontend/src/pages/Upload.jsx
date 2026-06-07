import { useState, useRef } from 'react'
import { productsApi } from '../api'
import { Upload, FileText, CheckCircle, AlertCircle, X } from 'lucide-react'
import toast from 'react-hot-toast'

export default function UploadPage() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState(null)
  const [dragover, setDragover] = useState(false)
  const inputRef = useRef()

  const handleFile = (f) => {
    if (!f?.name.endsWith('.csv')) return toast.error('Only CSV files accepted')
    setFile(f); setResult(null)
  }

  const handleDrop = (e) => {
    e.preventDefault(); setDragover(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleUpload = async () => {
    if (!file) return toast.error('Select a CSV file first')
    setLoading(true); setProgress(0); setResult(null)
    try {
      const { data } = await productsApi.upload(file, setProgress)
      setResult(data)
      toast.success(`Imported ${data.inserted.toLocaleString()} records`)
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Upload failed')
    } finally {
      setLoading(false); setProgress(0)
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Bulk Upload</h1>
          <p className="page-sub">Import product data from CSV — handles millions of records</p>
        </div>
      </div>

      <div className="card">
        <div className="card-title">CSV File</div>
        <div
          className={`upload-zone${dragover ? ' dragover' : ''}`}
          onClick={() => inputRef.current.click()}
          onDragOver={(e) => { e.preventDefault(); setDragover(true) }}
          onDragLeave={() => setDragover(false)}
          onDrop={handleDrop}
        >
          <input ref={inputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={e => handleFile(e.target.files[0])} />
          <div className="upload-icon"><Upload size={32} /></div>
          {file ? (
            <>
              <div className="upload-text" style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}>
                <FileText size={14} style={{ display: 'inline', marginRight: 6 }} />{file.name}
              </div>
              <div className="upload-hint">{(file.size / 1024 / 1024).toFixed(2)} MB · Click to change</div>
            </>
          ) : (
            <>
              <div className="upload-text">Drop CSV here or click to browse</div>
              <div className="upload-hint">Columns: WID · EAN · Manufacturing_Date · Expiry_Date</div>
            </>
          )}
        </div>

        {file && (
          <div style={{ marginTop: 16 }}>
            {loading && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--text-3)', marginBottom: 6 }}>
                  <span>Uploading…</span><span>{progress}%</span>
                </div>
                <div className="progress-wrap">
                  <div className="progress-bar" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
            <div className="row">
              <button className="btn btn-primary" onClick={handleUpload} disabled={loading}>
                {loading ? <><span className="spinner" /> Processing…</> : <><Upload size={14} /> Upload & Import</>}
              </button>
              {!loading && (
                <button className="btn btn-ghost btn-sm" onClick={() => { setFile(null); setResult(null) }}>
                  <X size={14} /> Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {result && (
        <div className="card" style={{ marginTop: 16 }}>
          <div className="card-title">Import Result</div>
          <div className="grid-3" style={{ marginBottom: 16 }}>
            <div className="stat-card">
              <div className="stat-label">Total Rows</div>
              <div className="stat-value accent">{result.total_rows.toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Inserted</div>
              <div className="stat-value green">{result.inserted.toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Skipped (Dupe)</div>
              <div className="stat-value yellow">{result.skipped_duplicates.toLocaleString()}</div>
            </div>
          </div>
          {result.errors > 0 && (
            <div className="alert alert-error">
              <AlertCircle size={16} />{result.errors} rows had errors and were skipped.
            </div>
          )}
          {result.errors === 0 && (
            <div className="alert alert-success">
              <CheckCircle size={16} />Import completed successfully with no errors.
            </div>
          )}
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-title">Expected CSV Format</div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Column</th><th>Type</th><th>Example</th><th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['WID', 'String', 'WH-000123', 'Unique per physical item'],
                ['EAN', 'String', '5901234123457', 'Product barcode ID'],
                ['Manufacturing_Date', 'Date', '2024-01-15', 'YYYY-MM-DD or DD/MM/YYYY'],
                ['Expiry_Date', 'Date', '2026-01-15', 'YYYY-MM-DD or DD/MM/YYYY'],
              ].map(([col, type, ex, notes]) => (
                <tr key={col}>
                  <td className="td-mono">{col}</td>
                  <td><span className="badge badge-admin">{type}</span></td>
                  <td className="td-mono" style={{ color: 'var(--text-3)' }}>{ex}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-2)' }}>{notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
