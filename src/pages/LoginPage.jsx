// pages/LoginPage.jsx — dark theme auth
import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { FileText, Zap, BookOpen, TrendingUp } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

const FEATURES = [
  { icon: FileText,   title: 'AI Summaries',      desc: 'Key points extracted instantly' },
  { icon: Zap,        title: 'Smart Quizzes',      desc: '5 MCQs with explanations' },
  { icon: BookOpen,   title: 'Flashcards',         desc: 'Spaced-repetition study cards' },
  { icon: TrendingUp, title: 'Progress Tracking',  desc: 'Monitor your learning growth' },
]

export default function LoginPage() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null); setLoading(true)
    if (mode === 'signup' && name.trim() && /[^a-zA-Z\s]/.test(name)) {
      setError('Name must contain only letters.')
      setLoading(false)
      return
    }
    // Email validation
    if (!email.toLowerCase().endsWith('@gmail.com')) {
      setError('Email must be a Gmail address.')
      setLoading(false)
      return
    }
    const localPart = email.split('@')[0]
    if (/^\d+$/.test(localPart)) {
      setError('Email username cannot consist only of numbers.')
      setLoading(false)
      return
    }
    // Password validation
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.')
      setLoading(false)
      return
    }
    if (!/[A-Z]/.test(password)) {
      setError('Password must contain at least one uppercase letter.')
      setLoading(false)
      return
    }
    if (!/[a-z]/.test(password)) {
      setError('Password must contain at least one lowercase letter.')
      setLoading(false)
      return
    }
    if (!/\d/.test(password)) {
      setError('Password must contain at least one number.')
      setLoading(false)
      return
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      setError('Password must contain at least one special character.')
      setLoading(false)
      return
    }
    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password)
        if (error) throw error
      } else {
        const { error } = await signUp(email, password, name)
        if (error) throw error
      }
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex bg-slate-950">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-0 w-[700px] h-[700px] bg-violet-600/10 rounded-full blur-[150px] -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[150px] translate-x-1/3 translate-y-1/3" />
      </div>

      {/* Left branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-14 relative border-r border-white/5">
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-14">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-violet-500/25">L</div>
            <span className="text-white font-bold text-xl tracking-tight">LearnAI</span>
          </div>
          <h1 className="text-4xl xl:text-5xl font-bold text-white leading-tight mb-4 tracking-tight">
            Transform any PDF into<br />
            <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">an interactive lesson.</span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed mb-12 max-w-md">
            Upload a document. AI generates a summary, quiz, and flashcards — in seconds.
          </p>
          <div className="space-y-5">
            {FEATURES.map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.1 + 0.2 }}
                className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-violet-400 shrink-0">
                  <f.icon size={18} />
                </div>
                <div>
                  <p className="text-white font-medium text-sm">{f.title}</p>
                  <p className="text-slate-500 text-xs">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
        <p className="relative z-10 text-slate-600 text-xs">© 2025 LearnAI</p>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12 relative z-10">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2.5 mb-10">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center text-white font-bold">L</div>
            <span className="text-white font-bold text-xl">LearnAI</span>
          </div>

          <h2 className="text-3xl font-bold text-white mb-1 tracking-tight">
            {mode === 'login' ? 'Welcome back' : 'Create account'}
          </h2>
          <p className="text-slate-400 text-sm mb-8">
            {mode === 'login' ? 'Sign in to continue your learning journey.' : 'Start learning smarter for free.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
            <input type="text" name="fakeuser" style={{ display: 'none' }} readOnly />
            <input type="password" name="fakepass" style={{ display: 'none' }} readOnly />

            {mode === 'signup' && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Name</label>
                <input type="text" value={name} onChange={e => setName(e.target.value)}
                  placeholder="Your name" className="input" autoComplete="new-password" />
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                required placeholder="you@example.com" className="input" autoComplete="new-password" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                required placeholder="Min. 8 characters" minLength={8} className="input" autoComplete="new-password" />
            </div>

            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-sm text-rose-400">
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button type="submit" disabled={loading}
              whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
              className="btn btn-primary w-full py-3 text-base mt-2">
              {loading
                ? <span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    {mode === 'login' ? 'Signing in…' : 'Creating account…'}
                  </span>
                : mode === 'login' ? 'Sign in' : 'Create account'
              }
            </motion.button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError(null) }}
              className="text-violet-400 font-semibold hover:text-violet-300 transition-colors">
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </motion.div>
      </div>
    </div>
  )
}
