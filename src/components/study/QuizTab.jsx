// components/study/QuizTab.jsx — interactive multiple choice quiz with scoring
import React, { useState } from 'react'
import { Card, Button, Badge, ProgressBar } from '../ui'
import { saveQuizScore } from '../../services/documents'
import { useAuth } from '../../supabase/AuthContext'

export default function QuizTab({ quiz, documentId }) {
  const { user } = useAuth()
  const questions = typeof quiz === 'string' ? JSON.parse(quiz) : quiz

  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState(null)       // index of chosen option
  const [answers, setAnswers] = useState([])            // array of booleans
  const [showExplanation, setShowExplanation] = useState(false)
  const [finished, setFinished] = useState(false)
  const [saving, setSaving] = useState(false)

  if (!questions?.length) return <p className="text-muted text-sm">No quiz available.</p>

  const q = questions[current]
  const score = answers.filter(Boolean).length
  const total = questions.length

  const handleSelect = (idx) => {
    if (selected !== null) return // already answered
    setSelected(idx)
    setShowExplanation(true)
    setAnswers((prev) => [...prev, idx === q.answer])
  }

  const handleNext = async () => {
    if (current + 1 >= total) {
      // Quiz complete — save score
      setFinished(true)
      setSaving(true)
      try {
        await saveQuizScore(documentId, user.id, score + (selected === q.answer ? 1 : 0), total)
      } catch (e) {
        console.error('Score save failed:', e)
      } finally {
        setSaving(false)
      }
    } else {
      setCurrent((c) => c + 1)
      setSelected(null)
      setShowExplanation(false)
    }
  }

  const handleRestart = () => {
    setCurrent(0); setSelected(null)
    setAnswers([]); setShowExplanation(false); setFinished(false)
  }

  // ── Finished screen ──
  if (finished) {
    const finalScore = answers.filter(Boolean).length
    const pct = Math.round((finalScore / total) * 100)
    const grade = pct >= 80 ? 'Excellent!' : pct >= 60 ? 'Good job!' : 'Keep practising!'
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-6 animate-fade-up">
        <div className="text-6xl">{pct >= 80 ? '🎉' : pct >= 60 ? '👍' : '📚'}</div>
        <div className="text-center">
          <h2 className="font-display text-3xl font-medium text-ink">{grade}</h2>
          <p className="text-muted mt-1">You scored <strong className="text-ink">{finalScore} out of {total}</strong></p>
        </div>
        <div className="w-full max-w-xs">
          <ProgressBar value={finalScore} max={total} showLabel />
        </div>
        {saving && <p className="text-xs text-muted animate-pulse">Saving score…</p>}
        <Button onClick={handleRestart} variant="primary" size="lg">Try Again</Button>
      </div>
    )
  }

  // ── Question screen ──
  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-up">
      {/* Progress header */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted">Question {current + 1} of {total}</span>
        <Badge variant="default">Score: {score}/{answers.length}</Badge>
      </div>
      <ProgressBar value={current} max={total} />

      {/* Question card */}
      <Card className="p-6">
        <p className="font-medium text-ink text-lg leading-snug mb-5">{q.question}</p>
        <div className="space-y-3">
          {q.options.map((opt, i) => {
            let style = 'border border-ink/10 bg-paper text-ink hover:border-accent hover:bg-accent-light'
            if (selected !== null) {
              if (i === q.answer) style = 'border-2 border-sage bg-sage-light text-sage'
              else if (i === selected && i !== q.answer) style = 'border-2 border-red-400 bg-red-50 text-red-600'
              else style = 'border border-ink/10 bg-paper text-muted opacity-60'
            }
            return (
              <button
                key={i}
                onClick={() => handleSelect(i)}
                disabled={selected !== null}
                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${style} disabled:cursor-default`}
              >
                <span className="inline-flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full border border-current flex items-center justify-center text-xs shrink-0">
                    {String.fromCharCode(65 + i)}
                  </span>
                  {opt}
                </span>
              </button>
            )
          })}
        </div>

        {/* Explanation */}
        {showExplanation && (
          <div className="mt-5 p-4 bg-warm rounded-xl border-l-4 border-l-accent animate-fade-up">
            <p className="text-xs font-semibold text-accent mb-1">💡 Explanation</p>
            <p className="text-sm text-ink/80 leading-relaxed">{q.explanation}</p>
          </div>
        )}
      </Card>

      {/* Next button */}
      {selected !== null && (
        <div className="flex justify-end animate-fade-up">
          <Button onClick={handleNext} variant="primary">
            {current + 1 >= total ? 'Finish Quiz' : 'Next Question →'}
          </Button>
        </div>
      )}
    </div>
  )
}
