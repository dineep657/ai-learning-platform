// pages/DocumentChatPage.jsx — Chat with document AI
import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, ArrowLeft, Bot, User, Loader2, FileText } from 'lucide-react'
import AppLayout from '../components/layout/AppLayout'
import PageTransition from '../components/ui/PageTransition'
import { getDocument } from '../services/documents'
import { useToast } from '../components/ui/ToastProvider'

const API = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001'
function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

const SUGGESTIONS = [
  'What are the main topics covered?',
  'Summarize the key points',
  'What should I focus on for the quiz?',
  'Explain the most important concept',
]

export default function DocumentChatPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const bottomRef = useRef(null)
  const inputRef = useRef(null)

  const [doc, setDoc] = useState(null)
  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    getDocument(id)
      .then(setDoc)
      .catch(() => toast.error('Document not found'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = useCallback(async (text) => {
    const msg = text || input.trim()
    if (!msg || sending) return
    setInput('')
    setSending(true)

    const userMsg = { role: 'user', content: msg, id: Date.now() }
    setMessages(prev => [...prev, userMsg])

    try {
      const res = await fetch(`${API}/documents/${id}/chat`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to get response')
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.answer,
        grounded: data.grounded,
        sources: data.sources,
        id: Date.now() + 1,
      }])
    } catch (err) {
      toast.error(err.message)
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I could not process that. Please try again.', id: Date.now() + 1, error: true }])
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }, [input, sending, messages, id])

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  const docName = doc?.name?.replace(/\.pdf$/i, '').replace(/_/g, ' ') || 'Document'

  return (
    <AppLayout>
      <PageTransition>
        <div className="flex flex-col h-[calc(100vh-0px)] lg:h-screen max-h-screen">
          {/* Header */}
          <div className="flex items-center gap-4 px-6 py-4 border-b border-white/5 bg-slate-900/50 backdrop-blur-sm shrink-0">
            <button onClick={() => navigate(`/study/${id}`)}
              className="p-2 rounded-xl hover:bg-white/5 text-slate-400 hover:text-white transition-colors">
              <ArrowLeft size={18} />
            </button>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-violet-500/20 flex items-center justify-center shrink-0">
              <FileText size={16} className="text-violet-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-semibold text-white text-sm truncate">{docName}</h1>
              <p className="text-xs text-slate-500">AI Chat Assistant</p>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-400 text-xs font-medium">Online</span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 size={24} className="text-violet-400 animate-spin" />
              </div>
            ) : messages.length === 0 ? (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center justify-center py-12 text-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/20 to-blue-500/20 border border-violet-500/20 flex items-center justify-center mb-4">
                  <Bot size={28} className="text-violet-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Chat with your document</h3>
                <p className="text-slate-400 text-sm max-w-sm mb-8">
                  Ask any question about "{docName}" and I'll answer based on its content.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-md">
                  {SUGGESTIONS.map(s => (
                    <motion.button key={s} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      onClick={() => sendMessage(s)}
                      className="p-3 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] hover:border-violet-500/30 rounded-xl text-sm text-slate-300 text-left transition-colors">
                      {s}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <>
                <AnimatePresence initial={false}>
                  {messages.map(msg => (
                    <motion.div key={msg.id}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        msg.role === 'user'
                          ? 'bg-violet-500/20 text-violet-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                      </div>
                      <div className={`max-w-[75%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-violet-600/20 border border-violet-500/20 text-white rounded-tr-sm'
                          : msg.error
                            ? 'bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-tl-sm'
                            : 'bg-white/[0.05] border border-white/[0.08] text-slate-200 rounded-tl-sm'
                      }`}>
                        {msg.content}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {sending && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    className="flex gap-3">
                    <div className="w-8 h-8 rounded-xl bg-blue-500/20 flex items-center justify-center shrink-0">
                      <Bot size={14} className="text-blue-400" />
                    </div>
                    <div className="px-4 py-3 bg-white/[0.05] border border-white/[0.08] rounded-2xl rounded-tl-sm">
                      <div className="flex gap-1">
                        {[0, 1, 2].map(i => (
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
          <div className="px-6 py-4 border-t border-white/5 bg-slate-900/50 backdrop-blur-sm shrink-0">
            <div className="flex gap-3 items-end">
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Ask anything about this document…"
                rows={1}
                className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder-slate-500 focus:border-violet-500/50 focus:outline-none resize-none transition-colors"
                style={{ maxHeight: '120px' }}
              />
              <motion.button
                whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                onClick={() => sendMessage()}
                disabled={!input.trim() || sending}
                className="p-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl transition-colors shrink-0">
                {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </motion.button>
            </div>
            <p className="text-xs text-slate-600 mt-2 text-center">Press Enter to send · Shift+Enter for new line</p>
          </div>
        </div>
      </PageTransition>
    </AppLayout>
  )
}
