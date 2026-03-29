// services/analytics.js — user progress tracking and analytics
import { supabase } from '../supabase/client'

/**
 * Gets comprehensive user analytics including documents, scores, and study time
 */
export async function getUserAnalytics(userId) {
  const { data: documents, error: docsError } = await supabase
    .from('documents')
    .select('id, name, status, created_at, page_count, quiz_scores(score, total, completed_at)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (docsError) throw new Error(docsError.message)

  // Calculate analytics
  const totalDocuments = documents.length
  const completedDocuments = documents.filter(d => d.status === 'ready').length
  const processingDocuments = documents.filter(d => d.status === 'processing').length
  const errorDocuments = documents.filter(d => d.status === 'error').length
  
  // Quiz analytics
  const quizScores = documents
    .filter(d => d.quiz_scores && d.quiz_scores.length > 0)
    .map(d => d.quiz_scores[0])
  
  const averageScore = quizScores.length > 0 
    ? Math.round(quizScores.reduce((sum, score) => sum + (score.score / score.total) * 100, 0) / quizScores.length)
    : 0
  
  const bestScore = quizScores.length > 0 
    ? Math.max(...quizScores.map(s => (s.score / s.total) * 100))
    : 0
  
  const totalQuizzesTaken = quizScores.length
  
  // Study streak (consecutive days with activity)
  const studyDates = documents.map(d => new Date(d.created_at).toDateString())
  const uniqueDates = [...new Set(studyDates)]
  const studyStreak = calculateStudyStreak(uniqueDates)
  
  // Total pages studied
  const totalPagesStudied = documents.reduce((sum, doc) => sum + (doc.page_count || 0), 0)
  
  return {
    totalDocuments,
    completedDocuments,
    processingDocuments,
    errorDocuments,
    averageScore,
    bestScore,
    totalQuizzesTaken,
    studyStreak,
    totalPagesStudied,
    documents,
    recentActivity: documents.slice(0, 5)
  }
}

/**
 * Calculates consecutive study streak
 */
function calculateStudyStreak(dates) {
  if (dates.length === 0) return 0
  
  const sortedDates = dates.sort((a, b) => new Date(b) - new Date(a))
  const today = new Date().toDateString()
  const yesterday = new Date(Date.now() - 86400000).toDateString()
  
  let streak = 0
  
  // Check if user studied today or yesterday
  if (sortedDates[0] === today || sortedDates[0] === yesterday) {
    streak = 1
    
    // Count consecutive days
    for (let i = 1; i < sortedDates.length; i++) {
      const currentDate = new Date(sortedDates[i - 1])
      const prevDate = new Date(sortedDates[i])
      const dayDiff = Math.floor((currentDate - prevDate) / 86400000)
      
      if (dayDiff === 1) {
        streak++
      } else {
        break
      }
    }
  }
  
  return streak
}

/**
 * Tracks user activity for analytics
 */
export async function trackUserActivity(userId, activity, documentId = null) {
  const { error } = await supabase
    .from('user_activity')
    .insert({
      user_id: userId,
      activity_type: activity,
      document_id: documentId,
      created_at: new Date().toISOString()
    })
  
  if (error) console.error('Activity tracking failed:', error)
}

/**
 * Gets user's learning progress over time
 */
export async function getProgressOverTime(userId, days = 30) {
  const startDate = new Date(Date.now() - days * 86400000).toISOString()
  
  const { data, error } = await supabase
    .from('documents')
    .select('created_at, status, quiz_scores(score, total)')
    .eq('user_id', userId)
    .gte('created_at', startDate)
    .order('created_at', { ascending: true })
  
  if (error) throw new Error(error.message)
  
  return data
}
