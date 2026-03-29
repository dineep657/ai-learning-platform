// pages/DashboardPage.jsx — main dashboard listing all user PDFs
import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../supabase/AuthContext'
import { getUserDocuments } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import DocumentCard from '../components/dashboard/DocumentCard'
import { Button, Spinner, EmptyState } from '../components/ui'

export default function DashboardPage() {
  const { user } = useAuth()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getUserDocuments(user.id)
      setDocs(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [user.id])

  useEffect(() => {
    fetchDocs()
    // Poll every 8 seconds to catch documents moving from 'processing' → 'ready'
    const interval = setInterval(() => {
      if (docs.some((d) => d.status === 'processing')) fetchDocs()
    }, 8000)
    return () => clearInterval(interval)
  }, [fetchDocs, docs])

  // Stats
  const ready = docs.filter((d) => d.status === 'ready').length
  const processing = docs.filter((d) => d.status === 'processing').length
  const avgScore = (() => {
    const scored = docs.filter((d) => d.quiz_scores?.length)
    if (!scored.length) return null
    const avg = scored.reduce((sum, d) => {
      const s = d.quiz_scores[0]
      return sum + (s.score / s.total) * 100
    }, 0) / scored.length
    return Math.round(avg)
  })()

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="animate-fade-up">
            <h1 className="font-display text-4xl font-bold text-neutral-900 mb-2">Dashboard</h1>
            <p className="text-neutral-600 text-lg">
              Welcome back, <span className="font-semibold text-neutral-900">{user?.email?.split('@')[0]}</span>
            </p>
          </div>
          <Link to="/upload" className="animate-fade-up" style={{ animationDelay: '100ms' }}>
            <Button variant="primary" size="lg" className="shadow-medium hover-lift">
              <span className="mr-2">↑</span> Upload PDF
            </Button>
          </Link>
        </div>

        {/* Stats row */}
        {!loading && docs.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            {[
              { label: 'Total Documents', value: docs.length, icon: '📄', color: 'primary' },
              { label: 'Ready to Study', value: ready, icon: '✅', color: 'success' },
              { label: 'Processing', value: processing, icon: '⚡', color: 'warning' },
              { label: 'Avg. Quiz Score', value: avgScore !== null ? `${avgScore}%` : '—', icon: '🎯', color: 'accent' },
            ].map((stat, i) => (
              <div
                key={stat.label}
                className={`card p-6 animate-fade-up hover-lift ${stat.color === 'primary' ? 'border-primary-200' : stat.color === 'success' ? 'border-success-200' : stat.color === 'warning' ? 'border-warning-200' : 'border-accent-200'}`}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="text-3xl">{stat.icon}</div>
                  <div className={`w-2 h-2 rounded-full ${stat.color === 'primary' ? 'bg-primary-400' : stat.color === 'success' ? 'bg-success-400' : stat.color === 'warning' ? 'bg-warning-400' : 'bg-accent-400'} animate-pulse-soft`}></div>
                </div>
                <h3 className="font-display text-3xl font-bold text-neutral-900 mb-1">{stat.value}</h3>
                <p className="text-neutral-600 text-sm font-medium">{stat.label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Processing banner */}
        {processing > 0 && (
          <div className="mb-8 flex items-center gap-4 p-6 bg-warning-50 border border-warning-200 rounded-2xl animate-slide-up">
            <div className="flex-shrink-0">
              <Spinner size="md" />
            </div>
            <div className="flex-1">
              <p className="text-warning-800 font-medium">
                {processing} document{processing > 1 ? 's' : ''} being processed by AI…
              </p>
              <p className="text-warning-600 text-sm mt-1">This usually takes 30-60 seconds per document.</p>
            </div>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="flex justify-center py-32">
            <div className="text-center">
              <Spinner size="xl" />
              <p className="text-neutral-600 mt-4 animate-pulse-soft">Loading your documents...</p>
            </div>
          </div>
        ) : error ? (
          <div className="p-6 bg-error-50 border border-error-200 rounded-2xl text-center animate-fade-up">
            <div className="text-error-600 text-lg font-medium mb-2">Failed to load documents</div>
            <p className="text-error-500 mb-4">{error}</p>
            <Button onClick={fetchDocs} variant="secondary">Try Again</Button>
          </div>
        ) : docs.length === 0 ? (
          <EmptyState
            icon="📚"
            title="No documents yet"
            description="Upload your first PDF and let AI transform it into a complete study guide with summaries, quizzes, and flashcards."
            action={
              <Link to="/upload">
                <Button variant="primary" size="lg" className="shadow-medium hover-lift">
                  Upload your first PDF
                </Button>
              </Link>
            }
          />
        ) : (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-bold text-neutral-900">Your Documents</h2>
              <div className="text-sm text-neutral-600">
                {docs.length} document{docs.length !== 1 ? 's' : ''}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {docs.map((doc, i) => (
                <div
                  key={doc.id}
                  className="animate-fade-up"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <DocumentCard doc={doc} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
