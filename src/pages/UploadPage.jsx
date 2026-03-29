// pages/UploadPage.jsx — PDF drag-drop upload with live AI processing progress
import React, { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../supabase/AuthContext'
import { processAndSavePDF } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import { Button, ProgressBar, Card } from '../components/ui'

const ACCEPTED = ['application/pdf']
const MAX_MB = 20

export default function UploadPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const inputRef = useRef(null)

  const [file, setFile] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progressMsg, setProgressMsg] = useState('')
  const [progressPct, setProgressPct] = useState(0)
  const [error, setError] = useState(null)

  // Validate the chosen file
  const validateFile = (f) => {
    if (!ACCEPTED.includes(f.type)) return 'Only PDF files are supported.'
    if (f.size > MAX_MB * 1024 * 1024) return `File must be under ${MAX_MB}MB.`
    return null
  }

  const handleFile = (f) => {
    if (!f) return
    const err = validateFile(f)
    if (err) { setError(err); return }
    setError(null)
    setFile(f)
  }

  // Drag & drop handlers
  const onDragOver = (e) => { e.preventDefault(); setDragActive(true) }
  const onDragLeave = () => setDragActive(false)
  const onDrop = (e) => {
    e.preventDefault(); setDragActive(false)
    handleFile(e.dataTransfer.files[0])
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true); setError(null)
    try {
      const docId = await processAndSavePDF(file, user.id, (msg, pct) => {
        setProgressMsg(msg)
        setProgressPct(pct)
      })
      navigate(`/study/${docId}`)
    } catch (err) {
      setError(err.message || 'Upload failed. Please try again.')
      setUploading(false)
      setProgressPct(0)
    }
  }

  return (
    <AppLayout>
      <div className="p-8 max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-3xl font-medium text-ink">Upload PDF</h1>
          <p className="text-muted text-sm mt-1">
            Upload a PDF and AI will generate a summary, quiz, and flashcards automatically.
          </p>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => !uploading && inputRef.current?.click()}
          className={`relative flex flex-col items-center justify-center gap-4 border-2 border-dashed rounded-2xl p-12 cursor-pointer transition-all duration-200 ${
            dragActive
              ? 'border-accent bg-accent-light scale-[1.01]'
              : file
              ? 'border-sage bg-sage-light'
              : 'border-ink/20 bg-white hover:border-accent hover:bg-accent-light/50'
          } ${uploading ? 'pointer-events-none' : ''}`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            className="hidden"
            onChange={(e) => handleFile(e.target.files[0])}
            disabled={uploading}
          />

          <div className="text-5xl">{file ? '📄' : '☁️'}</div>

          {file ? (
            <div className="text-center">
              <p className="font-medium text-ink">{file.name}</p>
              <p className="text-sm text-muted mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              {!uploading && (
                <button
                  onClick={(e) => { e.stopPropagation(); setFile(null) }}
                  className="mt-2 text-xs text-accent hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          ) : (
            <div className="text-center">
              <p className="font-medium text-ink">Drop your PDF here</p>
              <p className="text-sm text-muted mt-1">or click to browse — max {MAX_MB}MB</p>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-100 rounded-xl text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Progress */}
        {uploading && (
          <Card className="mt-6 p-5 space-y-3 animate-fade-up">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink font-medium">{progressMsg}</span>
              <span className="text-muted">{progressPct}%</span>
            </div>
            <ProgressBar value={progressPct} max={100} />
            <p className="text-xs text-muted">
              AI is reading and analysing your document. This takes about 20–30 seconds.
            </p>
          </Card>
        )}

        {/* Upload button */}
        {file && !uploading && (
          <div className="mt-6 flex gap-3 animate-fade-up">
            <Button variant="primary" size="lg" onClick={handleUpload} className="flex-1">
              ✨ Process with AI
            </Button>
            <Button variant="secondary" size="lg" onClick={() => setFile(null)}>
              Cancel
            </Button>
          </div>
        )}

        {/* Info cards */}
        {!uploading && (
          <div className="mt-10 grid grid-cols-3 gap-4">
            {[
              { icon: '📝', title: 'Summary', desc: 'Key points extracted and structured' },
              { icon: '✏️', title: 'Quiz', desc: '5 MCQs to test understanding' },
              { icon: '🃏', title: 'Flashcards', desc: '8 study cards for revision' },
            ].map((item) => (
              <div key={item.title} className="bg-white rounded-xl border border-ink/8 p-4 text-center">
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
