// components/dashboard/DocumentCard.jsx — card shown for each uploaded PDF
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Badge, ProgressBar } from '../ui'

export default function DocumentCard({ doc }) {
  const navigate = useNavigate()

  // Compute latest quiz score if available
  const latestScore = doc.quiz_scores?.[0]
  const scorePct = latestScore
    ? Math.round((latestScore.score / latestScore.total) * 100)
    : null

  const statusBadge = {
    processing: { label: 'Processing…', variant: 'warning' },
    ready: { label: 'Ready', variant: 'success' },
    error: { label: 'Error', variant: 'error' },
  }[doc.status] || { label: doc.status, variant: 'default' }

  // Shorten long filename
  const displayName = doc.name.replace('.pdf', '').replace(/_/g, ' ')

  return (
    <Card
      hover
      className="p-6 group cursor-pointer"
      onClick={() => doc.status === 'ready' && navigate(`/study/${doc.id}`)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-600 text-xl shrink-0 group-hover:scale-110 transition-transform duration-200">
          📄
        </div>
        <Badge variant={statusBadge.variant} className="text-xs font-semibold px-3 py-1">
          {statusBadge.label}
        </Badge>
      </div>

      {/* Title */}
      <h3 className="font-display font-semibold text-neutral-900 text-lg leading-snug mb-3 line-clamp-2 group-hover:text-primary-600 transition-colors duration-200">
        {displayName}
      </h3>
      <p className="text-sm text-neutral-500 mb-4">
        {new Date(doc.created_at).toLocaleDateString('en-IN', {
          day: 'numeric', month: 'short', year: 'numeric'
        })}
      </p>

      {/* Quiz score */}
      {scorePct !== null && (
        <div className="mb-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-neutral-600 font-medium">Quiz Score</span>
            <span className="font-bold text-neutral-900">{latestScore.score}/{latestScore.total}</span>
          </div>
          <ProgressBar value={latestScore.score} max={latestScore.total} showLabel={false} />
        </div>
      )}

      {/* CTA */}
      {doc.status === 'ready' && (
        <div className="flex items-center justify-between mt-auto pt-3 border-t border-neutral-100">
          <span className="text-sm font-medium text-primary-600 group-hover:text-primary-700 transition-colors">
            Study Now
          </span>
          <svg className="w-4 h-4 text-primary-600 group-hover:translate-x-1 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      )}
      {doc.status === 'processing' && (
        <div className="flex items-center gap-3 text-sm text-neutral-500 pt-3 border-t border-neutral-100">
          <div className="h-4 w-4 border-2 border-neutral-300 border-t-primary-500 rounded-full animate-spin"></div>
          <span>AI is processing...</span>
        </div>
      )}
      {doc.status === 'error' && (
        <div className="flex items-center gap-2 text-sm text-error-600 pt-3 border-t border-error-100">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Processing failed</span>
        </div>
      )}
    </Card>
  )
}
