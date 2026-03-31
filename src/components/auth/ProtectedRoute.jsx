// components/auth/ProtectedRoute.jsx — redirects unauthenticated users to login
import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../supabase/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  // Show spinner while checking auth state (prevents flash of login page)
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  return children
}