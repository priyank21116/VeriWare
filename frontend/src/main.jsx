import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#181c24',
            color: '#e8eaf0',
            border: '1px solid #2a3040',
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: '12px',
          },
          success: { iconTheme: { primary: '#00e07a', secondary: '#000' } },
          error: { iconTheme: { primary: '#ff3d57', secondary: '#000' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
