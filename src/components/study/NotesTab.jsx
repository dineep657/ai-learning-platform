// components/study/NotesTab.jsx — per-document note taking with auto-save
import React, { useState, useEffect, useCallback } from 'react'
import { Button } from '../ui'
import { supabase } from '../../supabase/client'
import { useAuth } from '../../supabase/AuthContext'

export default function NotesTab({ documentId }) {
  const { user } = useAuth()
  const [notes, setNotes] = useState('')
  const [saved, setSaved] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  // Load notes from DB
  useEffect(() => {
    async function load() {
      try {
        const { data } = await supabase
          .from('document_notes')
          .select('content')
          .eq('document_id', documentId)
          .eq('user_id', user.id)
          .maybeSingle()
        setNotes(data?.content || '')
      } catch (e) {
        console.error('Notes load failed:', e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [documentId, user.id])

  // Debounced auto-save
  useEffect(() => {
    if (loading) return
    setSaved(false)
    const t = setTimeout(saveNotes, 1500)
    return () => clearTimeout(t)
  }, [notes]) // eslint-disable-line

  const saveNotes = useCallback(async () => {
    setSaving(true)
    try {
      await supabase.from('document_notes').upsert({
        document_id: documentId,
        user_id: user.id,
        content: notes,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'document_id,user_id' })
      setSaved(true)
    } catch (e) {
      console.error('Notes save failed:', e)
    } finally {
      setSaving(false)
    }
  }, [documentId, user.id, notes])

  if (loading) return (
    <div className="animate-pulse space-y-3 max-w-2xl mx-auto">
      <div className="h-4 bg-gray-200 rounded w-1/4" />
      <div className="h-64 bg-gray-100 rounded-2xl" />
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display text-base font-medium text-ink">My Notes</h3>
          <p className="text-xs text-muted mt-0.5">Notes are auto-saved as you type</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {saving ? (
            <span className="flex items-center gap-1.5 text-muted">
              <div className="w-3 h-3 border border-gray-300 border-t-brand-500 rounded-full animate-spin" />
              Saving…
            </span>
          ) : saved ? (
            <span className="text-emerald-600 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Saved
            </span>
          ) : (
            <span className="text-muted">Unsaved changes</span>
          )}
          <Button variant="ghost" size="xs" onClick={saveNotes}>Save now</Button>
        </div>
      </div>

      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Write your notes here… Use this space to capture key insights, questions, or ideas as you study."
        className="w-full min-h-[320px] px-5 py-4 rounded-2xl border text-sm leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-brand-400/30 transition-shadow"
        style={{ borderColor: 'rgba(0,0,0,.1)', background: '#fff' }}
      />

      <div className="flex items-center justify-between text-xs text-muted px-1">
        <span>{notes.length} characters · {notes.trim().split(/\s+/).filter(Boolean).length} words</span>
        {notes.length > 0 && (
          <button
            onClick={() => { if (window.confirm('Clear all notes?')) setNotes('') }}
            className="text-rose-500 hover:text-rose-600"
          >
            Clear notes
          </button>
        )}
      </div>
    </div>
  )
}