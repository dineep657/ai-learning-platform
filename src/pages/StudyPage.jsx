// pages/StudyPage.jsx — per-document study page
import React, { useEffect, useState } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, MessageSquare, Send, Bot, User, Loader2 } from 'lucide-react'
import { getDocument, retryDocument, getDocumentFileUrl } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import SummaryTab    from '../components/study/SummaryTab'
import QuizTab       from '../components/study/QuizTab'
import FlashcardsTab from '../components/study/FlashcardsTab'
import NotesTab      from '../components/study/NotesTab'
import PageTransition from '../components/ui/PageTransition'

const TABS = [
  { id: 'summary',    label: 'Summary',    icon: '📝' },
  { id: 'quiz',       label: 'Quiz',       icon: '✏️' },
  { id: 'flashcards', label: 'Flashcards', icon: '🃏' },
  { id: 'notes',      label: 'Notes',      icon: '🗒️' },
  { id: 'chat',       label: 'AI Chat',    icon: '💬' },
  { id: 'pdf',        label: 'View PDF',   icon: '📄' },
]

const API_URL = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001'
function chatHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

const SUGGESTIONS = [
  'What are the main topics?',
  'Summarize the key points',
  'What should I focus on for the quiz?',
  'Explain the most important concept',
]

function InlineChat({ documentId, docName, messages, setMessages }) {
  const [input, setInput] = React.useState('')
  const [sending, setSending] = React.useState(false)
  const bottomRef = React.useRef(null)
  const inputRef = React.useRef(null)

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = React.useCallback(async (text) => {
    const msg = text || input.trim()
    if (!msg || sending) return
    setInput('')
    setSending(true)
    setMessages(prev => [...prev, { role: 'user', content: msg, id: Date.now() }])
    try {
      const res = await fetch(`${API_URL}/documents/${documentId}/chat`, {
        method: 'POST',
        headers: { ...chatHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.answer,
        grounded: data.grounded,
        sources: data.sources,
        id: Date.now() + 1,
      }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: `Error: ${err.message}`, id: Date.now() + 1, error: true }])
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }, [input, sending, documentId])

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  return (
    <div className="flex flex-col rounded-2xl border border-white/[0.08] overflow-hidden bg-white/[0.02]" style={{ height: 'calc(100vh - 320px)', minHeight: '480px' }}>
      {/* Chat header */}
      <div className="flex items-center gap-3 px-5 py-3.5 border-b border-white/5 bg-white/[0.02] shrink-0">
        <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center">
          <Bot size={15} className="text-violet-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">AI Tutor</p>
          <p className="text-xs text-slate-500 truncate max-w-xs">Answering about: {docName}</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-emerald-400 text-xs font-medium">Online</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-8">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-violet-500/20 flex items-center justify-center mb-4">
              <Bot size={24} className="text-violet-400" />
            </div>
            <p className="text-white font-medium mb-1">Ask me anything about this document</p>
            <p className="text-slate-500 text-sm mb-6">I have access to the summary, key points, and quiz topics.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-sm">
              {SUGGESTIONS.map(s => (
                <button key={s} onClick={() => send(s)}
                  className="p-2.5 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] hover:border-violet-500/30 rounded-xl text-xs text-slate-300 text-left transition-colors">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <AnimatePresence initial={false}>
              {messages.map(msg => (
                <motion.div key={msg.id}
                  initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-violet-500/20 text-violet-400' : 'bg-blue-500/20 text-blue-400'}`}>
                    {msg.role === 'user' ? <User size={12} /> : <Bot size={12} />}
                  </div>
                  <div className={`max-w-[78%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-violet-600/20 border border-violet-500/20 text-white rounded-tr-sm'
                      : msg.error
                        ? 'bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-tl-sm'
                        : 'bg-white/[0.05] border border-white/[0.08] text-slate-200 rounded-tl-sm'
                  }`}>
                    {msg.content}
                    {msg.sources?.length > 0 && (
                      <details className="mt-2 pt-2 border-t border-white/10">
                        <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-400 select-none">
                          {msg.sources.length} source section{msg.sources.length > 1 ? 's' : ''} used
                        </summary>
                        <div className="mt-1.5 space-y-1">
                          {msg.sources.map(s => (
                            <p key={s.index} className="text-xs text-slate-500 italic leading-relaxed">
                              §{s.index + 1}: {s.preview}
                            </p>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {sending && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-blue-500/20 flex items-center justify-center shrink-0">
                  <Bot size={12} className="text-blue-400" />
                </div>
                <div className="px-3.5 py-2.5 bg-white/[0.05] border border-white/[0.08] rounded-xl rounded-tl-sm">
                  <div className="flex gap-1">
                    {[0,1,2].map(i => (
                      <motion.span key={i} className="w-1.5 h-1.5 rounded-full bg-slate-400"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }} />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-white/5 shrink-0">
        <div className="flex gap-2 items-end">
          <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey}
            placeholder="Ask anything about this document…" rows={1}
            className="flex-1 px-3.5 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder-slate-500 focus:border-violet-500/50 focus:outline-none resize-none transition-colors"
            style={{ maxHeight: '100px' }} />
          <button onClick={() => send()} disabled={!input.trim() || sending}
            className="p-2.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-colors shrink-0">
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
        <p className="text-xs text-slate-600 mt-1.5 text-center">Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  )
}

function PDFViewer({ storagePath }) {
  const url = getDocumentFileUrl(storagePath)
  if (!url) return (
    <div className="text-center py-16 text-slate-400">
      <p>PDF file not available.</p>
    </div>
  )
  return (
    <div className="w-full rounded-2xl overflow-hidden border border-white/10 bg-white/[0.02]">
      <iframe
        src={url}
        title="PDF Viewer"
        className="w-full"
        style={{ height: 'calc(100vh - 280px)', minHeight: '500px' }}
      />
    </div>
  )
}

export default function StudyPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'summary')
  const [retrying, setRetrying] = useState(false)
  const [chatMessages, setChatMessages] = useState([])
  const pollRef = React.useRef(null)

  const load = React.useCallback(() => {
    getDocument(id)
      .then(setDoc)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { load() }, [load])

  // Poll while processing
  useEffect(() => {
    if (doc?.status === 'processing') {
      pollRef.current = setInterval(load, 4000)
    } else {
      clearInterval(pollRef.current)
    }
    return () => clearInterval(pollRef.current)
  }, [doc?.status, load])

  const handleRetry = async () => {
    setRetrying(true)
    try {
      await retryDocument(id)
      setDoc(d => ({ ...d, status: 'processing', error_message: null }))
    } catch (err) {
      alert('Retry failed: ' + err.message)
    } finally {
      setRetrying(false)
    }
  }

  if (loading) return (
    <AppLayout>
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
      </div>
    </AppLayout>
  )

  if (error || !doc) return (
    <AppLayout>
      <div className="p-8 max-w-xl mx-auto">
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-sm text-rose-400 mb-4">
          {error || 'Document not found.'}
        </div>
        <button onClick={() => navigate('/dashboard')}
          className="text-slate-400 hover:text-white transition-colors text-sm">
          ← Back to dashboard
        </button>
      </div>
    </AppLayout>
  )

  if (doc?.status === 'error') return (
    <AppLayout>
      <div className="flex flex-col items-center justify-center py-32 gap-5 max-w-md mx-auto text-center px-6">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/20 flex items-center justify-center text-3xl">⚠️</div>
        <div>
          <h2 className="text-xl font-bold text-white mb-2">Processing Failed</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            {doc.error_message || 'AI processing encountered an error.'}
          </p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleRetry} disabled={retrying}
            className="btn btn-primary px-6 py-2.5 text-sm flex items-center gap-2">
            {retrying
              ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Retrying…</>
              : '🔄 Retry Processing'
            }
          </button>
          <button onClick={() => navigate('/dashboard')}
            className="px-6 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 rounded-xl text-sm transition-colors">
            ← Dashboard
          </button>
        </div>
      </div>
    </AppLayout>
  )

  if (doc?.status === 'processing') return (
    <AppLayout>
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <div className="w-10 h-10 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
        <p className="text-white font-medium">AI is generating your study materials…</p>
        <p className="text-slate-500 text-sm">Usually 20–60 seconds. Page auto-refreshes.</p>
        <button onClick={() => navigate('/dashboard')}
          className="text-slate-400 hover:text-white transition-colors text-sm mt-2">
          ← Back to dashboard
        </button>
      </div>
    </AppLayout>
  )

  const aiContent = Array.isArray(doc.ai_content) ? doc.ai_content[0] || {} : doc.ai_content || {}

  const safeParse = (str) => {
    if (!str) return null
    try { return typeof str === 'string' ? JSON.parse(str) : str }
    catch { return null }
  }

  const summary    = safeParse(aiContent.summary)
  const quiz       = safeParse(aiContent.quiz)
  const flashcards = safeParse(aiContent.flashcards)
  const displayName = doc.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')

  return (
    <AppLayout>
      <PageTransition>
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Back + header */}
        <div className="mb-7">
          <button onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1.5 text-slate-400 hover:text-white text-sm transition-colors mb-5">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Dashboard
          </button>

          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-violet-500/20 flex items-center justify-center text-xl shrink-0">
                📄
              </div>
              <div>
                <h1 className="text-xl font-bold text-white leading-snug">{displayName}</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {new Date(doc.created_at).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/15 text-emerald-400 text-xs font-medium rounded-full border border-emerald-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Ready
            </span>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={() => navigate(`/chat/${doc.id}`)}
              className="flex items-center gap-2 px-4 py-2 bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/20 text-violet-400 rounded-xl text-xs font-semibold transition-colors">
              <MessageSquare size={14} />
              Chat with AI
            </motion.button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-white/[0.04] border border-white/[0.08] rounded-xl mb-7 overflow-x-auto">
          {TABS.map(tab => (
            <motion.button key={tab.id}
              whileHover={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-[10px] text-sm font-medium transition-all duration-150 whitespace-nowrap
                ${activeTab === tab.id ? 'bg-white/10 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}>
              <span>{tab.icon}</span>{tab.label}
            </motion.button>
          ))}
        </div>

        {/* Content */}
        <div>
          {activeTab === 'summary'    && <SummaryTab    summary={summary} />}
          {activeTab === 'quiz'       && <QuizTab       quiz={quiz} documentId={doc.id} />}
          {activeTab === 'flashcards' && <FlashcardsTab flashcards={flashcards} />}
          {activeTab === 'notes'      && <NotesTab      documentId={doc.id} />}
          {activeTab === 'chat'       && <InlineChat    documentId={doc.id} docName={displayName} messages={chatMessages} setMessages={setChatMessages} />}
          {activeTab === 'pdf'        && <PDFViewer     storagePath={doc.storage_path} />}
        </div>
      </div>
      </PageTransition>
    </AppLayout>
  )
}
