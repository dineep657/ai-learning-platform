// pages/StudyPage.jsx — per-document study page with summary/quiz/flashcards/notes
import React, { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getDocument } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import SummaryTab    from '../components/study/SummaryTab'
import QuizTab       from '../components/study/QuizTab'
import FlashcardsTab from '../components/study/FlashcardsTab'
import NotesTab      from '../components/study/NotesTab'
import { Tabs, Spinner, Badge, Button } from '../components/ui'

const TABS = [
  { id: 'summary',    label: 'Summary',    icon: '📝' },
  { id: 'quiz',       label: 'Quiz',       icon: '✏️' },
  { id: 'flashcards', label: 'Flashcards', icon: '🃏' },
  { id: 'notes',      label: 'Notes',      icon: '🗒️' },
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

  if (loading) return (
    <AppLayout>
      <div className="flex items-center justify-center py-32"><Spinner size="lg" /></div>
    </AppLayout>
  )

  if (error || !doc) return (
    <AppLayout>
      <div className="p-8 max-w-xl mx-auto">
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-xl text-sm text-rose-600 mb-4">
          {error || 'Document not found.'}
        </div>
        <Button variant="ghost" onClick={() => navigate('/dashboard')}>← Back</Button>
      </div>
    </AppLayout>
  )

  if (doc.status !== 'ready') return (
    <AppLayout>
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <Spinner size="lg" />
        <p className="text-muted text-sm">AI is processing this document…</p>
        <Button variant="ghost" onClick={() => navigate('/dashboard')}>← Back to dashboard</Button>
      </div>
    </AppLayout>
  )

  const aiContent = doc.ai_content || {}
  const safeParse = (str) => {
    if (!str) return null
    try { return typeof str === 'string' ? JSON.parse(str) : str } catch { return null }
  }
  const summary    = safeParse(aiContent.summary)
  const quiz       = safeParse(aiContent.quiz)
  const flashcards = safeParse(aiContent.flashcards)
  const displayName = doc.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-4xl mx-auto">
        {/* Breadcrumb + header */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/dashboard')}
            className="text-xs text-muted hover:text-ink flex items-center gap-1.5 mb-4 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Dashboard
          </button>

          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center text-xl shrink-0 mt-0.5">
                📄
              </div>
              <div>
                <h1 className="font-display text-xl text-ink leading-snug">{displayName}</h1>
                <p className="text-xs text-muted mt-0.5">
                  Uploaded {new Date(doc.created_at).toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}
                </p>
              </div>
            </div>
            <Badge variant="success" dot>Ready</Badge>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-7 overflow-x-auto">
          <Tabs tabs={TABS} active={activeTab} onChange={setActiveTab} />
        </div>

        {/* Content */}
        <div key={activeTab}>
          {activeTab === 'summary'    && <SummaryTab    summary={summary} />}
          {activeTab === 'quiz'       && <QuizTab       quiz={quiz} documentId={doc.id} />}
          {activeTab === 'flashcards' && <FlashcardsTab flashcards={flashcards} />}
          {activeTab === 'notes'      && <NotesTab      documentId={doc.id} />}
        </div>
      </div>
    </AppLayout>
  )
}