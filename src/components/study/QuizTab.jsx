// components/study/QuizTab.jsx — interactive MCQ quiz with polished UX
import React, { useState } from 'react'
import { Card, Button, Badge, ProgressBar } from '../ui'
import { saveQuizScore } from '../../services/documents'
import { useAuth } from '../../supabase/AuthContext'

export default function QuizTab({ quiz, documentId }) {
  const { user } = useAuth()
  const questions = typeof quiz === 'string' ? JSON.parse(quiz) : quiz

  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState(null)
  const [answers, setAnswers] = useState([])
  const [showExp, setShowExp] = useState(false)
  const [finished, setFinished] = useState(false)
  const [saving, setSaving] = useState(false)

  if (!questions?.length) return (
    <div className="text-center py-16 text-muted">
      <div className="text-4xl mb-3">📭</div>
      <p>No quiz available for this document.</p>
    </div>
  )

  const q = questions[current]
  const runningScore = answers.filter(Boolean).length
  const total = questions.length

  const handleSelect = (idx) => {
    if (selected !== null) return
    const correct = idx === q.answer
    setSelected(idx)
    setShowExp(true)
    setAnswers((prev) => [...prev, correct])
  }

  const handleNext = async () => {
    const isLast = current + 1 >= total
    if (isLast) {
      const finalScore = answers.filter(Boolean).length + (selected === q.answer ? 1 : 0)
      setFinished(true)
      setSaving(true)
      try { await saveQuizScore(documentId, user.id, finalScore, total) }
      catch (e) { console.error('Score save failed:', e) }
      finally { setSaving(false) }
    } else {
      setCurrent((c) => c + 1)
      setSelected(null)
      setShowExp(false)
    }
  }

  const restart = () => {
    setCurrent(0); setSelected(null); setAnswers([]); setShowExp(false); setFinished(false)
  }

  /* ── Finished ── */
  if (finished) {
    const finalScore = answers.filter(Boolean).length
    const pct = Math.round((finalScore / total) * 100)
    const emoji = pct >= 80 ? '🎉' : pct >= 60 ? '👍' : '📚'
    const grade = pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good job!' : 'Keep practicing!'
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-6 animate-fade-up max-w-sm mx-auto text-center">
        <div className="text-6xl">{emoji}</div>
        <div>
          <h2 className="font-display text-3xl text-ink mb-1">{grade}</h2>
          <p className="text-muted text-sm">
            You scored <span className="font-semibold text-ink">{finalScore} / {total}</span>
          </p>
        </div>
        <div className="w-full">
          <ProgressBar value={finalScore} max={total} showLabel />
        </div>
        <div className="flex gap-2 flex-wrap justify-center">
          <Badge variant={pct >= 80 ? 'success' : pct >= 60 ? 'warning' : 'error'} className="text-sm px-4 py-1.5">
            {pct}%
          </Badge>
          {saving && <span className="text-xs text-muted animate-pulse">Saving score…</span>}
        </div>
        <div className="flex gap-3">
          <Button variant="primary" onClick={restart}>Try Again</Button>
        </div>
      </div>
    )
  }

  /* ── Question ── */
  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted">Question {current + 1} / {total}</span>
        <Badge variant="default">Score: {runningScore}/{answers.length}</Badge>
      </div>
      <ProgressBar value={current} max={total} />

      {/* Card */}
      <Card className="p-6">
        <p className="font-display text-lg text-ink leading-snug mb-5">{q.question}</p>
        <div className="space-y-2.5">
          {q.options.map((opt, i) => {
            let cls = 'quiz-option'
            if (selected !== null) {
              if (i === q.answer) cls += ' correct answered'
              else if (i === selected && i !== q.answer) cls += ' wrong answered'
              else cls += ' answered dim'
            }
            return (
              <button
                key={i}
                onClick={() => handleSelect(i)}
                disabled={selected !== null}
                className={cls}
              >
                <span className="inline-flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full border border-current flex items-center justify-center text-xs shrink-0 font-semibold">
                    {String.fromCharCode(65 + i)}
                  </span>
                  {opt}
                  {selected !== null && i === q.answer && <span className="ml-auto text-emerald-600">✓</span>}
                  {selected !== null && i === selected && i !== q.answer && <span className="ml-auto text-rose-500">✗</span>}
                </span>
              </button>
            )
          })}
        </div>

        {/* Explanation */}
        {showExp && (
          <div className="mt-5 p-4 bg-brand-50 rounded-xl border-l-2 border-brand-400 animate-slide-up">
            <p className="text-xs font-semibold text-brand-600 mb-1">💡 Explanation</p>
            <p className="text-sm text-ink leading-relaxed">{q.explanation}</p>
          </div>
        )}
      </Card>

      {selected !== null && (
        <div className="flex justify-end animate-fade-up">
          <Button variant="primary" onClick={handleNext}>
            {current + 1 >= total ? 'Finish Quiz' : 'Next →'}
          </Button>
        </div>
      )}
    </div>
  )
}