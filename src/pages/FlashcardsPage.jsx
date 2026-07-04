// pages/FlashcardsPage.jsx — animated flashcards
import React, { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { getUserDocuments } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'
import PageTransition from '../components/ui/PageTransition'

export default function FlashcardsPage() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedDoc, setSelectedDoc] = useState(null)
  const [cardIndex, setCardIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [mastered, setMastered] = useState(new Set())
  const [direction, setDirection] = useState(1)

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true); setError(null)
      const data = await getUserDocuments()
      setDocs(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchDocs() }, [fetchDocs])

  const flashcardDocs = docs.filter(doc => {
    if (doc.status !== 'ready') return false
    try {
      const ac = doc.ai_content?.[0]
      const cards = typeof ac?.flashcards === 'string' ? JSON.parse(ac.flashcards) : ac?.flashcards
      return Array.isArray(cards) && cards.length > 0
    } catch { return false }
  })

  const getCards = (doc) => {
    try {
      const ac = doc?.ai_content?.[0]
      const cards = typeof ac?.flashcards === 'string' ? JSON.parse(ac.flashcards) : ac?.flashcards
      return Array.isArray(cards) ? cards : []
    } catch { return [] }
  }

  const activeDoc = selectedDoc || flashcardDocs[0]
  const cards = activeDoc ? getCards(activeDoc) : []
  const card = cards[cardIndex]

  const goNext = () => {
    setFlipped(false); setDirection(1)
    setTimeout(() => setCardIndex(i => (i + 1) % cards.length), 50)
  }
  const goPrev = () => {
    setFlipped(false); setDirection(-1)
    setTimeout(() => setCardIndex(i => (i - 1 + cards.length) % cards.length), 50)
  }
  const markMastered = () => { setMastered(m => new Set([...m, cardIndex])); goNext() }

  if (loading) return (
    <AppLayout>
      <div className="flex items-center justify-center py-32">
        <div className="w-10 h-10 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
      </div>
    </AppLayout>
  )

  return (
    <AppLayout>
      <PageTransition>
        <div className="max-w-3xl mx-auto px-6 py-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-white">Flashcards</h1>
              <p className="text-slate-400 mt-1">
                {flashcardDocs.length > 0 ? `${cards.length} cards · ${mastered.size} mastered` : 'No flashcards yet'}
              </p>
            </div>
            {flashcardDocs.length > 1 && (
              <select
                value={activeDoc?.id || ''}
                onChange={e => {
                  const doc = flashcardDocs.find(d => d.id === e.target.value)
                  setSelectedDoc(doc); setCardIndex(0); setFlipped(false); setMastered(new Set())
                }}
                className="px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm focus:border-violet-500/50 focus:outline-none"
              >
                {flashcardDocs.map(d => (
                  <option key={d.id} value={d.id} className="bg-slate-900">
                    {d.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            )}
          </div>

          {flashcardDocs.length === 0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="text-center py-20 border border-dashed border-white/10 rounded-2xl">
              <div className="text-5xl mb-4">🃏</div>
              <h3 className="text-lg font-semibold text-white mb-2">No flashcards yet</h3>
              <p className="text-slate-400 text-sm mb-6 max-w-sm mx-auto">Upload a PDF and AI will generate flashcards automatically.</p>
              <Link to="/upload" className="btn btn-primary px-6 py-2.5 text-sm">Upload PDF</Link>
            </motion.div>
          ) : card ? (
            <>
              {/* Progress */}
              <div className="flex items-center justify-between text-sm text-slate-400 mb-3">
                <span>{cardIndex + 1} / {cards.length}</span>
                <span className="text-emerald-400">{mastered.size} mastered</span>
              </div>
              <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mb-6">
                <motion.div
                  className="h-full bg-gradient-to-r from-violet-500 to-blue-500 rounded-full"
                  animate={{ width: `${((cardIndex + 1) / cards.length) * 100}%` }}
                  transition={{ duration: 0.4 }}
                />
              </div>

              {/* Flip Card */}
              <div className="relative h-72 mb-6" style={{ perspective: '1200px' }}>
                <motion.div
                  className="relative w-full h-full cursor-pointer"
                  style={{ transformStyle: 'preserve-3d' }}
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => setFlipped(f => !f)}
                >
                  {/* Front */}
                  <div className="absolute inset-0 bg-white/[0.04] border border-white/[0.12] rounded-2xl flex flex-col items-center justify-center p-8 select-none"
                    style={{ backfaceVisibility: 'hidden' }}>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-5">Question</p>
                    <p className="text-xl font-semibold text-white text-center leading-relaxed">{card.front}</p>
                    <motion.p animate={{ opacity: [0.4, 0.8, 0.4] }} transition={{ repeat: Infinity, duration: 2 }}
                      className="text-xs text-slate-600 mt-6">Click to reveal answer</motion.p>
                  </div>
                  {/* Back */}
                  <div className="absolute inset-0 bg-gradient-to-br from-violet-600/20 to-blue-600/20 border border-violet-500/30 rounded-2xl flex flex-col items-center justify-center p-8 select-none"
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                    <p className="text-xs font-semibold text-violet-400 uppercase tracking-widest mb-5">Answer</p>
                    <p className="text-xl font-semibold text-white text-center leading-relaxed">{card.back}</p>
                  </div>
                </motion.div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-3">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={goPrev}
                  className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white transition-colors">
                  ←
                </motion.button>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => setFlipped(f => !f)}
                  className="px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white text-sm font-medium transition-colors">
                  Flip
                </motion.button>
                <AnimatePresence>
                  {flipped && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                      whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                      onClick={markMastered}
                      disabled={mastered.has(cardIndex)}
                      className={`px-6 py-3 rounded-xl text-sm font-medium transition-colors ${
                        mastered.has(cardIndex)
                          ? 'bg-emerald-500/20 text-emerald-400 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'}`}>
                      {mastered.has(cardIndex) ? '✓ Mastered' : 'Got it!'}
                    </motion.button>
                  )}
                </AnimatePresence>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={goNext}
                  className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white transition-colors">
                  →
                </motion.button>
              </div>

              {/* Dot nav */}
              <div className="flex justify-center gap-1.5 mt-6 flex-wrap">
                {cards.map((_, i) => (
                  <motion.button key={i}
                    whileHover={{ scale: 1.3 }}
                    onClick={() => { setFlipped(false); setCardIndex(i) }}
                    className={`rounded-full transition-all duration-200 ${
                      mastered.has(i) ? 'w-2 h-2 bg-emerald-400' :
                      i === cardIndex ? 'w-3 h-2 bg-violet-400' :
                      'w-2 h-2 bg-white/20 hover:bg-white/40'}`}
                  />
                ))}
              </div>
            </>
          ) : null}
        </div>
      </PageTransition>
    </AppLayout>
  )
}
