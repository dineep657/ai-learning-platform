// pages/FlashcardsPage.jsx — All flashcards across documents
import React, { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../supabase/AuthContext'
import { getUserDocuments } from '../services/documents'
import AppLayout from '../components/layout/AppLayout'

const BrainIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
  </svg>
)

const ChevronLeftIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19l-7-7 7-7" />
  </svg>
)

const ChevronRightIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5l7 7-7 7" />
  </svg>
)

const RotateIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
  </svg>
)

export default function FlashcardsPage() {
  const { user } = useAuth()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedDoc, setSelectedDoc] = useState('all')
  const [currentCardIndex, setCurrentCardIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [masteredCards, setMasteredCards] = useState(new Set())

  const fetchDocs = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getUserDocuments(user.id)
      setDocs(data || [])
    } catch (err) {
      console.error('Error fetching documents:', err)
    } finally {
      setLoading(false)
    }
  }, [user.id])

  useEffect(() => {
    fetchDocs()
  }, [fetchDocs])

  // Extract all flashcards from documents
  const allFlashcards = docs.flatMap(doc => {
    try {
      const content = doc.ai_content?.[0]
      if (!content?.flashcards) return []
      const cards = JSON.parse(content.flashcards)
      return cards.map((card, idx) => ({
        ...card,
        docId: doc.id,
        docName: doc.name.replace('.pdf', '').replace(/_/g, ' '),
        id: `${doc.id}-${idx}`
      }))
    } catch (e) {
      return []
    }
  })

  // Filter by selected document
  const filteredCards = selectedDoc === 'all' 
    ? allFlashcards 
    : allFlashcards.filter(card => card.docId === selectedDoc)

  const currentCard = filteredCards[currentCardIndex]
  const masteredCount = filteredCards.filter(card => masteredCards.has(card.id)).length

  const handleNext = () => {
    setIsFlipped(false)
    setCurrentCardIndex(prev => (prev + 1) % filteredCards.length)
  }

  const handlePrev = () => {
    setIsFlipped(false)
    setCurrentCardIndex(prev => (prev - 1 + filteredCards.length) % filteredCards.length)
  }

  const handleMaster = () => {
    if (currentCard) {
      setMasteredCards(prev => new Set([...prev, currentCard.id]))
    }
  }

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto text-center py-20">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <p className="text-slate-400">Loading flashcards...</p>
        </div>
      </AppLayout>
    )
  }

  if (allFlashcards.length === 0) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto text-center py-20">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-violet-500/20 flex items-center justify-center">
            <BrainIcon />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">No flashcards yet</h2>
          <p className="text-slate-400 mb-8">Upload a document and generate flashcards to start studying</p>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white mb-1">Flashcards</h1>
            <p className="text-slate-400">
              {filteredCards.length} total · {masteredCount} mastered
            </p>
          </div>
          
          {/* Document Filter */}
          <select
            value={selectedDoc}
            onChange={(e) => {
              setSelectedDoc(e.target.value)
              setCurrentCardIndex(0)
              setIsFlipped(false)
            }}
            className="px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white focus:border-violet-500/50 focus:outline-none"
          >
            <option value="all" className="bg-slate-900">All Documents</option>
            {docs.map(doc => (
              <option key={doc.id} value={doc.id} className="bg-slate-900">
                {doc.name.replace('.pdf', '').replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>

        {/* Card Counter */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <span className="text-slate-400">
            {currentCardIndex + 1} / {filteredCards.length}
          </span>
          {currentCard && masteredCards.has(currentCard.id) && (
            <span className="px-3 py-1 bg-emerald-500/20 text-emerald-400 text-sm rounded-full">
              mastered
            </span>
          )}
        </div>

        {/* Flashcard */}
        {currentCard && (
          <div className="relative mb-8">
            <div
              onClick={() => setIsFlipped(!isFlipped)}
              className="relative h-80 cursor-pointer perspective-1000"
            >
              <div className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
                {/* Front */}
                <div className="absolute inset-0 backface-hidden bg-white rounded-2xl shadow-xl flex flex-col items-center justify-center p-8">
                  <span className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-4">Question</span>
                  <p className="text-xl text-slate-800 text-center font-medium">{currentCard.front}</p>
                  <p className="text-sm text-slate-400 mt-8">Tap to reveal answer</p>
                </div>
                
                {/* Back */}
                <div className="absolute inset-0 backface-hidden bg-violet-50 rounded-2xl shadow-xl flex flex-col items-center justify-center p-8 rotate-y-180">
                  <span className="text-xs font-medium text-violet-600 uppercase tracking-wider mb-4">Answer</span>
                  <p className="text-xl text-slate-800 text-center font-medium">{currentCard.back}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={handlePrev}
            className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white transition-colors"
          >
            <ChevronLeftIcon />
          </button>
          
          <button
            onClick={() => setIsFlipped(!isFlipped)}
            className="flex items-center gap-2 px-6 py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-medium transition-colors"
          >
            <RotateIcon />
            Flip Card
          </button>
          
          <button
            onClick={handleMaster}
            disabled={currentCard && masteredCards.has(currentCard.id)}
            className={`px-6 py-3 rounded-xl font-medium transition-colors ${
              currentCard && masteredCards.has(currentCard.id)
                ? 'bg-emerald-500/20 text-emerald-400 cursor-not-allowed'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {currentCard && masteredCards.has(currentCard.id) ? 'Mastered' : 'Mark Mastered'}
          </button>
          
          <button
            onClick={handleNext}
            className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white transition-colors"
          >
            <ChevronRightIcon />
          </button>
        </div>
      </div>
    </AppLayout>
  )
}
