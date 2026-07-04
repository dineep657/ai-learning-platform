// components/study/NotesTab.jsx — per-document note taking with auto-save
import React, { useState, useEffect, useCallback } from 'react'

const API = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001'
const headers = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
})

export default function NotesTab({ documentId }) {
  const [notes, setNotes] = useState('')
  const [saved, setSaved] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API}/notes/${documentId}`, { headers: headers() })
      .then(r => r.ok ? r.json() : { content: '' })
      .then(data => setNotes(data.content || ''))
      .catch(() => setNotes(''))
      .finally(() => setLoading(false))
  }, [documentId])

  useEffect(() => {
    if (loading) return
    setSaved(false)
    const t = setTimeout(saveNotes, 1500)
    return () => clearTimeout(t)
  }, [notes]) // eslint-disable-line

  const saveNotes = useCallback(async () => {
    setSaving(true)
    try {
      await fetch(`${API}/notes/${documentId}`, {
        method: 'PUT',
        headers: headers(),
        body: JSON.stringify({ content: notes }),
      })
      setSaved(true)
    } catch (e) {
      console.error('Notes save failed:', e)
    } finally {
      setSaving(false)
    }
  }, [documentId, notes])

  if (loading) return (
    <div className="animate-pulse space-y-3 max-w-2xl mx-auto">
      <div className="h-4 bg-white/10 rounded w-1/4" />
      <div className="h-64 bg-white/5 rounded-2xl" />
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-white">My Notes</h3>
          <p className="text-xs text-slate-400 mt-0.5">Auto-saved as you type</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {saving ? (
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-3 h-3 border border-slate-600 border-t-violet-500 rounded-full animate-spin" />
              Saving…
            </span>
          ) : saved ? (
            <span className="text-emerald-400 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Saved
            </span>
          ) : (
            <span className="text-slate-500">Unsaved changes</span>
          )}
          <button onClick={saveNotes}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-slate-300 transition-colors">
            Save now
          </button>
        </div>
      </div>

      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Write your notes here… capture key insights, questions, or ideas as you study."
        className="w-full min-h-[320px] px-5 py-4 rounded-2xl border border-white/10 bg-white/[0.03] text-white text-sm leading-relaxed resize-none focus:outline-none focus:border-violet-500/50 focus:bg-white/[0.05] transition-all placeholder-slate-600"
      />

      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>{notes.length} characters · {notes.trim().split(/\s+/).filter(Boolean).length} words</span>
        {notes.length > 0 && (
          <button onClick={() => { if (window.confirm('Clear all notes?')) setNotes('') }}
            className="text-rose-400 hover:text-rose-300 transition-colors">
            Clear notes
          </button>
        )}
      </div>
    </div>
  )
}
