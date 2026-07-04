// services/analytics.js — analytics via custom API
import { getUserDocuments, getUserStats } from './documents'

export async function getUserAnalytics(_userId) {
  const [documents, stats] = await Promise.all([getUserDocuments(), getUserStats()])

  const quizScores = documents
    .filter(d => d.quiz_scores?.length > 0)
    .map(d => d.quiz_scores[0])

  const bestScore = quizScores.length > 0
    ? Math.max(...quizScores.map(s => Math.round((s.score / s.total) * 100)))
    : 0

  const studyDates = documents.map(d => new Date(d.created_at).toDateString())
  const studyStreak = calculateStudyStreak([...new Set(studyDates)])
  const totalPagesStudied = documents.reduce((sum, doc) => sum + (doc.page_count || 0), 0)

  return {
    totalDocuments: stats.totalDocs,
    completedDocuments: documents.filter(d => d.status === 'ready').length,
    processingDocuments: documents.filter(d => d.status === 'processing').length,
    errorDocuments: documents.filter(d => d.status === 'error').length,
    averageScore: stats.avgScore,
    bestScore,
    totalQuizzesTaken: stats.completedQuizzes,
    studyStreak,
    totalPagesStudied,
    documents,
    recentActivity: documents.slice(0, 5),
  }
}

function calculateStudyStreak(dates) {
  if (dates.length === 0) return 0
  const sorted = dates.sort((a, b) => new Date(b) - new Date(a))
  const today = new Date().toDateString()
  const yesterday = new Date(Date.now() - 86400000).toDateString()
  if (sorted[0] !== today && sorted[0] !== yesterday) return 0
  let streak = 1
  for (let i = 1; i < sorted.length; i++) {
    const diff = Math.floor((new Date(sorted[i - 1]) - new Date(sorted[i])) / 86400000)
    if (diff === 1) streak++
    else break
  }
  return streak
}
