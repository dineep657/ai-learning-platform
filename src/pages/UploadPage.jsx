import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Upload, FileText, AlertCircle, Sparkles, BookOpen, Brain } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import AppLayout from '../components/layout/AppLayout'
import PageTransition from '../components/ui/PageTransition'
import { useToast } from '../components/ui/ToastProvider'

const MAX_MB = 20
const API = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001'

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

export default function UploadPage() {
  const { getAuthToken } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const inputRef = useRef(null)
  const pollRef = useRef(null)

  const [file, setFile] = useState(null)
  const [drag, setDrag] = useState(false)
  const [stage, setStage] = useState('idle') // idle | uploading | processing | done | error
  const [pct, setPct] = useState(0)
  const [statusMsg, setStatusMsg] = useState('')
  const [error, setError] = useState(null)
  const [docId, setDocId] = useState(null)

  // Clean up polling on unmount
  useEffect(() => () => clearInterval(pollRef.current), [])

  const validate = (f) => {
    if (f.type !== 'application/pdf') return 'Only PDF files are supported.'
    if (f.size > MAX_MB * 1024 * 1024) return `File must be under ${MAX_MB}MB.`
    return null
  }

  const handleFile = (f) => {
    if (!f) return
    const err = validate(f)
    if (err) { setError(err); return }
    setError(null); setFile(f)
  }

  const onDrop = (e) => {
    e.preventDefault(); setDrag(false)
    handleFile(e.dataTransfer.files[0])
  }

  const startPolling = (id) => {
    setDocId(id)
    setStage('processing')
    setStatusMsg('AI is generating your study materials…')
    setPct(40)

    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${API}/documents/${id}/status`, { headers: authHeaders() })
        if (!res.ok) return
        const { status, progress, error_message } = await res.json()

        if (status === 'ready') {
          clearInterval(pollRef.current)
          setPct(100); setStatusMsg('Done! Redirecting…'); setStage('done')
          setTimeout(() => navigate(`/study/${id}`), 800)
        } else if (status === 'error') {
          clearInterval(pollRef.current)
          setError(error_message || 'AI processing failed. Please try again.')
          setStage('error')
        } else {
          setPct(p => Math.min(95, p + 3))
        }
      } catch { /* network hiccup, keep polling */ }
    }, 3000)
  }

  const handleUpload = async () => {
    if (!file) return
    setError(null); setStage('uploading'); setPct(10)
    setStatusMsg('Uploading PDF…')

    try {
      const formData = new FormData()
      formData.append('pdf', file)

      const res = await fetch(`${API}/documents/upload`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Upload failed')
      }

      const { documentId } = await res.json()
      setPct(30); setStatusMsg('Processing started…')
      startPolling(documentId)
    } catch (err) {
      setError(err.message || 'Upload failed.')
      setStage('error')
    }
  }

  const reset = () => {
    clearInterval(pollRef.current)
    setFile(null); setStage('idle'); setPct(0)
    setStatusMsg(''); setError(null); setDocId(null)
  }

  const isActive = stage === 'uploading' || stage === 'processing'

  return (
    <AppLayout>
      <PageTransition>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Upload PDF</h1>
          <p className="text-slate-400">AI generates a summary, quiz, and flashcards automatically.</p>
        </div>

        {/* Drop zone */}
        <motion.div
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          onClick={() => !isActive && inputRef.current?.click()}
          animate={{ borderColor: drag ? '#8b5cf6' : file ? '#10b981' : 'rgba(255,255,255,0.15)' }}
          className={`relative border-2 border-dashed rounded-2xl flex flex-col items-center justify-center py-16 px-8 transition-colors duration-200 mb-5
            ${isActive ? 'pointer-events-none opacity-60' : 'cursor-pointer'}
            ${drag ? 'bg-violet-500/10' : file && !isActive ? 'bg-emerald-500/5' : 'bg-white/[0.02] hover:bg-violet-500/5'}`}
        >
          <input ref={inputRef} type="file" accept=".pdf,application/pdf"
            className="hidden" onChange={e => handleFile(e.target.files[0])} disabled={isActive} />

          <div className="mb-4 text-slate-400">
            {isActive ? <Brain size={40} className="text-violet-400 animate-pulse" /> :
             file ? <FileText size={40} className="text-emerald-400" /> :
             drag ? <Upload size={40} className="text-violet-400" /> :
             <Upload size={40} />}
          </div>

          {file ? (
            <div className="text-center">
              <p className="font-semibold text-emerald-400 mb-1 max-w-xs truncate">{file.name}</p>
              <p className="text-sm text-slate-400">{(file.size / 1024 / 1024).toFixed(2)} MB · PDF</p>
              {!isActive && (
                <button onClick={e => { e.stopPropagation(); reset() }}
                  className="mt-3 text-xs text-rose-400 hover:text-rose-300 transition-colors">
                  Remove file
                </button>
              )}
            </div>
          ) : (
            <div className="text-center">
              <p className="font-semibold text-white mb-1">Drop your PDF here</p>
              <p className="text-sm text-slate-400">or click to browse · max {MAX_MB}MB</p>
            </div>
          )}
        </motion.div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-sm text-rose-400 mb-5">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div className="flex-1">
              <p>{error}</p>
              <button onClick={reset} className="mt-2 text-xs text-rose-300 hover:text-rose-200 underline">Try again</button>
            </div>
          </div>
        )}

        {/* Progress */}
        {isActive && (
          <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 mb-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-white flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
                {statusMsg}
              </span>
              <span className="text-slate-400 tabular-nums">{pct}%</span>
            </div>
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <motion.div animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }}
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500" />
            </div>
            <p className="text-xs text-slate-500">
              {stage === 'uploading' ? 'Uploading your file…' : 'AI is reading and generating content. Usually 20–60 seconds.'}
            </p>
          </div>
        )}

        {/* CTA */}
        {file && stage === 'idle' && (
          <div className="flex gap-3">
            <motion.button whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
              onClick={handleUpload}
              className="flex-1 btn btn-primary py-3.5 text-base font-semibold flex items-center justify-center gap-2">
              <Sparkles size={18} />
              Process with AI
            </motion.button>
            <button onClick={reset} className="btn btn-secondary py-3.5 px-6">Cancel</button>
          </div>
        )}

        {/* Feature hints */}
        {stage === 'idle' && (
          <div className="grid grid-cols-3 gap-4 mt-10">
            {[
              { icon: BookOpen, title: 'Summary',    desc: 'Key insights structured' },
              { icon: Brain,    title: 'Quiz',        desc: '5 MCQs with answers' },
              { icon: FileText, title: 'Flashcards',  desc: '8 study card pairs' },
            ].map(item => (
              <div key={item.title}
                className="p-4 bg-white/[0.03] border border-white/[0.08] rounded-xl text-center hover:border-violet-500/20 transition-colors">
                <item.icon size={20} className="text-violet-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-white">{item.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      </PageTransition>
    </AppLayout>
  )
}
