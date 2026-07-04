// pages/DashboardPage.jsx — Premium animated dashboard
import React, { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../auth/AuthContext'
import { getUserDocuments, getUserStats } from '../services/documents'
import { useToast } from '../components/ui/ToastProvider'
import AppLayout from '../components/layout/AppLayout'
import PageTransition from '../components/ui/PageTransition'

const Icon = ({ d, className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={d} />
  </svg>
)
const DocIcon    = () => <Icon d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
const QuizIcon   = () => <Icon d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
const CardIcon   = () => <Icon d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
const TrendIcon  = () => <Icon d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
const UploadIcon = () => <Icon d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
const ArrowIcon  = () => <Icon d="M9 5l7 7-7 7" className="w-4 h-4" />
const SparkIcon  = () => <Icon d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
const BrainIcon  = () => <Icon d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }
const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16,1,0.3,1] } } }

const StatSkeleton = () => (
  <div className="bg-white/5 rounded-2xl p-5 border border-white/5 animate-pulse">
    <div className="w-10 h-10 rounded-xl bg-white/10 mb-3" />
    <div className="h-7 bg-white/10 rounded w-16 mb-2" />
    <div className="h-4 bg-white/10 rounded w-24" />
  </div>
)

function StatCard({ icon: IconComp, label, value, gradient, border, glow, index }) {
  return (
    <motion.div variants={item}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className={`group relative bg-white/[0.03] rounded-2xl p-5 border ${border} transition-all duration-300 ${glow} cursor-default overflow-hidden`}>
      <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300`} />
      <div className="relative">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white mb-3 group-hover:scale-110 transition-transform duration-200`}>
          <IconComp />
        </div>
        <p className="text-2xl font-bold text-white">{value}</p>
        <p className="text-slate-400 text-sm mt-0.5">{label}</p>
      </div>
    </motion.div>
  )
}

