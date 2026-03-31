// pages/LoginPage.jsx — polished email/password auth page
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../supabase/AuthContext'
import { Button, Spinner } from '../components/ui'

const FEATURES = [
  { icon: '📝', title: 'AI Summaries',   desc: 'Key points extracted instantly' },
  { icon: '✏️', title: 'Smart Quizzes',  desc: '5 MCQs with explanations' },
  { icon: '🃏', title: 'Flashcards',     desc: 'Spaced-repetition study cards' },
  { icon: '📈', title: 'Progress Tracking', desc: 'Monitor your learning growth' },
]

export default function LoginPage() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null); setSuccess(null); setLoading(true)
    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password)
        if (error) throw error
        navigate('/dashboard')
      } else {
        const { error } = await signUp(email, password)
        if (error) throw error
        setSuccess('Check your email to confirm your account, then sign in.')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-stretch" style={{ background: '#fafaf9' }}>
      {/* Left — branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg,#312e81 0%,#4f46e5 60%,#818cf8 100%)' }}>
        {/* decorative circles */}
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full opacity-10" style={{ background: '#fff' }} />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full opacity-10" style={{ background: '#fff' }} />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white font-bold text-xl">L</div>
            <span className="text-white font-display text-2xl font-medium">LearnAI</span>
          </div>

          <h1 className="font-display text-4xl xl:text-5xl font-medium text-white leading-tight mb-4">
            Transform any PDF into<br />an interactive lesson.
          </h1>
          <p className="text-white/70 text-lg leading-relaxed mb-10 max-w-md">
            Upload a document. AI generates a summary, quiz, and flashcards — in seconds.
          </p>

          <div className="space-y-4">
            {FEATURES.map((f, i) => (
              <div key={f.title} className="flex items-center gap-4 animate-fade-up" style={{ animationDelay: `${i * 100 + 200}ms` }}>
                <div className="w-9 h-9 bg-white/15 rounded-xl flex items-center justify-center text-lg shrink-0">{f.icon}</div>
                <div>
                  <p className="text-white font-medium text-sm">{f.title}</p>
                  <p className="text-white/60 text-xs">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-white/40 text-xs">© 2025 LearnAI — MIT License</p>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-sm animate-scale-in">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold"
              style={{ background: 'linear-gradient(135deg,#6366f1,#4f46e5)' }}>L</div>
            <span className="font-display text-xl font-medium text-ink">LearnAI</span>
          </div>

          <h2 className="font-display text-3xl font-medium text-ink mb-1">
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p className="text-muted text-sm mb-7">
            {mode === 'login' ? 'Sign in to continue your learning journey.' : 'Start learning smarter for free.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                required placeholder="you@example.com" className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                required placeholder="Min. 8 characters" minLength={8} className="input" />
            </div>

            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-700 animate-slide-up">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700 animate-slide-up">
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full py-3 text-base mt-2"
            >
              {loading ? <Spinner size="sm" color="white" /> : null}
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-sm text-muted mt-6">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError(null); setSuccess(null) }}
              className="text-brand-600 font-semibold hover:text-brand-700 transition-colors"
            >
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  )
}