import { useState, useRef } from 'react'
import { verifyApi } from '../api'
import { ScanBarcode, Camera, CheckCircle, AlertCircle, X, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

function isExpired(dateStr) {
  return new Date(dateStr) < new Date()
}

export default function VerifyPage() {
  const [wid, setWid] = useState('')
  const [image, setImage] = useState(null)
  const [preview, setPreview] = useState(null)
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const fileRef = useRef()
  const cameraRef = useRef()

  const handleImage = (file) => {
    setImage(file)
    setPreview(URL.createObjectURL(file))
  }

  const handleVerify = async () => {
    if (!wid.trim()) return toast.error('Enter a WID')
    setLoading(true); setResult(null); setError(null)
    try {
      const { data } = await verifyApi.verify(wid.trim(), image)
      setResult(data)
      toast.success('Product verified successfully')
    } catch (err) {
      const msg = err.response?.data?.detail || 'Verification failed'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const reset = () => { setWid(''); setImage(null); setPreview(null); setResult(null); setError(null) }

  const expired = result && isExpired(result.expiry_date)

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Verify Product</h1>
          <p className="page-sub">Enter WID or scan barcode · Optionally capture photo</p>
        </div>
      </div>

      <div className="card">
        <div className="card-title">Product Lookup</div>
        <div className="field" style={{ marginBottom: 16 }}>
          <label>Warehouse ID (WID)</label>
          <div className="row">
            <input
              type="text"
              placeholder="Scan or type WID…"
              value={wid}
              onChange={e => setWid(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleVerify()}
              autoFocus
              style={{ flex: 1 }}
            />
          </div>
        </div>

        <div className="field" style={{ marginBottom: 20 }}>
          <label>Product Photo (optional)</label>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current.click()}>
              <Camera size={14} /> Browse Photo
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => cameraRef.current.click()}>
              <Camera size={14} /> Take Photo
            </button>
            <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImage(e.target.files[0])} />
            <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={e => handleImage(e.target.files[0])} />
            {preview && (
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <img src={preview} className="img-preview" alt="preview" />
                <button onClick={() => { setImage(null); setPreview(null) }}
                  style={{ position: 'absolute', top: -6, right: -6, background: 'var(--red)', border: 'none', borderRadius: '50%', width: 16, height: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                  <X size={10} />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="row">
          <button className="btn btn-primary" onClick={handleVerify} disabled={loading || !wid.trim()}>
            {loading ? <><span className="spinner" /> Verifying…</> : <><ScanBarcode size={14} /> Verify</>}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={reset}><RefreshCw size={14} /> Reset</button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginTop: 16 }}>
          <AlertCircle size={16} />{error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 16 }}>
          <div className={`result-panel`} style={{ borderColor: expired ? 'rgba(255,61,87,0.3)' : 'rgba(0,224,122,0.2)' }}>
            <div className="result-header" style={{ background: expired ? 'var(--red-dim)' : 'var(--green-dim)', color: expired ? 'var(--red)' : 'var(--green)', borderColor: expired ? 'rgba(255,61,87,0.2)' : 'rgba(0,224,122,0.2)' }}>
              {expired ? <AlertCircle size={14} /> : <CheckCircle size={14} />}
              {expired ? 'PRODUCT EXPIRED' : 'PRODUCT VALID'}
              <span style={{ marginLeft: 'auto', color: 'var(--text-3)' }}>Logged at {format(new Date(result.verified_at), 'HH:mm:ss')}</span>
            </div>
            <div className="result-grid">
              <div className="result-item">
                <div className="result-key">WID</div>
                <div className="result-val">{result.wid_checked}</div>
              </div>
              <div className="result-item">
                <div className="result-key">EAN</div>
                <div className="result-val">{result.ean}</div>
              </div>
              <div className="result-item">
                <div className="result-key">Mfg Date</div>
                <div className="result-val">{format(new Date(result.manufacturing_date), 'dd MMM yyyy')}</div>
              </div>
              <div className="result-item" style={{ borderTop: '1px solid var(--border)' }}>
                <div className="result-key">Expiry Date</div>
                <div className="result-val" style={{ color: expired ? 'var(--red)' : 'inherit' }}>
                  {format(new Date(result.expiry_date), 'dd MMM yyyy')}
                </div>
              </div>
              <div className="result-item" style={{ borderTop: '1px solid var(--border)' }}>
                <div className="result-key">Verified By</div>
                <div className="result-val">{result.username}</div>
              </div>
              <div className="result-item" style={{ borderTop: '1px solid var(--border)' }}>
                <div className="result-key">Photo</div>
                <div className="result-val">
                  {result.image_path ? (
                    <a href={verifyApi.imageUrl(result.image_path)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', fontSize: 12 }}>View</a>
                  ) : <span style={{ color: 'var(--text-3)' }}>None</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
