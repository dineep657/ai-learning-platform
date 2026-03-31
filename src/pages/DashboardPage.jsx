// pages/DashboardPage.jsx — Premium Glassmorphism AI Learning Dashboard
import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../supabase/AuthContext'
import { getUserDocuments, getUserStats, getRecentActivity } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import DocumentCard from '../components/dashboard/DocumentCard'
import { ToastContainer } from '../components/ui/Toast'
import { useToast } from '../hooks/useToast'

// Icons
const SparklesIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
)

const DocumentIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
)

const QuizIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const CardsIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
  </svg>
)

const ClockIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const FireIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
  </svg>
)

const UploadIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
  </svg>
)

const ArrowRightIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
)

const TrendingUpIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
  </svg>
)

const BrainIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
  </svg>
)

const BookOpenIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
)

const PlayIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const EmptyStateIcon = ({ className = 'w-16 h-16' }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    <circle cx="12" cy="12" r="10" strokeDasharray="4 4" className="opacity-30" />
  </svg>
)

// Skeleton loader component
const SkeletonCard = () => (
  <div className="bg-white/5 rounded-2xl p-6 border border-white/5 animate-pulse">
    <div className="flex items-start justify-between mb-4">
      <div className="w-12 h-12 rounded-xl bg-white/10" />
      <div className="w-16 h-6 rounded-full bg-white/10" />
    </div>
    <div className="h-6 bg-white/10 rounded mb-2 w-3/4" />
    <div className="h-4 bg-white/10 rounded mb-4 w-1/2" />
    <div className="h-2 bg-white/10 rounded-full mt-4" />
  </div>
)

const StatSkeleton = () => (
  <div className="bg-white/5 rounded-2xl p-6 border border-white/5 animate-pulse">
    <div className="flex items-start justify-between mb-4">
      <div className="w-10 h-10 rounded-xl bg-white/10" />
      <div className="w-2 h-2 rounded-full bg-white/10" />
    </div>
    <div className="h-8 bg-white/10 rounded mb-2 w-16" />
    <div className="h-4 bg-white/10 rounded w-24" />
  </div>
)

