// components/auth/ProtectedRoute.jsx — redirects unauthenticated users to login
import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../supabase/AuthContext'
import { Spinner } from '../ui'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  // Show spinner while checking auth state (prevents flash of login page)
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  return children
}
