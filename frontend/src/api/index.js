import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  createUser: (data) => api.post('/auth/users', data),
  listUsers: () => api.get('/auth/users'),
  toggleUser: (id) => api.delete(`/auth/users/${id}`),
}

export const productsApi = {
  upload: (file, onProgress) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/products/upload', form, {
      onUploadProgress: (e) => onProgress && onProgress(Math.round((e.loaded * 100) / e.total)),
    })
  },
  lookup: (wid) => api.get(`/products/lookup/${encodeURIComponent(wid)}`),
}

export const verifyApi = {
  verify: (wid, image) => {
    const form = new FormData()
    form.append('wid', wid)
    if (image) form.append('image', image)
    return api.post('/verify/', form)
  },
  report: (start, end) => api.get('/verify/report', { params: { start, end } }),
  imageUrl: (filename) => `/api/verify/image/${filename}`,
}

export default api
