// components/dashboard/DocumentCard.jsx — rich PDF card with actions
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Badge, ProgressBar } from '../ui'

const STATUS_CONFIG = {
  processing: { label: 'Processing…', variant: 'warning', dot: true },
  ready:      { label: 'Ready',       variant: 'success', dot: false },
  error:      { label: 'Error',       variant: 'error',   dot: false },
}

const COLORS = [
  'from-violet-400 to-indigo-500',
  'from-sky-400 to-cyan-500',
  'from-emerald-400 to-teal-500',
  'from-orange-400 to-amber-500',
  'from-rose-400 to-pink-500',
  'from-fuchsia-400 to-purple-500',
]

export default function DocumentCard({ doc, onDelete }) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const score = doc.quiz_scores?.[0]
  const scorePct = score ? Math.round((score.score / score.total) * 100) : null
  const cfg = STATUS_CONFIG[doc.status] || { label: doc.status, variant: 'default', dot: false }
  const name = doc.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')

  // Stable color based on name hash
  const colorIdx = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % COLORS.length
  const gradient = COLORS[colorIdx]

  const handleClick = () => {
    if (doc.status === 'ready') navigate(`/study/${doc.id}`)
  }

  return (
    <div className="card group relative overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover">
      {/* Color band top */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${gradient}`} />

      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2 mb-3">
          {/* Icon */}
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white text-lg shrink-0`}>
            📄
          </div>

          {/* Menu button */}
          <div className="relative">
            <button
              onClick={(e) => { e.stopPropagation(); setMenuOpen((v) => !v) }}
              className="opacity-0 group-hover:opacity-100 w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-muted transition-all"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>
              </svg>
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-8 z-20 w-40 card py-1 shadow-strong animate-scale-in">
                  {doc.status === 'ready' && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setMenuOpen(false); navigate(`/study/${doc.id}`) }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
                    >
                      <span>📖</span> Study
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={(e) => { e.stopPropagation(); setMenuOpen(false); onDelete(doc) }}
                      className="w-full text-left px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                    >
                      <span>🗑️</span> Delete
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Status */}
        <Badge variant={cfg.variant} dot={cfg.dot} className="mb-3">
          {cfg.label}
        </Badge>

        {/* Title */}
        <h3
          onClick={handleClick}
          className={`font-display text-base font-medium text-ink leading-snug mb-1 line-clamp-2 ${doc.status === 'ready' ? 'cursor-pointer hover:text-brand-600' : ''}`}
        >
          {name}
        </h3>
        <p className="text-xs text-muted mb-4">
          {new Date(doc.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>

        {/* Score */}
        {scorePct !== null && (
          <div className="mb-4">
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-muted">Quiz score</span>
              <span className="font-semibold text-ink">{score.score}/{score.total}</span>
            </div>
            <ProgressBar value={score.score} max={score.total} size="sm" />
          </div>
        )}

        {/* Footer */}
        {doc.status === 'ready' && (
          <button
            onClick={handleClick}
            className="w-full mt-auto flex items-center justify-between pt-3 border-t text-sm font-medium text-brand-600 hover:text-brand-700 transition-colors"
            style={{ borderColor: 'var(--border)' }}
          >
            <span>Study Now</span>
            <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
        {doc.status === 'processing' && (
          <div className="flex items-center gap-2 pt-3 border-t text-xs text-muted" style={{ borderColor: 'var(--border)' }}>
            <div className="h-3 w-3 rounded-full border-2 border-amber-300 border-t-amber-600 animate-spin" />
            AI is processing…
          </div>
        )}
        {doc.status === 'error' && (
          <div className="flex items-center gap-2 pt-3 border-t text-xs text-rose-600" style={{ borderColor: 'var(--border)' }}>
            <span>⚠️</span> Processing failed
          </div>
        )}
      </div>
    </div>
  )
}