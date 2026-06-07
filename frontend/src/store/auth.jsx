import { useState, createContext, useContext, useEffect } from 'react'
import { authApi } from '../api'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
  })

  const login = async (username, password) => {
    const { data } = await authApi.login({ username, password })
    localStorage.setItem('token', data.access_token)
    const me = { username: data.username, role: data.role }
    localStorage.setItem('user', JSON.stringify(me))
    setUser(me)
    return me
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  return <AuthCtx.Provider value={{ user, login, logout }}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
