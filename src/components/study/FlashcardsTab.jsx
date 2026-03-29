// components/study/FlashcardsTab.jsx — flip card UI for studying key concepts
import React, { useState } from 'react'
import { Button } from '../ui'

export default function FlashcardsTab({ flashcards }) {
  const cards = typeof flashcards === 'string' ? JSON.parse(flashcards) : flashcards

  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState(new Set())     // indices the user marked as known
  const [done, setDone] = useState(false)

  if (!cards?.length) return <p className="text-muted text-sm">No flashcards available.</p>

  const card = cards[index]
  const remaining = cards.length - known.size

  const handleFlip = () => setFlipped((f) => !f)

  const handleKnow = () => {
    setKnown((k) => new Set([...k, index]))
    goNext()
  }

  const handleDontKnow = () => {
    goNext()
  }

  const goNext = () => {
    setFlipped(false)
    if (index + 1 >= cards.length) {
      setDone(true)
    } else {
      setTimeout(() => setIndex((i) => i + 1), 150)
    }
  }

  const goPrev = () => {
    if (index === 0) return
    setFlipped(false)
    setTimeout(() => setIndex((i) => i - 1), 150)
  }

  const restart = () => {
    setIndex(0); setFlipped(false); setKnown(new Set()); setDone(false)
  }

  // ── Done screen ──
  if (done) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-6 animate-fade-up">
        <div className="text-6xl">✅</div>
        <div className="text-center">
          <h2 className="font-display text-2xl font-medium text-ink">Deck complete!</h2>
          <p className="text-muted mt-1">
            You marked <strong className="text-ink">{known.size} of {cards.length}</strong> cards as known.
          </p>
        </div>
        <Button onClick={restart} variant="primary">Review Again</Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 py-4 animate-fade-up">
      {/* Counter */}
      <div className="flex items-center gap-4 text-sm text-muted">
        <span>{index + 1} / {cards.length}</span>
        <span className="w-1 h-1 rounded-full bg-muted" />
        <span className="text-sage font-medium">{known.size} known</span>
        <span className="w-1 h-1 rounded-full bg-muted" />
        <span>{remaining} remaining</span>
      </div>

      {/* Flashcard */}
      <div
        className="flashcard-scene w-full max-w-lg"
        style={{ height: 260 }}
        onClick={handleFlip}
      >
        <div className={`flashcard-card ${flipped ? 'flipped' : ''}`}>
          {/* Front */}
          <div className="flashcard-face bg-white border border-ink/10 rounded-2xl flex flex-col items-center justify-center p-8 cursor-pointer shadow-sm">
            <p className="text-xs font-semibold tracking-widest text-muted uppercase mb-4">Concept</p>
            <p className="font-display text-xl font-medium text-ink text-center leading-snug">
              {card.front}
            </p>
            <p className="text-xs text-muted mt-6">tap to reveal →</p>
          </div>

          {/* Back */}
          <div className="flashcard-face flashcard-back bg-ink rounded-2xl flex flex-col items-center justify-center p-8 cursor-pointer shadow-sm">
            <p className="text-xs font-semibold tracking-widest text-paper/50 uppercase mb-4">Answer</p>
            <p className="font-display text-lg font-light text-paper text-center leading-relaxed">
              {card.back}
            </p>
          </div>
        </div>
      </div>

      {/* Action buttons — shown after flip */}
      {flipped ? (
        <div className="flex gap-3 animate-fade-up">
          <Button variant="secondary" onClick={handleDontKnow}>
            <span>✗</span> Still learning
          </Button>
          <Button
            className="bg-sage text-white hover:bg-sage/90 px-5 py-2.5 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-all"
            onClick={handleKnow}
          >
            <span>✓</span> Got it!
          </Button>
        </div>
      ) : (
        <div className="flex gap-3">
          <Button variant="ghost" onClick={goPrev} disabled={index === 0}>← Prev</Button>
          <Button variant="ghost" onClick={handleFlip}>Flip card</Button>
          <Button variant="ghost" onClick={goNext}>Next →</Button>
        </div>
      )}

      {/* Mini progress dots */}
      <div className="flex gap-1.5 flex-wrap justify-center max-w-xs">
        {cards.map((_, i) => (
          <div
            key={i}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${
              known.has(i) ? 'bg-sage' :
              i === index ? 'bg-accent' : 'bg-warm'
            }`}
          />
        ))}
      </div>
    </div>
  )
}
