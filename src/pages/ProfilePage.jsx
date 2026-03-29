// pages/ProfilePage.jsx — user profile with analytics and progress tracking
import React, { useEffect, useState } from 'react'
import { useAuth } from '../supabase/AuthContext'
import { getUserAnalytics } from '../services/analytics'
import AppLayout from '../components/layout/AppLayout'
import { Card, Badge, ProgressBar, Button } from '../components/ui'

export default function ProfilePage() {
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const data = await getUserAnalytics(user.id)
        setAnalytics(data)
      } catch (err) {
        console.error('Failed to load analytics:', err)
      } finally {
        setLoading(false)
      }
    }
    loadAnalytics()
  }, [user.id])

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full py-32">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-2 border-neutral-200 border-t-primary-500 rounded-full mx-auto mb-4"></div>
            <p className="text-neutral-600">Loading your analytics...</p>
          </div>
        </div>
      </AppLayout>
    )
  }

  if (!analytics) {
    return (
      <AppLayout>
        <div className="p-8">
          <div className="text-center">
            <p className="text-neutral-600">Failed to load analytics</p>
            <Button onClick={() => window.location.reload()} className="mt-4">Try Again</Button>
          </div>
        </div>
      </AppLayout>
    )
  }

  const {
    totalDocuments,
    completedDocuments,
    processingDocuments,
    averageScore,
    bestScore,
    totalQuizzesTaken,
    studyStreak,
    totalPagesStudied,
    recentActivity
  } = analytics

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-4xl font-bold text-neutral-900 mb-2">Your Progress</h1>
          <p className="text-neutral-600 text-lg">
            Track your learning journey and achievements
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="p-6 text-center">
            <div className="text-3xl mb-3">📚</div>
            <h3 className="font-display text-2xl font-bold text-neutral-900">{totalDocuments}</h3>
            <p className="text-neutral-600 text-sm mt-1">Total Documents</p>
          </Card>

          <Card className="p-6 text-center">
            <div className="text-3xl mb-3">🔥</div>
            <h3 className="font-display text-2xl font-bold text-neutral-900">{studyStreak}</h3>
            <p className="text-neutral-600 text-sm mt-1">Day Streak</p>
          </Card>

          <Card className="p-6 text-center">
            <div className="text-3xl mb-3">📊</div>
            <h3 className="font-display text-2xl font-bold text-neutral-900">{averageScore}%</h3>
            <p className="text-neutral-600 text-sm mt-1">Average Score</p>
          </Card>

          <Card className="p-6 text-center">
            <div className="text-3xl mb-3">📄</div>
            <h3 className="font-display text-2xl font-bold text-neutral-900">{totalPagesStudied}</h3>
            <p className="text-neutral-600 text-sm mt-1">Pages Studied</p>
          </Card>
        </div>

        {/* Progress Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <Card className="p-6">
            <h3 className="font-display text-xl font-bold text-neutral-900 mb-4">Document Status</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-neutral-600">Completed</span>
                  <span className="font-semibold text-neutral-900">{completedDocuments}</span>
                </div>
                <ProgressBar value={completedDocuments} max={totalDocuments} />
              </div>
              
              {processingDocuments > 0 && (
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-neutral-600">Processing</span>
                    <span className="font-semibold text-neutral-900">{processingDocuments}</span>
                  </div>
                  <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                    <div className="h-full bg-warning-500 rounded-full" style={{ width: `${(processingDocuments / totalDocuments) * 100}%` }}></div>
                  </div>
                </div>
              )}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-display text-xl font-bold text-neutral-900 mb-4">Quiz Performance</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-neutral-600">Quizzes Taken</span>
                <Badge variant="primary">{totalQuizzesTaken}</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-neutral-600">Best Score</span>
                <Badge variant="success">{bestScore}%</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-neutral-600">Average Score</span>
                <Badge variant="default">{averageScore}%</Badge>
              </div>
            </div>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="p-6">
          <h3 className="font-display text-xl font-bold text-neutral-900 mb-4">Recent Activity</h3>
          {recentActivity.length > 0 ? (
            <div className="space-y-3">
              {recentActivity.map((doc, index) => (
                <div key={doc.id} className="flex items-center justify-between p-3 bg-neutral-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center text-primary-600">
                      📄
                    </div>
                    <div>
                      <h4 className="font-semibold text-neutral-900 text-sm">
                        {doc.name.replace('.pdf', '').replace(/_/g, ' ')}
                      </h4>
                      <p className="text-neutral-600 text-xs">
                        {new Date(doc.created_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                  <Badge 
                    variant={doc.status === 'ready' ? 'success' : doc.status === 'processing' ? 'warning' : 'error'}
                    className="text-xs"
                  >
                    {doc.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-neutral-600">No recent activity</p>
              <Button 
                variant="primary" 
                className="mt-4"
                onClick={() => window.location.href = '/upload'}
              >
                Upload Your First Document
              </Button>
            </div>
          )}
        </Card>
      </div>
    </AppLayout>
  )
}