export default function DashboardPage() {
  const { user } = useAuth()
  const { toasts, removeToast, success, error: showError } = useToast()
  const [docs, setDocs] = useState([])
  const [stats, setStats] = useState(null)
  const [recentActivity, setRecentActivity] = useState({ recentDocs: [], recentQuizzes: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [mounted, setMounted] = useState(false)
  const [lastOpenedDoc, setLastOpenedDoc] = useState(null)

  useEffect(() => {
    setMounted(true)
    // Load last opened doc from localStorage
    const lastDoc = localStorage.getItem('lastOpenedDoc')
    if (lastDoc) {
      try {
        setLastOpenedDoc(JSON.parse(lastDoc))
      } catch (e) {
        console.error('Failed to parse last opened doc:', e)
      }
    }
  }, [])

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch all data in parallel
      const [docsData, statsData, activityData] = await Promise.all([
        getUserDocuments(user.id),
        getUserStats(user.id),
        getRecentActivity(user.id)
      ])
      
      setDocs(docsData || [])
      setStats(statsData)
      setRecentActivity(activityData)
    } catch (err) {
      console.error('Error fetching data:', err)
      setError(err.message || 'Failed to load data')
      showError('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [user.id, showError])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Polling for processing documents
  useEffect(() => {
    if (!docs.some((d) => d.status === 'processing')) return
    
    const interval = setInterval(() => {
      fetchData()
    }, 8000)
    
    return () => clearInterval(interval)
  }, [docs, fetchData])

  // Get user name
  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Learner'

  // Calculate streak (mock - would come from backend in real app)
  const streak = stats?.totalQuizzes > 0 ? Math.min(7, Math.max(3, Math.floor(stats.totalQuizzes / 2))) : 0

  // Stats cards data
  const statsData = [
    { 
      label: 'Documents', 
      value: stats?.totalDocs || 0, 
      change: `+${stats?.weeklyActivity?.docs || 0} this week`,
      icon: DocumentIcon, 
      gradient: 'from-blue-500 to-cyan-500', 
      delay: '100ms' 
    },
    { 
      label: 'Quizzes', 
      value: stats?.totalQuizzes || 0, 
      change: `${stats?.avgScore || 0}% avg`,
      icon: QuizIcon, 
      gradient: 'from-violet-500 to-purple-500', 
      delay: '200ms' 
    },
    { 
      label: 'Flashcards', 
      value: stats?.totalFlashcards || 0, 
      change: 'Ready to review',
      icon: CardsIcon, 
      gradient: 'from-emerald-500 to-teal-500', 
      delay: '300ms' 
    },
    { 
      label: 'Study Score', 
      value: stats?.avgScore || 0, 
      change: streak > 0 ? `${streak} day streak 🔥` : 'Start learning!',
      icon: FireIcon, 
      gradient: 'from-amber-500 to-orange-500', 
      delay: '400ms' 
    },
  ]

  const quickActions = [
    { label: 'Upload PDF', desc: 'Add new document', icon: UploadIcon, to: '/upload', gradient: 'from-blue-600 to-violet-600' },
    { label: 'Generate Quiz', desc: 'Test your knowledge', icon: QuizIcon, to: docs.length > 0 ? `/study/${docs[0]?.id}?tab=quiz` : '/upload', gradient: 'from-violet-600 to-purple-600' },
    { label: 'Review Cards', desc: 'Study flashcards', icon: CardsIcon, to: docs.length > 0 ? `/study/${docs[0]?.id}?tab=flashcards` : '/upload', gradient: 'from-emerald-600 to-teal-600' },
  ]

  const processing = docs.filter((d) => d.status === 'processing').length

  return (
    <AppLayout>
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <div className="max-w-7xl mx-auto">
        {/* Welcome Header */}
        <div className={`mb-8 transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-white">
                  Welcome back, {userName}
                </h1>
                <span className="text-3xl">👋</span>
              </div>
              <p className="text-slate-400 text-lg">
                {docs.length === 0 
                  ? "Ready to start your learning journey?" 
                  : "Ready to continue learning?"}
              </p>
            </div>
            {streak > 0 && (
              <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-xl animate-pulse">
                <FireIcon className="w-5 h-5" />
                <span className="text-amber-400 font-medium">{streak} day streak 🔥</span>
              </div>
            )}
          </div>
        </div>

        {/* Stats Grid - Premium Glassmorphism */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {loading ? (
            <>
              <StatSkeleton />
              <StatSkeleton />
              <StatSkeleton />
              <StatSkeleton />
            </>
          ) : (
            <>
              {/* Documents */}
              <div className="group relative bg-white/[0.03] backdrop-blur-sm rounded-2xl p-5 border border-white/[0.08] hover:border-blue-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_30px_-10px_rgba(59,130,246,0.3)]">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-blue-500/5 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
                      <DocumentIcon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-white">{stats?.totalDocs || 0}</h3>
                  <p className="text-slate-400 text-sm">Documents</p>
                </div>
              </div>

              {/* Flashcards */}
              <div className="group relative bg-white/[0.03] backdrop-blur-sm rounded-2xl p-5 border border-white/[0.08] hover:border-emerald-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_30px_-10px_rgba(16,185,129,0.3)]">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-500/5 to-teal-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                      <BrainIcon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-white">{stats?.totalFlashcards || 0}</h3>
                  <p className="text-slate-400 text-sm">Flashcards</p>
                  <p className="text-xs text-slate-500 mt-1">{Math.floor((stats?.totalFlashcards || 0) * 0.4)} mastered</p>
                </div>
              </div>

              {/* Quizzes */}
              <div className="group relative bg-white/[0.03] backdrop-blur-sm rounded-2xl p-5 border border-white/[0.08] hover:border-violet-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_30px_-10px_rgba(139,92,246,0.3)]">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-purple-500/20 flex items-center justify-center text-violet-400 group-hover:scale-110 transition-transform">
                      <QuizIcon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-white">{stats?.totalQuizzes || 0}</h3>
                  <p className="text-slate-400 text-sm">Quizzes</p>
                </div>
              </div>

              {/* Avg Progress */}
              <div className="group relative bg-white/[0.03] backdrop-blur-sm rounded-2xl p-5 border border-white/[0.08] hover:border-amber-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_30px_-10px_rgba(245,158,11,0.3)]">
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-amber-500/5 to-orange-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                      <TrendingUpIcon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-2xl font-bold text-white">{stats?.avgScore || 0}%</h3>
                  <p className="text-slate-400 text-sm">Avg Progress</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Continue Learning Section */}
        {lastOpenedDoc && docs.find(d => d.id === lastOpenedDoc.id) && (
          <div className={`mb-8 transition-all duration-700 delay-200 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h2 className="text-lg font-semibold text-white mb-4">Continue Learning</h2>
            <Link
              to={`/study/${lastOpenedDoc.id}`}
              className="group flex items-center gap-4 p-5 bg-gradient-to-r from-blue-600/10 to-violet-600/10 hover:from-blue-600/20 hover:to-violet-600/20 border border-blue-500/20 rounded-2xl transition-all duration-300"
            >
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-white shadow-lg">
                <BookOpenIcon className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-white group-hover:text-blue-400 transition-colors">{lastOpenedDoc.name}</h3>
                <p className="text-sm text-slate-400">Resume where you left off</p>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/5 rounded-xl group-hover:bg-white/10 transition-colors">
                <PlayIcon className="w-5 h-5" />
                <span className="text-sm font-medium text-white">Continue</span>
              </div>
            </Link>
          </div>
        )}

        {/* Quick Actions */}
        <div className={`mb-8 transition-all duration-700 delay-300 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <Link
                  key={action.label}
                  to={action.to}
                  className="group flex items-center gap-4 p-4 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 rounded-2xl transition-all duration-300 hover:-translate-y-1"
                >
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.gradient} flex items-center justify-center text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-white group-hover:text-blue-400 transition-colors">{action.label}</h3>
                    <p className="text-sm text-slate-500">{action.desc}</p>
                  </div>
                  <ArrowRightIcon className="w-4 h-4" />
                </Link>
              )
            })}
          </div>
        </div>

        {/* Recent Activity */}
        {!loading && recentActivity.recentQuizzes.length > 0 && (
          <div className={`mb-8 transition-all duration-700 delay-400 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <h2 className="text-lg font-semibold text-white mb-4">Recent Activity</h2>
            <div className="bg-white/5 border border-white/5 rounded-2xl overflow-hidden">
              {recentActivity.recentQuizzes.slice(0, 3).map((quiz, i) => (
                <div 
                  key={quiz.id} 
                  className={`flex items-center justify-between p-4 ${i !== 2 ? 'border-b border-white/5' : ''} hover:bg-white/5 transition-colors`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
                      <QuizIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-white font-medium">Completed quiz</p>
                      <p className="text-sm text-slate-400">{quiz.documents?.name || 'Unknown document'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${quiz.score / quiz.total >= 0.7 ? 'text-emerald-400' : quiz.score / quiz.total >= 0.5 ? 'text-amber-400' : 'text-red-400'}`}>
                      {quiz.score}/{quiz.total}
                    </p>
                    <p className="text-xs text-slate-500">
                      {new Date(quiz.completed_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Processing Banner */}
        {processing > 0 && (
          <div className={`mb-8 flex items-center gap-4 p-5 bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 rounded-2xl animate-pulse ${mounted ? 'opacity-100' : 'opacity-0'}`}>
            <div className="flex-shrink-0">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                <SparklesIcon className="w-5 h-5" />
              </div>
            </div>
            <div className="flex-1">
              <p className="text-amber-400 font-medium">
                AI is processing {processing} document{processing > 1 ? 's' : ''}…
              </p>
              <p className="text-amber-400/70 text-sm">This usually takes 30-60 seconds</p>
            </div>
          </div>
        )}

        {/* Main Content */}
        {loading ? (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="h-7 bg-white/10 rounded w-40 animate-pulse" />
              <div className="h-5 bg-white/10 rounded w-24 animate-pulse" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => <SkeletonCard key={i} />)}
            </div>
          </div>
        ) : error ? (
          <div className="p-8 bg-red-500/10 border border-red-500/20 rounded-2xl text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-red-500/20 flex items-center justify-center">
              <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div className="text-red-400 text-lg font-medium mb-2">Failed to load data</div>
            <p className="text-red-400/70 mb-4">{error}</p>
            <button
              onClick={fetchData}
              className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl font-medium transition-colors"
            >
              Try Again
            </button>
          </div>
        ) : docs.length === 0 ? (
          <div className="relative">
            {/* Background glow */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-[400px] h-[400px] bg-violet-600/20 rounded-full blur-[120px]" />
            </div>
            
            <div className="relative text-center py-20">
              {/* Animated icon container */}
              <div className="relative w-24 h-24 mx-auto mb-8">
                <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-500/30 to-violet-500/30 blur-xl animate-pulse" />
                <div className="relative w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 border border-white/10 flex items-center justify-center backdrop-blur-sm">
                  <EmptyStateIcon className="w-10 h-10 text-slate-300" />
                </div>
                {/* Floating elements */}
                <div className="absolute -top-2 -right-2 w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-lg shadow-lg shadow-violet-500/30 animate-bounce">
                  ✨
                </div>
              </div>
              
              <h3 className="text-2xl font-bold text-white mb-3">Start Your Learning Journey</h3>
              <p className="text-slate-400 max-w-md mx-auto mb-8 text-lg leading-relaxed">
                Upload your first PDF and watch AI transform it into a complete study guide with summaries, quizzes, and flashcards.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link
                  to="/upload"
                  className="group relative inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white rounded-2xl font-semibold shadow-[0_8px_30px_-10px_rgba(139,92,246,0.5)] hover:shadow-[0_8px_40px_-10px_rgba(139,92,246,0.6)] transition-all duration-300 hover:-translate-y-1 overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                  <UploadIcon className="w-5 h-5 relative" />
                  <span className="relative">Upload your first PDF</span>
                </Link>
                
                <Link
                  to="/documents"
                  className="inline-flex items-center gap-2 px-6 py-4 text-slate-400 hover:text-white transition-colors"
                >
                  Browse examples
                  <ArrowRightIcon className="w-4 h-4" />
                </Link>
              </div>
              
              {/* Feature highlights */}
              <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <svg className="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  AI Summaries
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <svg className="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  Smart Quizzes
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <svg className="w-3 h-3 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  Flashcards
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className={`transition-all duration-700 delay-500 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">Recent Documents</h2>
              <Link to="/dashboard" className="text-sm text-slate-400 hover:text-white transition-colors">
                View all ({docs.length})
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {docs.slice(0, 8).map((doc, i) => (
                <div
                  key={doc.id}
                  className="animate-fade-up"
                  style={{ animationDelay: `${i * 50}ms` }}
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
