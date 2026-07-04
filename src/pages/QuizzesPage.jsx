// pages/QuizzesPage.jsx
import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { getUserDocuments } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'

export default function QuizzesPage() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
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

  const quizDocs = docs.filter(doc => {
    if (doc.status !== 'ready') return false
    try {
      const ac = doc.ai_content?.[0]
      const quiz = typeof ac?.quiz === 'string' ? JSON.parse(ac.quiz) : ac?.quiz
      return Array.isArray(quiz) && quiz.length > 0
    } catch { return false }
  })

  const Skeleton = () => (
    <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 animate-pulse">
      <div className="flex gap-3">
        <div className="w-11 h-11 rounded-xl bg-white/10 shrink-0" />
        <div className="flex-1">
          <div className="h-5 bg-white/10 rounded w-3/4 mb-2" />
          <div className="h-4 bg-white/10 rounded w-1/2" />
        </div>
      </div>
    </div>
  )

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">Quizzes</h1>
          <p className="text-slate-400 mt-1">{quizDocs.length} quiz{quizDocs.length !== 1 ? 'zes' : ''} available</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1,2,3].map(i => <Skeleton key={i} />)}
          </div>
        ) : error ? (
          <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center">
            <p className="text-rose-400 mb-3">{error}</p>
            <button onClick={fetchDocs} className="px-5 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm">Retry</button>
          </div>
        ) : quizDocs.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-white/10 rounded-2xl">
            <div className="text-5xl mb-4">✏️</div>
            <h3 className="text-lg font-semibold text-white mb-2">No quizzes yet</h3>
            <p className="text-slate-400 text-sm mb-6 max-w-sm mx-auto">
              Upload a PDF and AI will generate quizzes automatically.
            </p>
            <Link to="/upload" className="btn btn-primary px-6 py-2.5 text-sm">Upload PDF</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {quizDocs.map(doc => {
              const name = doc.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')
              const ac = doc.ai_content?.[0]
              const quiz = typeof ac?.quiz === 'string' ? JSON.parse(ac.quiz) : ac?.quiz
              const score = doc.quiz_scores?.[0]
              const scorePct = score ? Math.round((score.score / score.total) * 100) : null

              return (
                <Link key={doc.id} to={`/study/${doc.id}?tab=quiz`}
                  className="group bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 hover:border-amber-500/30 hover:-translate-y-1 transition-all duration-200">
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/20 flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform">✏️</div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-white text-sm truncate group-hover:text-amber-400 transition-colors">{name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{quiz?.length || 0} questions</p>
                    </div>
                  </div>

                  {scorePct !== null ? (
                    <div>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-slate-500">Best score</span>
                        <span className={scorePct >= 70 ? 'text-emerald-400' : scorePct >= 50 ? 'text-amber-400' : 'text-rose-400'}>
                          {score.score}/{score.total} · {scorePct}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${scorePct >= 70 ? 'bg-emerald-500' : scorePct >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
                          style={{ width: `${scorePct}%` }} />
                      </div>
                    </div>
                  ) : (
                    <div className="py-2 px-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-400 text-center">
                      Not attempted yet — Start quiz →
                    </div>
                  )}
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
