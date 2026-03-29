// pages/LoginPage.jsx — email/password sign in + sign up
import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../supabase/AuthContext'
import { Button, Card } from '../components/ui'

export default function LoginPage() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState('login')           // 'login' | 'signup'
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
        setSuccess('Check your email to confirm your account, then log in.')
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50 flex">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-float" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-6xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          
          {/* Left panel — branding */}
          <div className="text-center lg:text-left animate-fade-up">
            <div className="flex items-center justify-center lg:justify-start gap-3 mb-8">
              <div className="w-12 h-12 gradient-primary rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-medium">L</div>
              <span className="font-display text-3xl font-bold gradient-text">LearnAI</span>
            </div>
            
            <h1 className="font-display text-4xl lg:text-6xl font-bold leading-tight mb-6">
              Transform PDFs into<br />
              <span className="gradient-text">interactive lessons.</span>
            </h1>
            
            <p className="text-neutral-600 text-lg leading-relaxed mb-8 max-w-lg">
              Upload any document. Get an AI-generated summary, quiz, and flashcards — instantly.
            </p>

            {/* Feature list */}
            <div className="space-y-4 max-w-md">
              {[
                { icon: '📄', title: 'Smart Summaries', desc: 'AI-powered content extraction' },
                { icon: '✏️', title: 'Adaptive Quizzes', desc: 'Personalized learning assessments' },
                { icon: '🃏', title: 'Flashcard Decks', desc: 'Interactive study materials' },
                { icon: '📈', title: 'Progress Tracking', desc: 'Monitor your learning journey' },
              ].map((feature, index) => (
                <div key={feature.title} className="flex items-start gap-4 animate-fade-up" style={{ animationDelay: `${index * 100}ms` }}>
                  <div className="text-2xl flex-shrink-0">{feature.icon}</div>
                  <div>
                    <h3 className="font-semibold text-neutral-900 mb-1">{feature.title}</h3>
                    <p className="text-neutral-600 text-sm">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right panel — form */}
          <div className="animate-scale-in">
            <Card className="p-8 lg:p-10 shadow-strong">
              <div className="mb-8">
                <h2 className="font-display text-3xl font-bold text-neutral-900 mb-2">
                  {mode === 'login' ? 'Welcome back' : 'Create account'}
                </h2>
                <p className="text-neutral-600 text-base">
                  {mode === 'login' ? 'Sign in to continue your learning journey.' : 'Start learning smarter today.'}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-neutral-900">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="you@example.com"
                    className="input"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-neutral-900">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Min. 8 characters"
                    minLength={8}
                    className="input"
                  />
                </div>

                {/* Error / success messages */}
                {error && (
                  <div className="p-4 bg-error-50 border border-error-200 rounded-xl text-sm text-error-700 animate-fade-up">
                    {error}
                  </div>
                )}
                {success && (
                  <div className="p-4 bg-success-50 border border-success-200 rounded-xl text-sm text-success-700 animate-fade-up">
                    {success}
                  </div>
                )}

                <Button 
                  type="submit" 
                  variant="primary" 
                  className="w-full text-lg py-4" 
                  size="lg" 
                  loading={loading}
                >
                  {mode === 'login' ? 'Sign in' : 'Create account'}
                </Button>
              </form>

              <div className="mt-8 text-center">
                <p className="text-neutral-600 text-sm">
                  {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
                  <button
                    onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(null); setSuccess(null) }}
                    className="text-primary-600 font-semibold hover:text-primary-700 transition-colors"
                  >
                    {mode === 'login' ? 'Sign up' : 'Sign in'}
                  </button>
                </p>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
