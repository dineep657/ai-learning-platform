// pages/UploadPage.jsx — PDF upload with drag-drop, progress, and AI processing
import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../supabase/AuthContext'
import { processAndSavePDF } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import { Button, ProgressBar, Alert } from '../components/ui'

const MAX_MB = 20
const STEPS = [
  { label: 'Uploading PDF', icon: '☁️' },
  { label: 'Extracting text', icon: '🔍' },
  { label: 'Creating record', icon: '🗄️' },
  { label: 'Generating AI content', icon: '🤖' },
  { label: 'Saving results', icon: '💾' },
  { label: 'Done!', icon: '✅' },
]

export default function UploadPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const inputRef = useRef(null)

  const [file, setFile] = useState(null)
  const [drag, setDrag] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState('')
  const [pct, setPct] = useState(0)
  const [error, setError] = useState(null)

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

  const handleUpload = async () => {
    if (!file) return
    setUploading(true); setError(null)
    try {
      const docId = await processAndSavePDF(file, user.id, (m, p) => {
        setMsg(m); setPct(p)
      })
      navigate(`/study/${docId}`)
    } catch (err) {
      setError(err.message || 'Upload failed.')
      setUploading(false); setPct(0)
    }
  }

  const stepIndex = STEPS.findIndex(s => msg.includes(s.label.split(' ')[0]))

  return (
    <AppLayout>
      <div className="p-6 lg:p-8 max-w-xl mx-auto">
        <div className="mb-8 animate-fade-up">
          <h1 className="font-display text-3xl text-ink">Upload PDF</h1>
          <p className="text-muted text-sm mt-1">AI will generate a summary, quiz, and flashcards automatically.</p>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          onClick={() => !uploading && inputRef.current?.click()}
          className={`drop-zone py-14 px-6 mb-5 animate-fade-up ${drag ? 'drag-active' : ''} ${file ? 'has-file' : ''} ${uploading ? 'pointer-events-none' : ''}`}
          style={{ animationDelay: '75ms' }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={e => handleFile(e.target.files[0])}
            disabled={uploading}
          />

          <div className="text-4xl mb-4">{file ? '📄' : drag ? '📥' : '☁️'}</div>

          {file ? (
            <div className="text-center">
              <p className="font-medium text-emerald-700 mb-1">{file.name}</p>
              <p className="text-sm text-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              {!uploading && (
                <button
                  onClick={e => { e.stopPropagation(); setFile(null) }}
                  className="mt-2 text-xs text-rose-500 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          ) : (
            <div className="text-center">
              <p className="font-medium text-ink mb-1">Drop your PDF here</p>
              <p className="text-sm text-muted">or click to browse · max {MAX_MB}MB</p>
            </div>
          )}
        </div>

        {/* Error */}
        {error && <Alert type="error" message={error} className="mb-5" />}

        {/* Progress */}
        {uploading && (
          <div className="card p-5 mb-5 space-y-3 animate-slide-up">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-ink">{msg}</span>
              <span className="text-muted text-xs">{pct}%</span>
            </div>
            <ProgressBar value={pct} max={100} />

            {/* Step indicators */}
            <div className="flex items-center gap-2 pt-1 flex-wrap">
              {STEPS.map((step, i) => {
                const currentStep = Math.floor((pct / 100) * STEPS.length)
                const done = i < currentStep
                const active = i === currentStep
                return (
                  <div key={i} className={`flex items-center gap-1 text-xs transition-all ${
                    done ? 'text-emerald-600' : active ? 'text-brand-600 font-medium' : 'text-gray-300'
                  }`}>
                    <span>{done ? '✓' : step.icon}</span>
                    <span className="hidden sm:inline">{step.label}</span>
                  </div>
                )
              })}
            </div>

            <p className="text-xs text-muted">This usually takes 20–40 seconds.</p>
          </div>
        )}

        {/* CTA */}
        {file && !uploading && (
          <div className="flex gap-3 animate-fade-up">
            <Button variant="primary" size="lg" onClick={handleUpload} className="flex-1">
              ✨ Process with AI
            </Button>
            <Button variant="secondary" size="lg" onClick={() => setFile(null)}>
              Cancel
            </Button>
          </div>
        )}

        {/* Feature hints */}
        {!uploading && (
          <div className="grid grid-cols-3 gap-3 mt-8 animate-fade-up" style={{ animationDelay: '200ms' }}>
            {[
              { icon: '📝', title: 'Summary',    desc: 'Key insights structured' },
              { icon: '✏️', title: 'Quiz',       desc: '5 MCQs with answers'    },
              { icon: '🃏', title: 'Flashcards', desc: '8 study card pairs'      },
            ].map(item => (
              <div key={item.title} className="card p-4 text-center">
                <div className="text-2xl mb-2">{item.icon}</div>
                <p className="text-sm font-medium text-ink">{item.title}</p>
                <p className="text-xs text-muted mt-0.5">{item.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  )
}