// pages/StudyPage.jsx — per-document study page with tabbed interface
import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getDocument } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import SummaryTab from '../components/study/SummaryTab'
import QuizTab from '../components/study/QuizTab'
import FlashcardsTab from '../components/study/FlashcardsTab'
import { Tabs, Spinner, Badge, Button } from '../components/ui'

const TABS = [
  { id: 'summary', label: 'Summary', icon: '📝' },
  { id: 'quiz', label: 'Quiz', icon: '✏️' },
  { id: 'flashcards', label: 'Flashcards', icon: '🃏' },
]

export default function StudyPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('summary')

  useEffect(() => {
    async function load() {
      try {
        const data = await getDocument(id)
        setDoc(data)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id])

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-full py-32">
          <Spinner size="lg" />
        </div>
      </AppLayout>
    )
  }

  if (error || !doc) {
    return (
      <AppLayout>
        <div className="p-8">
          <div className="p-4 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
            {error || 'Document not found.'}
          </div>
          <Button variant="ghost" className="mt-4" onClick={() => navigate('/dashboard')}>
            ← Back to dashboard
          </Button>
        </div>
      </AppLayout>
    )
  }

  if (doc.status !== 'ready') {
    return (
      <AppLayout>
        <div className="p-8 flex flex-col items-center justify-center py-32 gap-4">
          <Spinner size="lg" />
          <p className="text-muted text-sm">AI is still processing this document…</p>
          <Button variant="ghost" onClick={() => navigate('/dashboard')}>← Back to dashboard</Button>
        </div>
      </AppLayout>
    )
  }

  // Parse AI content (stored as JSON strings in Supabase)
  const aiContent = doc.ai_content || {}
  const summary = aiContent.summary ? JSON.parse(aiContent.summary) : null
  const quiz = aiContent.quiz ? JSON.parse(aiContent.quiz) : null
  const flashcards = aiContent.flashcards ? JSON.parse(aiContent.flashcards) : null
  const displayName = doc.name.replace('.pdf', '').replace(/_/g, ' ')

  return (
    <AppLayout>
      <div className="p-8 max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-sm text-muted hover:text-ink transition-colors mb-4 flex items-center gap-1"
          >
            ← Dashboard
          </button>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="font-display text-2xl font-medium text-ink leading-snug">
                {displayName}
              </h1>
              <p className="text-muted text-sm mt-1">
                Uploaded {new Date(doc.created_at).toLocaleDateString('en-IN', {
                  day: 'numeric', month: 'long', year: 'numeric'
                })}
              </p>
            </div>
            <Badge variant="success">Ready</Badge>
          </div>
        </div>

        {/* Tab bar */}
        <div className="mb-8">
          <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />
        </div>

        {/* Tab content */}
        <div>
          {activeTab === 'summary' && <SummaryTab summary={summary} />}
          {activeTab === 'quiz' && <QuizTab quiz={quiz} documentId={doc.id} />}
          {activeTab === 'flashcards' && <FlashcardsTab flashcards={flashcards} />}
        </div>
      </div>
    </AppLayout>
  )
}
