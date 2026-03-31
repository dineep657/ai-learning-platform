// pages/QuizzesPage.jsx — All available quizzes
import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../supabase/AuthContext'
import { getUserDocuments } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'

const QuizIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const QuestionIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
)

const TrophyIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
  </svg>
)

export default function QuizzesPage() {
  const { user } = useAuth()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getUserDocuments(user.id)
      setDocs(data || [])
    } catch (err) {
      console.error('Error fetching documents:', err)
    } finally {
      setLoading(false)
    }
  }, [user.id])

  useEffect(() => {
    fetchDocs()
  }, [fetchDocs])

  // Get documents that have quizzes (ready status)
  const docsWithQuizzes = docs.filter(doc => {
    try {
      const content = doc.ai_content?.[0]
      if (!content?.quiz) return false
      const quiz = JSON.parse(content.quiz)
      return quiz && quiz.length > 0 && doc.status === 'ready'
    } catch (e) {
      return false
    }
  })

  // Get quiz info for each document
  const getQuizInfo = (doc) => {
    try {
      const content = doc.ai_content?.[0]
      const quiz = JSON.parse(content?.quiz || '[]')
      const questionCount = quiz.length
      
      // Get latest score
      const latestScore = doc.quiz_scores?.[0]
      const score = latestScore 
        ? Math.round((latestScore.score / latestScore.total) * 100)
        : null
      
      return { questionCount, score }
    } catch (e) {
      return { questionCount: 0, score: null }
    }
  }

  return (
    <AppLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-1">Quizzes</h1>
          <p className="text-slate-400">
            {docsWithQuizzes.length} quiz{docsWithQuizzes.length !== 1 ? 'zes' : ''} available
          </p>
        </div>

        {/* Quizzes Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white/5 rounded-2xl p-6 border border-white/5 animate-pulse">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-white/10" />
                  <div className="flex-1">
                    <div className="h-5 bg-white/10 rounded mb-2 w-3/4" />
                    <div className="h-4 bg-white/10 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : docsWithQuizzes.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-violet-500/20 flex items-center justify-center">
              <QuizIcon />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">No quizzes available</h2>
            <p className="text-slate-400 mb-8">Upload a document and wait for AI to generate quizzes</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {docsWithQuizzes.map((doc) => {
              const { questionCount, score } = getQuizInfo(doc)
              const displayName = doc.name.replace('.pdf', '').replace(/_/g, ' ')
              
              return (
                <Link
                  key={doc.id}
                  to={`/study/${doc.id}?tab=quiz`}
                  className="group bg-white/5 hover:bg-white/10 border border-white/5 hover:border-violet-500/30 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                      <QuizIcon />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-white truncate group-hover:text-violet-400 transition-colors">
                        {displayName}
                      </h3>
                      <p className="text-sm text-slate-400 truncate">
                        {displayName}
                      </p>
                      
                      <div className="flex items-center gap-3 mt-3">
                        <span className="flex items-center gap-1 px-3 py-1 bg-white/10 rounded-full text-sm text-slate-300">
                          <QuestionIcon />
                          {questionCount} questions
                        </span>
                        
                        {score !== null && (
                          <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm ${
                            score >= 70 
                              ? 'bg-emerald-500/20 text-emerald-400' 
                              : score >= 50 
                                ? 'bg-amber-500/20 text-amber-400' 
                                : 'bg-red-500/20 text-red-400'
                          }`}>
                            <TrophyIcon />
                            {score}%
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
