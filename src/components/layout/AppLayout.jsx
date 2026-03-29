// components/layout/AppLayout.jsx — main shell with sidebar + topbar
import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../supabase/AuthContext'

const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: '▦' },
  { path: '/upload', label: 'Upload PDF', icon: '↑' },
  { path: '/profile', label: 'Progress', icon: '📊' },
]

export default function AppLayout({ children }) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [signingOut, setSigningOut] = useState(false)

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    navigate('/login')
  }

  // Get initials for avatar
  const initials = user?.email?.slice(0, 2).toUpperCase() || 'U'

  return (
    <div className="min-h-screen flex bg-paper">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-ink/8 bg-white flex flex-col">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-ink/8">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center text-white text-sm font-bold">L</div>
            <span className="font-display text-lg font-semibold text-ink">LearnAI</span>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-accent-light text-accent'
                    : 'text-muted hover:text-ink hover:bg-warm'
                }`}
              >
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* User section */}
        <div className="p-3 border-t border-ink/8">
          <div className="flex items-center gap-3 px-3 py-2.5">
            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-accent/10 text-accent flex items-center justify-center text-xs font-bold shrink-0">
              {initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-ink truncate">{user?.email}</p>
              <p className="text-xs text-muted">Free plan</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full mt-1 flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-muted hover:text-ink hover:bg-warm transition-all duration-150"
          >
            <span>⎋</span>
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
