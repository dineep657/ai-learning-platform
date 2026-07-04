// pages/HomePage.jsx — Premium SaaS landing page
import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import { FileText, Zap, BookOpen, TrendingUp, ArrowRight, X, Sparkles, Brain, Upload, CheckCircle } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'

const FEATURES = [
  { icon: FileText,   title: 'AI Summaries',     desc: 'Instant key-point extraction from any PDF' },
  { icon: Zap,        title: 'Smart Quizzes',     desc: 'Auto-generated MCQs with explanations' },
  { icon: BookOpen,   title: 'Flashcards',        desc: 'Spaced-repetition study cards' },
  { icon: TrendingUp, title: 'Progress Tracking', desc: 'Monitor your learning growth over time' },
]

const STEPS = [
  { icon: Upload,      n: '01', title: 'Upload a PDF',    desc: 'Drop any textbook, paper, or notes' },
  { icon: Brain,       n: '02', title: 'AI Processes It', desc: 'Summary, quiz, and flashcards in ~20s' },
  { icon: CheckCircle, n: '03', title: 'Start Learning',  desc: 'Study smarter with interactive tools' },
]

// SVG neural network background illustration
function NeuralBg() {
  return (
    <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="fadeRight" cx="100%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#0f172a" stopOpacity="0" />
          <stop offset="70%" stopColor="#0f172a" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="1" />
        </radialGradient>
        <radialGradient id="nodeGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Connection lines */}
      {[
        [900,100,1050,200],[1050,200,1150,120],[1050,200,980,320],[980,320,1100,400],
        [980,320,850,420],[850,420,950,540],[850,420,720,380],[720,380,800,260],
        [800,260,900,100],[720,380,600,480],[600,480,700,600],[600,480,480,400],
        [480,400,560,280],[560,280,720,380],[480,400,350,500],[350,500,450,620],
        [350,500,240,420],[240,420,320,300],[320,300,480,400],[1100,400,1150,520],
        [1150,520,1050,620],[1050,620,950,540],[950,540,1050,200],
      ].map(([x1,y1,x2,y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8b5cf6" strokeWidth="0.8" strokeOpacity="0.25" />
      ))}
      {/* Nodes */}
      {[
        [900,100,5],[1050,200,7],[1150,120,4],[980,320,6],[1100,400,5],
        [850,420,8],[720,380,6],[800,260,5],[600,480,7],[700,600,4],
        [480,400,6],[560,280,5],[350,500,7],[450,620,4],[240,420,5],
        [320,300,6],[1150,520,4],[1050,620,5],[950,540,6],
      ].map(([cx,cy,r], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={r * 2.5} fill="#8b5cf6" fillOpacity="0.06" />
          <circle cx={cx} cy={cy} r={r} fill="#8b5cf6" fillOpacity="0.5" />
          <circle cx={cx} cy={cy} r={r * 0.5} fill="#c4b5fd" fillOpacity="0.9" />
        </g>
      ))}
      {/* Fade overlay from left to right */}
      <rect x="0" y="0" width="1200" height="800" fill="url(#fadeRight)" />
    </svg>
  )
}

function AuthModal({ onClose }) {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null); setLoading(true)
    if (mode === 'signup' && name.trim() && /[^a-zA-Z\s]/.test(name)) {
      setError('Name must contain only letters.')
      setLoading(false)
      return
    }
    try {
      const fn = mode === 'login' ? signIn(email, password) : signUp(email, password, name)
      const { error } = await fn
      if (error) throw error
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/75 backdrop-blur-lg" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md rounded-2xl p-8 shadow-2xl overflow-hidden"
        style={{ background: 'rgba(15,23,42,0.92)', border: '1px solid rgba(139,92,246,0.2)', backdropFilter: 'blur(24px)' }}
      >
        {/* Glow inside modal */}
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />

        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
          <X size={16} />
        </button>

        <div className="flex items-center gap-2.5 mb-6 relative">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-blue-600 flex items-center justify-center text-white font-bold shadow-lg shadow-violet-500/30">L</div>
          <span className="text-white font-bold text-lg">LearnAI</span>
        </div>

        <h2 className="text-2xl font-bold text-white mb-1 relative">{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
        <p className="text-slate-400 text-sm mb-6 relative">{mode === 'login' ? 'Sign in to continue learning.' : 'Start learning smarter for free.'}</p>

        <form onSubmit={handleSubmit} className="space-y-4 relative" autoComplete="off">
          <input type="text" name="fakeuser" style={{ display: 'none' }} readOnly />
          <input type="password" name="fakepass" style={{ display: 'none' }} readOnly />
          {mode === 'signup' && (
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">Name</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" className="input" autoComplete="new-password" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" className="input" autoComplete="new-password" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="Min. 8 characters" minLength={8} className="input" autoComplete="new-password" />
          </div>
          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-sm text-rose-400">{error}</motion.div>
            )}
          </AnimatePresence>
          <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
            className="btn btn-primary w-full py-3 text-base mt-1">
            {loading
              ? <span className="flex items-center justify-center gap-2"><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />{mode === 'login' ? 'Signing in…' : 'Creating account…'}</span>
              : mode === 'login' ? 'Sign in' : 'Create account'}
          </motion.button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-5 relative">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button onClick={() => { setMode(m => m === 'login' ? 'signup' : 'login'); setError(null) }}
            className="text-violet-400 font-semibold hover:text-violet-300 transition-colors">
            {mode === 'login' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </motion.div>
    </div>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [showModal, setShowModal] = useState(false)
  const heroRef = useRef(null)
  const { scrollY } = useScroll()
  const bgY = useTransform(scrollY, [0, 600], [0, 120])
  const bgOpacity = useTransform(scrollY, [0, 400], [1, 0.3])

  useEffect(() => { if (user) navigate('/dashboard') }, [user, navigate])

  return (
    <div className="min-h-screen text-white overflow-x-hidden" style={{ background: '#0f172a' }}>

      {/* ── HERO SECTION ─────────────────────────────────────── */}
      <section ref={heroRef} className="relative min-h-screen flex flex-col overflow-hidden">

        {/* Neural network background with parallax */}
        <motion.div style={{ y: bgY, opacity: bgOpacity }}
          className="absolute inset-0 pointer-events-none">
          <NeuralBg />
        </motion.div>

        {/* Gradient overlay: dark left, transparent right */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'linear-gradient(105deg, #0f172a 40%, rgba(15,23,42,0.85) 65%, rgba(15,23,42,0.4) 100%)' }} />

        {/* Floating glow blobs */}
        <motion.div
          animate={{ y: [0, -24, 0], x: [0, 12, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute top-20 left-10 w-72 h-72 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 70%)', filter: 'blur(40px)' }}
        />
        <motion.div
          animate={{ y: [0, 20, 0], x: [0, -16, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
          className="absolute bottom-32 right-20 w-96 h-96 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(59,130,246,0.15) 0%, transparent 70%)', filter: 'blur(50px)' }}
        />
        <motion.div
          animate={{ y: [0, -16, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 4 }}
          className="absolute top-1/2 left-1/3 w-64 h-64 rounded-full pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%)', filter: 'blur(60px)' }}
        />

        {/* ── NAV ── */}
        <nav className="relative z-20 flex items-center justify-between px-6 lg:px-16 py-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-base shadow-lg shadow-violet-500/30"
              style={{ background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)' }}>L</div>
            <span className="text-white font-bold text-xl tracking-tight">LearnAI</span>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setShowModal(true)}
              className="text-slate-300 hover:text-white text-sm font-medium transition-colors px-4 py-2">
              Sign in
            </button>
            <motion.button whileHover={{ scale: 1.03, boxShadow: '0 0 24px rgba(139,92,246,0.5)' }} whileTap={{ scale: 0.97 }}
              onClick={() => setShowModal(true)}
              className="px-5 py-2.5 text-sm font-semibold text-white rounded-xl transition-all duration-200"
              style={{ background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)' }}>
              Get Started Free
            </motion.button>
          </div>
        </nav>

        {/* ── HERO CONTENT ── */}
        <div className="relative z-10 flex-1 flex items-center px-6 lg:px-16 pb-20 pt-8">
          <div className="max-w-2xl">

            {/* Badge */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium mb-8"
              style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.3)', color: '#c4b5fd' }}>
              <Sparkles size={13} />
              AI-Powered Learning Platform
            </motion.div>

            {/* Heading */}
            <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }}
              className="text-5xl lg:text-6xl xl:text-7xl font-bold leading-[1.08] tracking-tight mb-6">
              Transform any PDF into
              <br />
              <span style={{ background: 'linear-gradient(90deg, #a78bfa, #60a5fa, #67e8f9)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                an interactive lesson
              </span>
            </motion.h1>

            {/* Subtext */}
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
              className="text-lg lg:text-xl leading-relaxed mb-10" style={{ color: '#94a3b8' }}>
              Upload a document. AI generates a <strong className="text-slate-200">summary</strong>,{' '}
              <strong className="text-slate-200">quiz</strong>, and{' '}
              <strong className="text-slate-200">flashcards</strong> in seconds.
              Study smarter, not harder.
            </motion.p>

            {/* CTAs */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4">
              <motion.button
                whileHover={{ scale: 1.04, y: -2, boxShadow: '0 12px 40px -8px rgba(139,92,246,0.6)' }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowModal(true)}
                className="inline-flex items-center justify-center gap-3 px-8 py-4 text-white font-semibold text-base rounded-2xl transition-all duration-200 relative overflow-hidden group"
                style={{ background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)', boxShadow: '0 8px 32px -8px rgba(139,92,246,0.45)' }}>
                <span className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  style={{ background: 'linear-gradient(135deg, #7c3aed, #2563eb)' }} />
                <span className="relative">Get Started Free</span>
                <ArrowRight size={18} className="relative" />
              </motion.button>

              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => setShowModal(true)}
                className="inline-flex items-center justify-center gap-2 px-8 py-4 font-semibold text-base rounded-2xl transition-all duration-200"
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', color: '#cbd5e1' }}>
                Sign in
              </motion.button>
            </motion.div>

            {/* Social proof */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}
              className="flex items-center gap-3 mt-8">
              <div className="flex -space-x-2">
                {['#8b5cf6','#3b82f6','#10b981','#f59e0b'].map((c, i) => (
                  <div key={i} className="w-7 h-7 rounded-full border-2 border-slate-900 flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: c }}>
                    {String.fromCharCode(65 + i)}
                  </div>
                ))}
              </div>
              <p className="text-sm" style={{ color: '#64748b' }}>
                <span style={{ color: '#94a3b8' }}>1,000+ students</span> already learning smarter
              </p>
            </motion.div>
          </div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
          style={{ background: 'linear-gradient(to bottom, transparent, #0f172a)' }} />
      </section>

      {/* ── FEATURES ─────────────────────────────────────────── */}
      <section className="relative px-6 lg:px-16 py-24 max-w-6xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">Everything you need to learn faster</h2>
          <p className="text-lg max-w-xl mx-auto" style={{ color: '#64748b' }}>One upload. Four powerful study tools. Powered by AI.</p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.4 }}
              whileHover={{ y: -6, transition: { duration: 0.2 } }}
              className="p-6 rounded-2xl transition-colors duration-200 group cursor-default"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(139,92,246,0.35)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                style={{ background: 'rgba(139,92,246,0.12)', color: '#a78bfa' }}>
                <f.icon size={20} />
              </div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: '#64748b' }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────── */}
      <section className="relative px-6 lg:px-16 py-24 max-w-4xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="text-center mb-16">
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">How it works</h2>
          <p className="text-lg" style={{ color: '#64748b' }}>Three steps to smarter studying</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {STEPS.map((s, i) => (
            <motion.div key={s.n}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.15, duration: 0.4 }}
              className="relative text-center">
              {i < STEPS.length - 1 && (
                <div className="hidden md:block absolute top-8 left-[62%] w-[76%] h-px"
                  style={{ background: 'linear-gradient(to right, rgba(139,92,246,0.4), transparent)' }} />
              )}
              <div className="w-16 h-16 mx-auto mb-5 rounded-2xl flex items-center justify-center"
                style={{ background: 'rgba(139,92,246,0.12)', border: '1px solid rgba(139,92,246,0.25)', color: '#a78bfa' }}>
                <s.icon size={24} />
              </div>
              <p className="text-xs font-bold tracking-widest mb-2" style={{ color: '#8b5cf6' }}>{s.n}</p>
              <h3 className="font-semibold text-white text-lg mb-2">{s.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: '#64748b' }}>{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── CTA BANNER ───────────────────────────────────────── */}
      <section className="relative px-6 py-24 text-center overflow-hidden">
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(139,92,246,0.12) 0%, transparent 70%)' }} />
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="relative max-w-2xl mx-auto p-12 rounded-3xl"
          style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(139,92,246,0.2)', backdropFilter: 'blur(12px)' }}>
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">Ready to learn smarter?</h2>
          <p className="text-lg mb-8" style={{ color: '#64748b' }}>Join thousands of students using AI to study more effectively.</p>
          <motion.button whileHover={{ scale: 1.04, y: -2, boxShadow: '0 12px 40px -8px rgba(139,92,246,0.6)' }} whileTap={{ scale: 0.97 }}
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-8 py-4 text-white font-semibold text-base rounded-2xl transition-all duration-200"
            style={{ background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)', boxShadow: '0 8px 32px -8px rgba(139,92,246,0.45)' }}>
            Get Started Free
            <ArrowRight size={18} />
          </motion.button>
        </motion.div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────── */}
      <footer className="relative px-6 py-8 text-center text-sm" style={{ borderTop: '1px solid rgba(255,255,255,0.05)', color: '#334155' }}>
        © 2025 LearnAI — Built with AI
      </footer>

      <AnimatePresence>
        {showModal && <AuthModal onClose={() => setShowModal(false)} />}
      </AnimatePresence>
    </div>
  )
}
