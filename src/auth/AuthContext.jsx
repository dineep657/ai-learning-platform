// src/auth/AuthContext.jsx — JWT auth context using custom PostgreSQL backend
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'

const API = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001'

const AuthContext = createContext(null)

function getToken() { return localStorage.getItem('auth_token') }
function setToken(t) { localStorage.setItem('auth_token', t) }
function clearToken() { localStorage.removeItem('auth_token') }

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore session from stored token
  const restoreSession = useCallback(async () => {
    const token = getToken()
    if (!token) { setLoading(false); return }
    try {
      const res = await fetch(`${API}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const { user } = await res.json()
        setUser(user)
      } else {
        clearToken()
      }
    } catch {
      // Offline — keep user from localStorage cache if available
      const cached = localStorage.getItem('auth_user')
      if (cached) {
        try { setUser(JSON.parse(cached)) } catch { clearToken() }
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { restoreSession() }, [restoreSession])

  // Cache user for offline access
  useEffect(() => {
    if (user) localStorage.setItem('auth_user', JSON.stringify(user))
    else localStorage.removeItem('auth_user')
  }, [user])

  const signUp = async (email, password, name) => {
    const res = await fetch(`${API}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    })
    const data = await res.json()
    if (!res.ok) return { error: { message: data.error } }
    setToken(data.token)
    setUser(data.user)
    return { data }
  }

  const signIn = async (email, password) => {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) return { error: { message: data.error } }
    setToken(data.token)
    setUser(data.user)
    return { data }
  }

  const signOut = async () => {
    clearToken()
    localStorage.removeItem('auth_user')
    localStorage.removeItem('lastOpenedDoc')
    setUser(null)
  }

  const getAuthToken = () => getToken()

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut, getAuthToken }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
