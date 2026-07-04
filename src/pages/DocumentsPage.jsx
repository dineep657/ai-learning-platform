// pages/DocumentsPage.jsx
import React, { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Trash2, RefreshCw, MessageSquare } from 'lucide-react'
import { getUserDocuments, deleteDocument, retryDocument } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import PageTransition from '../components/ui/PageTransition'
import { useToast } from '../components/ui/ToastProvider'

export default function DocumentsPage() {
  const navigate = useNavigate()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [deleting, setDeleting] = useState(null)
  const [retrying, setRetrying] = useState(null)
  const [error, setError] = useState(null)

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true); setError(null)
      const data = await getUserDocuments()
      setDocs(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchDocs() }, [fetchDocs])

  // Poll while any doc is processing
  useEffect(() => {
    if (!docs.some(d => d.status === 'processing')) return
    const t = setInterval(fetchDocs, 5000)
    return () => clearInterval(t)
  }, [docs, fetchDocs])

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.name.replace(/\.pdf$/i, '')}"?`)) return
    setDeleting(doc.id)
    try {
      await deleteDocument(doc.id)
      setDocs(prev => prev.filter(d => d.id !== doc.id))
    } catch (err) {
      alert('Delete failed: ' + err.message)
    } finally {
      setDeleting(null)
    }
  }

  const handleRetry = async (doc) => {
    setRetrying(doc.id)
    try {
      await retryDocument(doc.id)
      setDocs(prev => prev.map(d => d.id === doc.id ? { ...d, status: 'processing', error_message: null } : d))
    } catch (err) {
      alert('Retry failed: ' + err.message)
    } finally {
      setRetrying(null)
    }
  }

  const filtered = docs.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase())
  )

  const Skeleton = () => (
    <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 animate-pulse">
      <div className="flex gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl bg-white/10 shrink-0" />
        <div className="flex-1">
          <div className="h-5 bg-white/10 rounded w-3/4 mb-2" />
          <div className="h-4 bg-white/10 rounded w-1/2" />
        </div>
      </div>
      <div className="h-2 bg-white/10 rounded-full" />
    </div>
  )

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">Documents</h1>
            <p className="text-slate-400 mt-1">{docs.length} document{docs.length !== 1 ? 's' : ''}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text" placeholder="Search documents…" value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder-slate-500 focus:border-violet-500/50 focus:outline-none w-56 transition-colors"
              />
            </div>
            <Link to="/upload"
              className="btn btn-primary px-5 py-2.5 text-sm flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Upload
            </Link>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3,4,5,6].map(i => <Skeleton key={i} />)}
          </div>
        ) : error ? (
          <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center">
            <p className="text-rose-400 mb-3">{error}</p>
            <button onClick={fetchDocs} className="px-5 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm">Retry</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-2xl">
            <div className="text-5xl mb-4">{search ? '🔍' : '📄'}</div>
            <h3 className="text-lg font-semibold text-white mb-2">
              {search ? 'No documents match your search' : 'No documents yet'}
            </h3>
            <p className="text-slate-400 text-sm mb-6">
              {search ? 'Try a different search term' : 'Upload a PDF to get started'}
            </p>
            {!search && (
              <Link to="/upload" className="btn btn-primary px-6 py-2.5 text-sm">Upload PDF</Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(doc => {
              const name = doc.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')
              const score = doc.quiz_scores?.[0]
              const scorePct = score ? Math.round((score.score / score.total) * 100) : null
              const isReady = doc.status === 'ready'

              return (
                <div key={doc.id}
                  className="group bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 hover:border-violet-500/20 transition-all duration-200">
                  {/* Top row */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 flex items-center justify-center text-xl shrink-0">📄</div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-white text-sm truncate">{name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(doc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        {doc.page_count > 0 && ` · ${doc.page_count} pages`}
                      </p>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      isReady ? 'bg-emerald-500/15 text-emerald-400' :
                      doc.status === 'processing' ? 'bg-amber-500/15 text-amber-400' :
                      'bg-rose-500/15 text-rose-400'
                    }`}>
                      {doc.status === 'processing' ? 'Processing' : doc.status === 'ready' ? 'Ready' : 'Error'}
                    </span>
                  </div>

                  {/* Score bar */}
                  {scorePct !== null && (
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                        <span>Quiz score</span>
                        <span className={scorePct >= 70 ? 'text-emerald-400' : scorePct >= 50 ? 'text-amber-400' : 'text-rose-400'}>
                          {score.score}/{score.total} ({scorePct}%)
                        </span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${scorePct >= 70 ? 'bg-emerald-500' : scorePct >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                          style={{ width: `${scorePct}%` }} />
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-3 border-t border-white/5">
                    {isReady ? (
                      <>
                        <button onClick={() => navigate(`/study/${doc.id}`)}
                          className="flex-1 py-2 bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 rounded-xl text-xs font-semibold transition-colors">
                          Study Now
                        </button>
                        <button onClick={() => navigate(`/chat/${doc.id}`)}
                          className="p-2 text-slate-500 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-colors" title="Chat with AI">
                          <MessageSquare size={15} />
                        </button>
                      </>
                    ) : doc.status === 'error' ? (
                      <button onClick={() => handleRetry(doc)} disabled={retrying === doc.id}
                        className="flex-1 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5">
                        {retrying === doc.id
                          ? <><span className="w-3 h-3 border border-amber-400/30 border-t-amber-400 rounded-full animate-spin" /> Retrying…</>
                          : <><RefreshCw size={12} /> Retry</>
                        }
                      </button>
                    ) : (
                      <div className="flex-1 py-2 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
                        <span className="w-3 h-3 border border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
                        Processing…
                      </div>
                    )}
                    <button onClick={() => handleDelete(doc)} disabled={deleting === doc.id}
                      className="p-2 text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors" title="Delete">
                      {deleting === doc.id
                        ? <span className="w-4 h-4 border border-rose-400/30 border-t-rose-400 rounded-full animate-spin block" />
                        : <Trash2 size={15} />
                      }
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
