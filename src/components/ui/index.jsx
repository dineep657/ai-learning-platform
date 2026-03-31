// components/ui/index.jsx — comprehensive reusable UI primitives
import React from 'react'

/* ── Button ── */
export function Button({
  children, variant = 'primary', size = 'md',
  className = '', disabled, loading, icon, ...props
}) {
  const variantClass = {
    primary:   'btn btn-primary',
    secondary: 'btn btn-secondary',
    ghost:     'btn btn-ghost',
    danger:    'btn btn-danger',
    outline:   'btn border border-brand-300 text-brand-600 hover:bg-brand-50 px-5 py-2.5 text-sm',
  }[variant] || 'btn btn-primary'

  const sizeClass = {
    xs: 'text-xs px-3 py-1.5 rounded-lg gap-1',
    sm: 'text-sm px-4 py-2',
    md: '',
    lg: 'text-base px-6 py-3',
    xl: 'text-lg px-8 py-4',
  }[size] || ''

  return (
    <button
      className={`${variantClass} ${sizeClass} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? <Spinner size="sm" /> : icon}
      {children}
    </button>
  )
}

/* ── Card ── */
export function Card({ children, className = '', hover = false, onClick, ...props }) {
  return (
    <div
      className={`card ${hover ? 'card-hover cursor-pointer' : ''} ${className}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </div>
  )
}

/* ── Spinner ── */
export function Spinner({ size = 'md', className = '', color = 'brand' }) {
  const sizes = {
    xs: 'h-3.5 w-3.5 border-[1.5px]',
    sm: 'h-4 w-4 border-2',
    md: 'h-7 w-7 border-2',
    lg: 'h-10 w-10 border-[3px]',
    xl: 'h-14 w-14 border-4',
  }
  const colors = {
    brand:  'border-brand-200 border-t-brand-500',
    white:  'border-white/30 border-t-white',
    gray:   'border-gray-200 border-t-gray-500',
    green:  'border-emerald-200 border-t-emerald-500',
  }
  return (
    <div
      className={`${sizes[size] || sizes.md} ${colors[color] || colors.brand} rounded-full animate-spin ${className}`}
      role="status" aria-label="Loading"
    />
  )
}

/* ── Badge ── */
export function Badge({ children, variant = 'default', className = '', dot = false }) {
  const cls = {
    default: 'badge-default', success: 'badge-success', warning: 'badge-warning',
    error:   'badge-error',   brand:   'badge-brand',   info:    'badge-info',
  }[variant] || 'badge-default'
  return (
    <span className={`badge ${cls} ${className}`}>
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full animate-pulse-dot ${
          variant === 'success' ? 'bg-emerald-500' :
          variant === 'warning' ? 'bg-amber-500' :
          variant === 'error'   ? 'bg-rose-500' : 'bg-brand-500'
        }`} />
      )}
      {children}
    </span>
  )
}

/* ── Progress Bar ── */
export function ProgressBar({ value = 0, max = 100, className = '', showLabel = false, size = 'md' }) {
  const pct = Math.min(100, Math.max(0, Math.round((value / max) * 100)))
  const heights = { xs: 'h-1', sm: 'h-1.5', md: 'h-2', lg: 'h-3' }
  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between text-xs text-muted mb-1.5">
          <span>Progress</span>
          <span className="font-semibold text-ink">{pct}%</span>
        </div>
      )}
      <div className={`progress-track ${heights[size] || heights.md}`}>
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

/* ── Empty State ── */
export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="text-5xl mb-5 animate-float">{icon}</div>
      <h3 className="font-display text-2xl text-ink mb-2">{title}</h3>
      <p className="text-muted text-sm max-w-sm mb-6 leading-relaxed">{description}</p>
      {action}
    </div>
  )
}

/* ── Tabs ── */
export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="tab-bar">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`tab-btn ${active === tab.id ? 'active' : ''}`}
        >
          {tab.icon && <span className="mr-1.5">{tab.icon}</span>}
          {tab.label}
        </button>
      ))}
    </div>
  )
}

/* ── Toast ── */
export function Toast({ message, type = 'info', onClose }) {
  const styles = {
    info:    'bg-ink text-white',
    success: 'bg-emerald-600 text-white',
    error:   'bg-rose-600 text-white',
    warning: 'bg-amber-500 text-white',
  }
  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-strong text-sm font-medium animate-slide-up ${styles[type]}`}>
      <span>{message}</span>
      {onClose && (
        <button onClick={onClose} className="ml-2 opacity-60 hover:opacity-100 text-lg leading-none">×</button>
      )}
    </div>
  )
}

/* ── Skeleton Loader ── */
export function SkeletonCard() {
  return (
    <div className="card p-5 space-y-3">
      <div className="skeleton h-10 w-10 rounded-xl" />
      <div className="skeleton h-4 w-3/4 rounded" />
      <div className="skeleton h-3 w-1/2 rounded" />
      <div className="skeleton h-2 w-full rounded-full" />
    </div>
  )
}

/* ── Stat Card ── */
export function StatCard({ icon, label, value, sub, color = 'brand', delay = 0 }) {
  const colors = {
    brand:   'bg-brand-50   text-brand-600',
    green:   'bg-emerald-50 text-emerald-600',
    amber:   'bg-amber-50   text-amber-600',
    rose:    'bg-rose-50    text-rose-600',
    sky:     'bg-sky-50     text-sky-600',
  }
  return (
    <div className="stat-card animate-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-1 ${colors[color] || colors.brand}`}>
        {icon}
      </div>
      <div className="font-display text-2xl font-medium text-ink mt-1">{value}</div>
      <div className="text-sm text-muted">{label}</div>
      {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
    </div>
  )
}

/* ── Section Header ── */
export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6">
      <div>
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="text-muted text-sm mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

/* ── Alert ── */
export function Alert({ type = 'info', title, message, action }) {
  const styles = {
    info:    { wrap: 'bg-sky-50 border-sky-200 text-sky-800',    icon: 'ℹ️' },
    success: { wrap: 'bg-emerald-50 border-emerald-200 text-emerald-800', icon: '✅' },
    warning: { wrap: 'bg-amber-50 border-amber-200 text-amber-800',   icon: '⚠️' },
    error:   { wrap: 'bg-rose-50 border-rose-200 text-rose-700',     icon: '❌' },
  }
  const s = styles[type] || styles.info
  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border text-sm ${s.wrap}`}>
      <span className="text-base mt-0.5 shrink-0">{s.icon}</span>
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <p className="leading-relaxed">{message}</p>
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  )
}

/* ── Modal ── */
export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative card w-full max-w-lg p-6 animate-scale-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-xl text-ink">{title}</h3>
          <button onClick={onClose} className="text-muted hover:text-ink text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100">×</button>
        </div>
        <div className="mb-4">{children}</div>
        {footer && <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">{footer}</div>}
      </div>
    </div>
  )
}