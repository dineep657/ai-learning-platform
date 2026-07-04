// components/study/FlashcardsTab.jsx — polished flip-card study mode
import React, { useState, useEffect, useCallback } from 'react'
import { Button } from '../ui'

export default function FlashcardsTab({ flashcards }) {
  let cards
  try {
    cards = typeof flashcards === 'string' ? JSON.parse(flashcards) : flashcards
  } catch (e) {
    console.error('Flashcards parse error:', e.message, 'flashcards:', flashcards)
    cards = null
  }

  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState(new Set())
  const [done, setDone] = useState(false)

  // Keyboard navigation
  const handleKey = useCallback((e) => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped(f => !f) }
    if (e.key === 'ArrowRight') goNext()
    if (e.key === 'ArrowLeft') goPrev()
  }, [index, flipped]) // eslint-disable-line

  useEffect(() => {
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [handleKey])

  if (!cards?.length) return (
    <div className="text-center py-16 text-muted">
      <div className="text-4xl mb-3">📭</div>
      <p>No flashcards available.</p>
    </div>
  )

  const card = cards[index]
  const remaining = cards.length - known.size

  const goNext = () => {
    setFlipped(false)
    if (index + 1 >= cards.length) { setDone(true); return }
    setTimeout(() => setIndex(i => i + 1), 150)
  }

  const goPrev = () => {
    if (index === 0) return
    setFlipped(false)
    setTimeout(() => setIndex(i => i - 1), 150)
  }

  const markKnown = () => {
    setKnown(k => new Set([...k, index]))
    goNext()
  }

  const restart = () => {
    setIndex(0); setFlipped(false); setKnown(new Set()); setDone(false)
  }

  /* ── Done ── */
  if (done) {
    const pct = Math.round((known.size / cards.length) * 100)
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-5 animate-fade-up text-center max-w-sm mx-auto">
        <div className="text-5xl">🎓</div>
        <div>
          <h2 className="font-display text-2xl text-ink mb-1">Deck complete!</h2>
          <p className="text-muted text-sm">
            You knew <span className="font-semibold text-emerald-600">{known.size}</span> of <span className="font-semibold text-ink">{cards.length}</span> cards ({pct}%)
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="primary" onClick={restart}>Review Again</Button>
          {known.size < cards.length && (
            <Button variant="secondary" onClick={() => { setKnown(new Set()); setIndex(0); setFlipped(false); setDone(false) }}>
              Review Missed
            </Button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 py-4 animate-fade-up">
      {/* Progress info */}
      <div className="flex items-center gap-4 text-xs text-muted">
        <span>{index + 1} / {cards.length}</span>
        <span className="w-1 h-1 rounded-full bg-gray-300" />
        <span className="text-emerald-600 font-medium">{known.size} known</span>
        <span className="w-1 h-1 rounded-full bg-gray-300" />
        <span>{remaining} left</span>
      </div>

      {/* Keyboard hint */}
      <p className="text-[11px] text-muted">
        Press <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] font-mono">Space</kbd> to flip
        &nbsp;· <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] font-mono">←</kbd>
        <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-[10px] font-mono">→</kbd> to navigate
      </p>

      {/* Card */}
      <div
        className="flashcard-scene w-full max-w-lg cursor-pointer"
        style={{ height: 260 }}
        onClick={() => setFlipped(f => !f)}
        tabIndex={0}
        onKeyDown={e => (e.key === ' ' || e.key === 'Enter') && setFlipped(f => !f)}
        aria-label={flipped ? 'Card back — click to flip' : 'Card front — click to flip'}
      >
        <div className={`flashcard-card ${flipped ? 'flipped' : ''}`}>
          {/* Front */}
          <div className="flashcard-face bg-white flex flex-col items-center justify-center p-8">
            <p className="text-[10px] font-semibold tracking-widest text-muted uppercase mb-4">Question</p>
            <p className="font-display text-xl font-medium text-ink text-center leading-snug">{card.front}</p>
            <p className="text-xs text-muted mt-6">tap or press Space to reveal →</p>
          </div>

          {/* Back */}
          <div className="flashcard-back flashcard-face flex flex-col items-center justify-center p-8"
            style={{ background: 'linear-gradient(135deg,#312e81,#4338ca)', color: '#fff' }}>
            <p className="text-[10px] font-semibold tracking-widest opacity-50 uppercase mb-4">Answer</p>
            <p className="font-display text-lg font-light text-center leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>

      {/* Actions */}
      {flipped ? (
        <div className="flex gap-3 animate-slide-up">
          <Button variant="secondary" onClick={goNext}>
            ✗ Still learning
          </Button>
          <Button
            className="bg-emerald-500 text-white hover:bg-emerald-600 px-5 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-all"
            onClick={markKnown}
          >
            ✓ Got it!
          </Button>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button variant="ghost" onClick={goPrev} disabled={index === 0}>← Prev</Button>
          <Button variant="ghost" onClick={() => setFlipped(f => !f)}>Flip</Button>
          <Button variant="ghost" onClick={goNext}>Next →</Button>
        </div>
      )}

      {/* Dot progress */}
      <div className="flex gap-1.5 flex-wrap justify-center max-w-xs mt-1">
        {cards.map((_, i) => (
          <button
            key={i}
            onClick={() => { setFlipped(false); setTimeout(() => setIndex(i), 100) }}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              known.has(i) ? 'bg-emerald-400 scale-110' :
              i === index  ? 'bg-brand-500 scale-125' :
              'bg-gray-200 hover:bg-gray-300'
            }`}
          />
        ))}
      </div>
    </div>
  )
}