function DocCard({ doc }) {
  const navigate = useNavigate()
  const name = doc.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')
  const score = doc.quiz_scores?.[0]
  const scorePct = score ? Math.round((score.score / score.total) * 100) : null
  const isReady = doc.status === 'ready'

  return (
    <motion.div variants={item}
      whileHover={isReady ? { y: -4, transition: { duration: 0.2 } } : {}}
      onClick={() => isReady && navigate(`/study/${doc.id}`)}
      className={`group bg-white/[0.03] border border-white/[0.08] rounded-2xl p-5 transition-colors duration-200
        ${isReady ? 'cursor-pointer hover:border-violet-500/30 hover:bg-white/[0.06]' : ''}`}>
      <div className="flex items-start gap-3 mb-3">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 flex items-center justify-center text-xl shrink-0">📄</div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-white truncate text-sm group-hover:text-violet-400 transition-colors">{name}</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {new Date(doc.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
          doc.status === 'ready' ? 'bg-emerald-500/15 text-emerald-400' :
          doc.status === 'processing' ? 'bg-amber-500/15 text-amber-400' :
          'bg-rose-500/15 text-rose-400'}`}>
          {doc.status === 'processing' ? '⏳' : doc.status === 'ready' ? '✓ Ready' : '✗ Error'}
        </span>
      </div>
      {scorePct !== null && (
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Quiz score</span>
            <span className={scorePct >= 70 ? 'text-emerald-400' : scorePct >= 50 ? 'text-amber-400' : 'text-rose-400'}>
              {score.score}/{score.total}
            </span>
          </div>
          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${scorePct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
              className={`h-full rounded-full ${scorePct >= 70 ? 'bg-emerald-500' : scorePct >= 50 ? 'bg-amber-500' : 'bg-rose-500'}`}
            />
          </div>
        </div>
      )}
      {isReady && (
        <div className="mt-3 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-violet-400 font-medium">
          <span>Study Now</span><ArrowIcon />
        </div>
      )}
    </motion.div>
  )
}

// Smart insight based on quiz scores
function InsightBanner({ docs, stats }) {
  const scored = docs.filter(d => d.quiz_scores?.[0])
  if (scored.length === 0 || !stats) return null

  const weak = scored.filter(d => {
    const s = d.quiz_scores[0]
    return Math.round((s.score / s.total) * 100) < 60
  })
  const best = scored.reduce((a, b) => {
    const sa = Math.round((a.quiz_scores[0].score / a.quiz_scores[0].total) * 100)
    const sb = Math.round((b.quiz_scores[0].score / b.quiz_scores[0].total) * 100)
    return sa > sb ? a : b
  })

  const msg = weak.length > 0
    ? `You scored below 60% on "${weak[0].name.replace(/\.pdf$/i,'').replace(/_/g,' ')}". Consider reviewing it again.`
    : `Great work! Your best score is on "${best.name.replace(/\.pdf$/i,'').replace(/_/g,' ')}". Keep it up!`

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
      className="flex items-start gap-3 p-4 bg-violet-500/10 border border-violet-500/20 rounded-2xl">
      <div className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center shrink-0 mt-0.5">
        <BrainIcon />
      </div>
      <div>
        <p className="text-violet-300 text-sm font-medium">AI Insight</p>
        <p className="text-slate-400 text-xs mt-0.5 leading-relaxed">{msg}</p>
      </div>
    </motion.div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const toast = useToast()
  const [docs, setDocs] = useState([])
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const userName = user?.name || user?.email?.split('@')[0] || 'Learner'

  const fetchData = useCallback(async () => {
    try {
      setError(null)
      const [docsData, statsData] = await Promise.all([getUserDocuments(), getUserStats()])
      setDocs(docsData || [])
      setStats(statsData)
    } catch (err) {
      setError(err.message || 'Failed to load data')
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchData() }, [fetchData])

  useEffect(() => {
    if (!docs.some(d => d.status === 'processing')) return
    const t = setInterval(fetchData, 6000)
    return () => clearInterval(t)
  }, [docs, fetchData])

  const processing = docs.filter(d => d.status === 'processing').length
  const readyDocs  = docs.filter(d => d.status === 'ready')

  const STATS = [
    { icon: DocIcon,  label: 'Documents',  value: stats?.totalDocs || 0,      gradient: 'from-blue-500/20 to-cyan-500/20',     border: 'border-white/[0.08] hover:border-blue-500/30',    glow: 'hover:shadow-[0_8px_30px_-10px_rgba(59,130,246,0.3)]' },
    { icon: CardIcon, label: 'Flashcards', value: stats?.totalFlashcards || 0, gradient: 'from-emerald-500/20 to-teal-500/20',  border: 'border-white/[0.08] hover:border-emerald-500/30', glow: 'hover:shadow-[0_8px_30px_-10px_rgba(16,185,129,0.3)]' },
    { icon: QuizIcon, label: 'Quizzes',    value: stats?.totalQuizzes || 0,    gradient: 'from-violet-500/20 to-purple-500/20', border: 'border-white/[0.08] hover:border-violet-500/30',  glow: 'hover:shadow-[0_8px_30px_-10px_rgba(139,92,246,0.3)]' },
    { icon: TrendIcon,label: 'Avg Score',  value: `${stats?.avgScore || 0}%`,  gradient: 'from-amber-500/20 to-orange-500/20',  border: 'border-white/[0.08] hover:border-amber-500/30',   glow: 'hover:shadow-[0_8px_30px_-10px_rgba(245,158,11,0.3)]' },
  ]

  const QUICK = [
    { label: 'Upload PDF',  desc: 'Add new document',    icon: UploadIcon, to: '/upload',  gradient: 'from-blue-600 to-violet-600' },
    { label: 'Take a Quiz', desc: 'Test your knowledge', icon: QuizIcon,   to: readyDocs[0] ? `/study/${readyDocs[0].id}?tab=quiz` : '/upload', gradient: 'from-violet-600 to-purple-600' },
    { label: 'Flashcards',  desc: 'Review study cards',  icon: CardIcon,   to: readyDocs[0] ? `/study/${readyDocs[0].id}?tab=flashcards` : '/upload', gradient: 'from-emerald-600 to-teal-600' },
  ]

  return (
    <AppLayout>
      <PageTransition>
        <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">

          {/* Welcome */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
            className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl font-bold text-white">
                Welcome back, <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">{userName}</span> 👋
              </h1>
              <p className="text-slate-400 mt-1">
                {docs.length === 0 ? 'Ready to start your learning journey?' : `You have ${docs.length} document${docs.length !== 1 ? 's' : ''} — keep it up!`}
              </p>
            </div>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link to="/upload" className="btn btn-primary px-5 py-2.5 text-sm flex items-center gap-2 shrink-0">
                <UploadIcon /> Upload PDF
              </Link>
            </motion.div>
          </motion.div>

          {/* Stats */}
          <motion.div variants={container} initial="hidden" animate="show"
            className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {loading
              ? [1,2,3,4].map(i => <StatSkeleton key={i} />)
              : STATS.map((s, i) => <StatCard key={s.label} {...s} index={i} />)
            }
          </motion.div>

          {/* AI Insight */}
          {!loading && <InsightBanner docs={docs} stats={stats} />}

          {/* Processing banner */}
          <AnimatePresence>
            {processing > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl overflow-hidden">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
                  <SparkIcon />
                </div>
                <div className="flex-1">
                  <p className="text-amber-400 font-medium text-sm">AI is processing {processing} document{processing > 1 ? 's' : ''}…</p>
                  <p className="text-amber-400/60 text-xs">Usually 30–60 seconds. Page auto-refreshes.</p>
                </div>
                <div className="w-5 h-5 border-2 border-amber-500/30 border-t-amber-400 rounded-full animate-spin shrink-0" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quick Actions */}
          <div>
            <h2 className="text-base font-semibold text-white mb-4">Quick Actions</h2>
            <motion.div variants={container} initial="hidden" animate="show" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {QUICK.map(a => (
                <motion.div key={a.label} variants={item} whileHover={{ y: -3 }} whileTap={{ scale: 0.98 }}>
                  <Link to={a.to}
                    className="group flex items-center gap-4 p-4 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] hover:border-white/[0.15] rounded-2xl transition-colors duration-200">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${a.gradient} flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition-transform duration-200`}>
                      <a.icon />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white text-sm">{a.label}</p>
                      <p className="text-xs text-slate-500">{a.desc}</p>
                    </div>
                    <ArrowIcon />
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Documents */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-white">Recent Documents</h2>
              {docs.length > 4 && (
                <Link to="/documents" className="text-sm text-slate-400 hover:text-white transition-colors">
                  View all ({docs.length}) →
                </Link>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {[1,2,3,4].map(i => (
                  <div key={i} className="bg-white/5 rounded-2xl p-5 border border-white/5 animate-pulse">
                    <div className="flex gap-3 mb-4">
                      <div className="w-11 h-11 rounded-xl bg-white/10 shrink-0" />
                      <div className="flex-1"><div className="h-5 bg-white/10 rounded w-3/4 mb-2" /><div className="h-4 bg-white/10 rounded w-1/2" /></div>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full" />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center">
                <p className="text-rose-400 mb-3">{error}</p>
                <button onClick={fetchData} className="px-5 py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm transition-colors">Retry</button>
              </div>
            ) : docs.length === 0 ? (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="text-center py-16 border border-dashed border-white/10 rounded-2xl">
                <div className="text-5xl mb-4">📚</div>
                <h3 className="text-lg font-semibold text-white mb-2">No documents yet</h3>
                <p className="text-slate-400 text-sm mb-6 max-w-sm mx-auto">Upload your first PDF and AI will generate a summary, quiz, and flashcards.</p>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} className="inline-block">
                  <Link to="/upload" className="btn btn-primary px-6 py-2.5 text-sm">Upload your first PDF</Link>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div variants={container} initial="hidden" animate="show"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {docs.slice(0, 8).map(doc => <DocCard key={doc.id} doc={doc} />)}
              </motion.div>
            )}
          </div>

        </div>
      </PageTransition>
    </AppLayout>
  )
}
