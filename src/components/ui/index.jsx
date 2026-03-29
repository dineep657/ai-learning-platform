// components/ui/index.jsx — shared reusable UI primitives

import React from 'react'

/* ── Button ── */
export function Button({ children, variant = 'primary', size = 'md', className = '', disabled, loading, ...props }) {
  const base = 'inline-flex items-center justify-center font-display font-medium rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed'

  const variants = {
    primary: 'gradient-primary text-white hover:shadow-medium focus:ring-primary-500 active:scale-95 transform hover:-translate-y-0.5',
    secondary: 'bg-neutral-100 text-neutral-900 border border-neutral-200 hover:bg-neutral-200 focus:ring-neutral-500 active:scale-95 transform hover:-translate-y-0.5',
    ghost: 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 focus:ring-neutral-500 rounded-lg',
    danger: 'bg-error-500 text-white hover:bg-error-600 focus:ring-error-400 active:scale-95 transform hover:-translate-y-0.5',
    accent: 'gradient-accent text-white hover:shadow-glow-accent focus:ring-accent-500 active:scale-95 transform hover:-translate-y-0.5',
  }

  const sizes = {
    sm: 'text-sm px-4 py-2 gap-1.5',
    md: 'text-sm px-6 py-3 gap-2',
    lg: 'text-base px-8 py-4 gap-2',
    xl: 'text-lg px-10 py-5 gap-3',
  }

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  )
}

/* ── Card ── */
export function Card({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`card ${hover ? 'card-hover cursor-pointer' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  )
}

/* ── Spinner ── */
export function Spinner({ size = 'md', className = '' }) {
  const sizes = { 
    sm: 'h-5 w-5 border-2', 
    md: 'h-8 w-8 border-2', 
    lg: 'h-12 w-12 border-[3px]',
    xl: 'h-16 w-16 border-4'
  }
  return (
    <div
      className={`${sizes[size]} border-neutral-200 border-t-primary-500 rounded-full animate-spin ${className}`}
      role="status"
      aria-label="Loading"
    />
  )
}

/* ── Badge ── */
export function Badge({ children, variant = 'default', className = '' }) {
  const variants = {
    default: 'bg-neutral-100 text-neutral-800',
    success: 'bg-success-100 text-success-800',
    warning: 'bg-warning-100 text-warning-800',
    error: 'bg-error-100 text-error-800',
    accent: 'bg-accent-100 text-accent-800',
    primary: 'bg-primary-100 text-primary-800',
  }
  return (
    <span className={`badge ${variants[variant]} ${className}`}>
      {children}
    </span>
  )
}

/* ── Progress Bar ── */
export function ProgressBar({ value = 0, max = 100, className = '', showLabel = false }) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between text-sm text-neutral-600 mb-2">
          <span className="font-medium">Progress</span>
          <span className="font-semibold">{pct}%</span>
        </div>
      )}
      <div className="h-3 bg-neutral-100 rounded-full overflow-hidden">
        <div
          className="h-full progress-bar rounded-full"
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemax={max}
        />
      </div>
    </div>
  )
}

/* ── Empty State ── */
export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="text-6xl mb-6 animate-float">{icon}</div>
      <h3 className="font-display text-2xl font-semibold text-neutral-900 mb-3">{title}</h3>
      <p className="text-neutral-600 text-base max-w-md mb-8 leading-relaxed">{description}</p>
      {action}
    </div>
  )
}

/* ── Toast notification (simple) ── */
export function Toast({ message, type = 'info', onClose }) {
  const colors = {
    info: 'bg-neutral-900 text-white',
    success: 'bg-success-600 text-white',
    error: 'bg-error-600 text-white',
    warning: 'bg-warning-600 text-white',
  }
  return (
    <div className={`fixed bottom-8 right-8 z-50 flex items-center gap-3 px-6 py-4 rounded-2xl shadow-strong text-sm font-medium animate-slide-up ${colors[type]}`}>
      {message}
      <button onClick={onClose} className="ml-4 opacity-70 hover:opacity-100 text-xl leading-none">×</button>
    </div>
  )
}

/* ── Tab bar ── */
export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-2 bg-neutral-100 p-2 rounded-2xl w-fit">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-6 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
            active === tab.id
              ? 'bg-white text-neutral-900 shadow-sm'
              : 'text-neutral-600 hover:text-neutral-900 hover:bg-white/50'
          }`}
        >
          {tab.icon && <span className="mr-2">{tab.icon}</span>}
          {tab.label}
        </button>
      ))}
    </div>
  )
}
