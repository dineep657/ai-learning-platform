// pages/ProfilePage.jsx — user progress and analytics page
import React, { useEffect, useState } from 'react'
import { useAuth } from '../supabase/AuthContext'
import { getUserAnalytics } from '../services/analytics'
import AppLayout from '../components/layout/AppLayout'
import { Card, Badge, ProgressBar, Button, StatCard, Spinner } from '../components/ui'

export default function ProfilePage() {
  const { user } = useAuth()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getUserAnalytics(user.id)
      .then(setAnalytics)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [user.id])

  if (loading) return (
    <AppLayout>
      <div className="flex items-center justify-center py-32">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" />
          <p className="text-muted text-sm animate-pulse">Loading analytics…</p>
        </div>
      </div>
    </AppLayout>
  )

  if (!analytics) return (
    <AppLayout>
      <div className="p-8 text-center text-muted">
        <p className="mb-4">Failed to load analytics.</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    </AppLayout>
  )

  const {
    totalDocuments, completedDocuments, processingDocuments,
    averageScore, bestScore, totalQuizzesTaken,
    studyStreak, totalPagesStudied, recentActivity
  } = analytics

  const streakEmoji = studyStreak >= 7 ? '🔥' : studyStreak >= 3 ? '⚡' : '📅'
  const initials = (user?.email || 'U').slice(0, 2).toUpperCase()

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8 animate-fade-up">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold text-brand-700 shrink-0"
            style={{ background: 'var(--brand-light)' }}>
            {initials}
          </div>
          <div>
            <h1 className="font-display text-2xl text-ink">{user?.email?.split('@')[0]}</h1>
            <p className="text-muted text-sm">{user?.email}</p>
          </div>
        </div>

        {/* Key stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <StatCard icon="📚" label="Total Documents" value={totalDocuments}       color="brand"  delay={0}   />
          <StatCard icon={streakEmoji} label="Day Streak"  value={`${studyStreak}d`}   color="amber"  delay={75}  />
          <StatCard icon="📊" label="Average Score"  value={`${averageScore}%`}    color="sky"    delay={150} />
          <StatCard icon="📄" label="Pages Studied"  value={totalPagesStudied}     color="green"  delay={225} />
        </div>

        {/* Two-col details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
          {/* Document progress */}
          <Card className="p-5">
            <h3 className="font-display text-base text-ink mb-4">Document Progress</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-muted">Completed</span>
                  <span className="font-semibold text-ink">{completedDocuments} / {totalDocuments}</span>
                </div>
                <ProgressBar value={completedDocuments} max={Math.max(totalDocuments, 1)} />
              </div>
              {processingDocuments > 0 && (
                <div>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="text-muted">Processing</span>
                    <span className="font-semibold text-amber-600">{processingDocuments}</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden bg-gray-100">
                    <div className="h-full rounded-full bg-amber-400 transition-all duration-700"
                      style={{ width: `${(processingDocuments / Math.max(totalDocuments,1)) * 100}%` }} />
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Quiz stats */}
          <Card className="p-5">
            <h3 className="font-display text-base text-ink mb-4">Quiz Performance</h3>
            <div className="space-y-3">
              {[
                { label: 'Quizzes taken',  value: totalQuizzesTaken, variant: 'brand' },
                { label: 'Best score',     value: `${bestScore}%`,   variant: 'success' },
                { label: 'Average score',  value: `${averageScore}%`,variant: 'default' },
              ].map(row => (
                <div key={row.label} className="flex items-center justify-between py-1 border-b last:border-0"
                  style={{ borderColor: 'var(--border)' }}>
                  <span className="text-sm text-muted">{row.label}</span>
                  <Badge variant={row.variant}>{row.value}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Recent activity */}
        <Card className="p-5">
          <h3 className="font-display text-base text-ink mb-4">Recent Activity</h3>
          {recentActivity.length > 0 ? (
            <div className="space-y-2.5">
              {recentActivity.map((doc) => (
                <div key={doc.id}
                  className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center text-base shrink-0">📄</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink truncate">
                      {doc.name.replace(/\.pdf$/i,'').replace(/_/g,' ')}
                    </p>
                    <p className="text-xs text-muted">
                      {new Date(doc.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
                    </p>
                  </div>
                  <Badge variant={doc.status === 'ready' ? 'success' : doc.status === 'processing' ? 'warning' : 'error'}>
                    {doc.status}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted">
              <p className="text-sm mb-3">No activity yet.</p>
              <Button variant="primary" size="sm" onClick={() => window.location.href='/upload'}>
                Upload a document
              </Button>
            </div>
          )}
        </Card>
      </div>
    </AppLayout>
  )
}