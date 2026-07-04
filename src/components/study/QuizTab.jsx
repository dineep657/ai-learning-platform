// components/study/QuizTab.jsx — quiz with topic picker
import React, { useState, useEffect } from 'react'
import { Card, Button, Badge, ProgressBar } from '../ui'
import { saveQuizScore } from '../../services/documents'
import { RefreshCw, Sparkles, ChevronDown, ChevronUp } from 'lucide-react'

const API = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001'
function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

export default function QuizTab({ quiz: initialQuiz, documentId }) {
  const parseQuiz = (q) => {
    try { return typeof q === 'string' ? JSON.parse(q) : q } catch { return null }
  }

  const [questions, setQuestions] = useState(parseQuiz(initialQuiz))
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState(null)
  const [answers, setAnswers] = useState([])
  const [showExp, setShowExp] = useState(false)
  const [finished, setFinished] = useState(false)
  const [saving, setSaving] = useState(false)

  // Topic picker state
  const [topics, setTopics] = useState([])
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [customTopic, setCustomTopic] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState(null)

  // Fetch topics on mount
  useEffect(() => {
    if (!documentId) return
    fetch(`${API}/documents/${documentId}/topics`, { headers: authHeaders() })
      .then(r => r.ok ? r.json() : { topics: [] })
      .then(data => setTopics(data.topics || []))
      .catch(() => {})
  }, [documentId])

  const generateQuiz = async (topic) => {
    setGenerating(true); setGenError(null)
    try {
      const res = await fetch(`${API}/documents/${documentId}/generate-quiz`, {
        method: 'POST',
        headers: { ...authHeaders(), 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic || undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to generate quiz')
      setQuestions(data.quiz)
      setCurrent(0); setSelected(null); setAnswers([])
      setShowExp(false); setFinished(false)
      setShowPicker(false); setCustomTopic(''); setSelectedTopic(topic || null)
    } catch (err) {
      setGenError(err.message)
    } finally {
      setGenerating(false)
    }
  }

  const restart = () => {
    setCurrent(0); setSelected(null); setAnswers([])
    setShowExp(false); setFinished(false)
  }

  // ── Topic Picker Panel ──────────────────────────────────────
  const TopicPicker = ({ onClose }) => (
    <div className="p-4 bg-white/[0.03] border border-violet-500/20 rounded-2xl space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-white">Choose a topic to focus on</p>
        {onClose && (
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <ChevronUp size={16} />
          </button>
        )}
      </div>

      {/* Topic chips */}
      {topics.length > 0 && (
        <div>
          <p className="text-xs text-slate-500 mb-2">Topics from this document:</p>
          <div className="flex flex-wrap gap-2">
            {topics.map(t => (
              <button key={t}
                onClick={() => setSelectedTopic(t === selectedTopic ? null : t)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-150 ${
                  selectedTopic === t
                    ? 'bg-violet-600 text-white shadow-[0_0_12px_rgba(139,92,246,0.4)]'
                    : 'bg-white/5 border border-white/10 text-slate-300 hover:border-violet-500/40 hover:text-white'
                }`}>
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Custom topic */}
      <div>
        <p className="text-xs text-slate-500 mb-2">Or type a custom topic:</p>
        <input type="text" value={customTopic}
          onChange={e => { setCustomTopic(e.target.value); setSelectedTopic(null) }}
          placeholder="e.g. memory management, sorting algorithms…"
          className="input text-sm py-2" />
      </div>

      {genError && <p className="text-rose-400 text-xs">{genError}</p>}

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={() => generateQuiz(customTopic.trim() || selectedTopic || undefined)}
          disabled={generating}
          className="flex-1 btn btn-primary py-2.5 text-sm flex items-center justify-center gap-2">
          <Sparkles size={14} />
          {generating ? 'Generating…' : selectedTopic || customTopic.trim() ? `Quiz on "${selectedTopic || customTopic}"` : 'Generate Random Quiz'}
        </button>
        <button onClick={() => generateQuiz(undefined)} disabled={generating}
          className="btn btn-secondary py-2.5 px-4 text-sm" title="Random quiz">
          <RefreshCw size={14} />
        </button>
      </div>
    </div>
  )

  if (!questions?.length) return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="text-center py-8 text-slate-400">
        <p className="mb-4">No quiz available. Generate one below.</p>
      </div>
      <TopicPicker />
    </div>
  )

  const q = questions[current]
  const runningScore = answers.filter(Boolean).length
  const total = questions.length

  const handleSelect = (idx) => {
    if (selected !== null) return
    setSelected(idx); setShowExp(true)
    setAnswers(prev => [...prev, idx === q.answer])
  }

  const handleNext = async () => {
    const isLast = current + 1 >= total
    if (isLast) {
      const finalScore = answers.filter(Boolean).length + (selected === q.answer ? 1 : 0)
      setFinished(true); setSaving(true)
      try { await saveQuizScore(documentId, null, finalScore, total) }
      catch (e) { console.error('Score save failed:', e) }
      finally { setSaving(false) }
    } else {
      setCurrent(c => c + 1); setSelected(null); setShowExp(false)
    }
  }

  /* ── Finished screen ── */
  if (finished) {
    const finalScore = answers.filter(Boolean).length
    const pct = Math.round((finalScore / total) * 100)
    const grade = pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good job!' : 'Keep practicing!'
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex flex-col items-center py-10 gap-5 text-center">
          <div className="text-5xl">{pct >= 80 ? '🎉' : pct >= 60 ? '👍' : '📚'}</div>
          <div>
            <h2 className="text-3xl font-bold text-white mb-1">{grade}</h2>
            <p className="text-slate-400 text-sm">
              You scored <span className="font-semibold text-white">{finalScore} / {total}</span>
              {selectedTopic && <span className="text-slate-500"> · Topic: {selectedTopic}</span>}
            </p>
          </div>
          <div className="w-full max-w-xs">
            <ProgressBar value={finalScore} max={total} showLabel />
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-center">
            <Badge variant={pct >= 80 ? 'success' : pct >= 60 ? 'warning' : 'error'} className="text-sm px-4 py-1.5">
              {pct}%
            </Badge>
            {saving && <span className="text-xs text-slate-500 animate-pulse">Saving…</span>}
          </div>
          <div className="flex gap-3">
            <Button variant="primary" onClick={restart}>Try Again</Button>
            <button onClick={() => setShowPicker(v => !v)}
              className="btn btn-secondary flex items-center gap-2 px-4 py-2.5 text-sm">
              <RefreshCw size={14} />
              New Quiz
              {showPicker ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          </div>
        </div>

        {showPicker && <TopicPicker onClose={() => setShowPicker(false)} />}
      </div>
    )
  }

  /* ── Question screen ── */
  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400">Question {current + 1} / {total}</span>
          {selectedTopic && (
            <span className="px-2 py-0.5 bg-violet-500/15 text-violet-400 text-xs rounded-full border border-violet-500/20">
              {selectedTopic}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="default">Score: {runningScore}/{answers.length}</Badge>
          <button onClick={() => setShowPicker(v => !v)} title="Change topic"
            className="p-1.5 rounded-lg text-slate-500 hover:text-violet-400 hover:bg-violet-500/10 transition-colors">
            {showPicker ? <ChevronUp size={14} /> : <RefreshCw size={14} />}
          </button>
        </div>
      </div>

      {/* Inline topic picker */}
      {showPicker && <TopicPicker onClose={() => setShowPicker(false)} />}

      <ProgressBar value={current} max={total} />

      {/* Question card */}
      <Card className="p-6">
        <p className="text-lg font-semibold text-white leading-snug mb-5">{q.question}</p>
        <div className="space-y-2.5">
          {q.options.map((opt, i) => {
            let cls = 'quiz-option'
            if (selected !== null) {
              if (i === q.answer) cls += ' correct answered'
              else if (i === selected && i !== q.answer) cls += ' wrong answered'
              else cls += ' answered dim'
            }
            return (
              <button key={i} onClick={() => handleSelect(i)}
                disabled={selected !== null} className={cls}>
                <span className="inline-flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full border border-current flex items-center justify-center text-xs shrink-0 font-semibold">
                    {String.fromCharCode(65 + i)}
                  </span>
                  {opt}
                  {selected !== null && i === q.answer && <span className="ml-auto text-emerald-500">✓</span>}
                  {selected !== null && i === selected && i !== q.answer && <span className="ml-auto text-rose-500">✗</span>}
                </span>
              </button>
            )
          })}
        </div>
        {showExp && (
          <div className="mt-5 p-4 bg-violet-500/10 rounded-xl border-l-2 border-violet-400">
            <p className="text-xs font-semibold text-violet-400 mb-1">Explanation</p>
            <p className="text-sm text-slate-200 leading-relaxed">{q.explanation}</p>
          </div>
        )}
      </Card>

      {selected !== null && (
        <div className="flex justify-end">
          <Button variant="primary" onClick={handleNext}>
            {current + 1 >= total ? 'Finish Quiz' : 'Next →'}
          </Button>
        </div>
      )}
    </div>
  )
}
