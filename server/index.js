// server/index.js — LearnAI Express server
import express from 'express'
import cors from 'cors'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import dotenv from 'dotenv'

dotenv.config()

import { pool } from './db.js'
import { processDocument } from './processor.js'
import { ragAnswer } from './rag.js'

// ── Startup migration ─────────────────────────────────────────
async function migrate() {
  try {
    await pool.query(`ALTER TABLE documents ADD COLUMN IF NOT EXISTS error_message TEXT`)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS document_chunks (
        id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        document_id  UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        chunk_text   TEXT NOT NULL,
        chunk_index  INTEGER NOT NULL,
        embedding    TEXT,
        created_at   TIMESTAMPTZ DEFAULT NOW()
      )
    `)
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_chunks_document_id ON document_chunks(document_id)`)
    await pool.query(`ALTER TABLE document_chunks ADD COLUMN IF NOT EXISTS embedding TEXT`)
    console.log('DB migration: tables ensured')
  } catch (err) {
    console.warn('Migration warning:', err.message)
  }
}
migrate()

const app = express()
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production'
const JWT_EXPIRES = '7d'

// ── File upload ───────────────────────────────────────────────
const uploadDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '')
    cb(null, `${Date.now()}_${safe}`)
  },
})
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true)
    else cb(new Error('Only PDF files are allowed'))
  },
})

// ── CORS ──────────────────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  process.env.CLIENT_URL,
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    callback(new Error(`CORS blocked: ${origin}`))
  },
  credentials: true,
}))
app.use(express.json())

// ── Auth middleware ───────────────────────────────────────────
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'No token provided' })
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}

// ══════════════════════════════════════════════════════════════
// AUTH ROUTES
// ══════════════════════════════════════════════════════════════

app.post('/auth/signup', async (req, res) => {
  const { email, password, name } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' })
  if (name && /[^a-zA-Z\s]/.test(name)) return res.status(400).json({ error: 'Name must contain only letters' })
  try {
    const exists = await pool.query('SELECT id FROM users WHERE email=$1', [email.toLowerCase()])
    if (exists.rows.length > 0) return res.status(409).json({ error: 'Email already in use' })
    const hash = await bcrypt.hash(password, 12)
    const { rows } = await pool.query(
      'INSERT INTO users (email, password_hash, name) VALUES ($1,$2,$3) RETURNING id, email, name',
      [email.toLowerCase(), hash, name || null]
    )
    const user = rows[0]
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRES })
    res.status(201).json({ token, user })
  } catch (err) {
    console.error('Signup error:', err)
    res.status(500).json({ error: 'Server error during signup' })
  }
})

app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' })
  try {
    const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [email.toLowerCase()])
    if (rows.length === 0) return res.status(401).json({ error: 'Invalid email or password' })
    const valid = await bcrypt.compare(password, rows[0].password_hash)
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' })
    const user = rows[0]
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_EXPIRES })
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } })
  } catch (err) {
    console.error('Login error:', err)
    res.status(500).json({ error: 'Server error during login' })
  }
})

app.get('/auth/me', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, email, name, created_at FROM users WHERE id=$1', [req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'User not found' })
    res.json({ user: rows[0] })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// ══════════════════════════════════════════════════════════════
// DOCUMENT ROUTES
// ══════════════════════════════════════════════════════════════

// Serve uploaded PDFs (authenticated via header or query token)
app.get('/files/:filename', (req, res) => {
  const token = req.headers.authorization?.split(' ')[1] || req.query.token
  if (!token) return res.status(401).json({ error: 'No token' })
  try {
    jwt.verify(token, JWT_SECRET)
  } catch {
    return res.status(401).json({ error: 'Invalid token' })
  }
  const filePath = path.join(uploadDir, req.params.filename)
  const resolved = path.resolve(filePath)
  if (!resolved.startsWith(path.resolve(uploadDir)) || !fs.existsSync(resolved)) {
    return res.status(404).json({ error: 'File not found' })
  }
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', 'inline')
  res.sendFile(resolved)
})

app.post('/documents/upload', auth, upload.single('pdf'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No PDF file provided' })
  const filePath = req.file.path
  const fileName = req.file.originalname
  try {
    const { rows } = await pool.query(
      `INSERT INTO documents (user_id, name, storage_path, status, progress)
       VALUES ($1, $2, $3, 'processing', 5) RETURNING id`,
      [req.user.id, fileName, filePath]
    )
    const documentId = rows[0].id
    res.json({ documentId, message: 'Upload successful, AI processing started' })
    processDocument(documentId, filePath)
  } catch (err) {
    console.error('Upload error:', err)
    fs.unlink(filePath, () => {})
    res.status(500).json({ error: err.message || 'Upload failed' })
  }
})

app.post('/documents/:id/retry', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, storage_path, status FROM documents WHERE id=$1 AND user_id=$2',
      [req.params.id, req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Document not found' })
    const doc = rows[0]
    if (doc.status === 'processing') return res.status(400).json({ error: 'Already processing' })
    if (!doc.storage_path || !fs.existsSync(doc.storage_path)) {
      return res.status(400).json({ error: 'Original file no longer available' })
    }
    await pool.query(
      `UPDATE documents SET status='processing', progress=5, error_message=NULL WHERE id=$1`,
      [doc.id]
    )
    res.json({ message: 'Reprocessing started' })
    processDocument(doc.id, doc.storage_path)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// POST /documents/:id/chat — RAG-powered grounded Q&A
app.post('/documents/:id/chat', auth, async (req, res) => {
  const { message } = req.body
  if (!message?.trim()) return res.status(400).json({ error: 'Message is required' })

  try {
    // Verify document belongs to user
    const { rows } = await pool.query(
      'SELECT id, name, status FROM documents WHERE id=$1 AND user_id=$2',
      [req.params.id, req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Document not found' })
    if (rows[0].status !== 'ready') {
      return res.status(400).json({ error: 'Document is still processing. Please wait.' })
    }

    const result = await ragAnswer(req.params.id, message.trim())
    res.json({
      answer: result.answer,
      grounded: result.grounded,
      sources: result.chunks, // optional: show source previews in UI
    })
  } catch (err) {
    console.error('RAG chat error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

app.get('/documents', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT d.*,
         (SELECT row_to_json(ac) FROM ai_content ac WHERE ac.document_id = d.id) AS ai_content,
         (SELECT row_to_json(qs) FROM quiz_scores qs WHERE qs.document_id = d.id AND qs.user_id = $1 LIMIT 1) AS quiz_score
       FROM documents d WHERE d.user_id = $1 ORDER BY d.created_at DESC`,
      [req.user.id]
    )
    res.json(rows.map(r => ({
      ...r,
      ai_content:  r.ai_content ? [r.ai_content] : [],
      quiz_scores: r.quiz_score ? [r.quiz_score] : [],
    })))
  } catch (err) {
    console.error('GET /documents:', err)
    res.status(500).json({ error: err.message })
  }
})

app.get('/documents/:id/status', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, status, progress, error_message FROM documents WHERE id=$1 AND user_id=$2',
      [req.params.id, req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Document not found' })
    res.json(rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/documents/:id', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT d.*,
         (SELECT row_to_json(ac) FROM ai_content ac WHERE ac.document_id = d.id) AS ai_content
       FROM documents d WHERE d.id = $1 AND d.user_id = $2`,
      [req.params.id, req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Document not found' })
    const doc = rows[0]
    doc.ai_content = doc.ai_content ? [doc.ai_content] : []
    res.json(doc)
  } catch (err) {
    console.error('GET /documents/:id:', err)
    res.status(500).json({ error: err.message })
  }
})

app.delete('/documents/:id', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT storage_path FROM documents WHERE id=$1 AND user_id=$2',
      [req.params.id, req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Document not found' })
    if (rows[0].storage_path) fs.unlink(rows[0].storage_path, () => {})
    await pool.query('DELETE FROM documents WHERE id=$1', [req.params.id])
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ══════════════════════════════════════════════════════════════
// STATS
// ══════════════════════════════════════════════════════════════

app.get('/stats', auth, async (req, res) => {
  try {
    const [{ rows: docs }, { rows: scores }, { rows: aiRows }] = await Promise.all([
      pool.query('SELECT id, status FROM documents WHERE user_id=$1', [req.user.id]),
      pool.query('SELECT score, total FROM quiz_scores WHERE user_id=$1', [req.user.id]),
      pool.query(
        `SELECT ac.flashcards FROM ai_content ac
         JOIN documents d ON d.id = ac.document_id
         WHERE d.user_id=$1 AND ac.flashcards IS NOT NULL`,
        [req.user.id]
      ),
    ])
    let totalFlashcards = 0
    for (const row of aiRows) {
      try {
        const cards = typeof row.flashcards === 'string' ? JSON.parse(row.flashcards) : row.flashcards
        if (Array.isArray(cards)) totalFlashcards += cards.length
      } catch { }
    }
    const avgScore = scores.length > 0
      ? Math.round(scores.reduce((a, s) => a + (s.score / s.total) * 100, 0) / scores.length)
      : 0
    res.json({ totalDocs: docs.length, readyDocs: docs.filter(d => d.status === 'ready').length, totalQuizzes: scores.length, totalFlashcards, avgScore })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ══════════════════════════════════════════════════════════════
// QUIZ SCORES
// ══════════════════════════════════════════════════════════════

// GET /documents/:id/topics — AI-extracted clean topic titles
app.get('/documents/:id/topics', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT d.name, ac.summary FROM documents d
       LEFT JOIN ai_content ac ON ac.document_id = d.id
       WHERE d.id = $1 AND d.user_id = $2 AND d.status = 'ready'`,
      [req.params.id, req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Document not found' })
    const doc = rows[0]

    let summaryText = ''
    try {
      const s = JSON.parse(doc.summary || '{}')
      if (s.overview) summaryText += s.overview + '\n'
      if (s.keyPoints?.length) summaryText += s.keyPoints.join('\n')
    } catch { }

    if (!summaryText.trim()) {
      return res.json({ topics: [] })
    }

    const prompt = `Extract 6-8 clear, concise topic titles from this document summary.
Each topic should be 2-4 words maximum, like a chapter heading or subject area.
Return ONLY a JSON array of strings. No explanations, no numbering, just the array.
Example: ["Data Structures", "Binary Search", "Memory Management", "Sorting Algorithms"]

Document: "${doc.name}"
Summary: ${summaryText.slice(0, 800)}`

    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 200,
      }),
    })

    if (!r.ok) throw new Error(`Groq error ${r.status}`)
    const data = await r.json()
    let raw = data.choices[0].message.content?.trim() || '[]'
    if (raw.startsWith('```')) raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
    const s = raw.indexOf('['), e = raw.lastIndexOf(']')
    if (s !== -1 && e > s) raw = raw.slice(s, e + 1)
    const topics = JSON.parse(raw)
    res.json({ topics: Array.isArray(topics) ? topics.slice(0, 8) : [] })
  } catch (err) {
    console.error('Topics error:', err.message)
    res.json({ topics: [] }) // fail silently — topics are optional
  }
})

// POST /documents/:id/generate-quiz — generate a fresh quiz on demand
app.post('/documents/:id/generate-quiz', auth, async (req, res) => {
  const { topic, difficulty = 'medium' } = req.body
  try {
    const { rows } = await pool.query(
      `SELECT d.name, ac.summary FROM documents d
       LEFT JOIN ai_content ac ON ac.document_id = d.id
       WHERE d.id = $1 AND d.user_id = $2 AND d.status = 'ready'`,
      [req.params.id, req.user.id]
    )
    if (rows.length === 0) return res.status(404).json({ error: 'Document not found or not ready' })
    const doc = rows[0]
    let context = `Document: "${doc.name}"\n`
    try {
      const s = JSON.parse(doc.summary || '{}')
      if (s.keyPoints?.length) context += `Key topics: ${s.keyPoints.join(', ')}\n`
      if (s.overview) context += `Overview: ${s.overview}\n`
    } catch { }

    const topicLine = topic
      ? `Focus specifically on the topic: "${topic}".`
      : 'Cover different aspects — mix conceptual, factual, and application questions.'

    const difficultyGuide = {
      easy: 'Use simple, direct questions. Test basic recall and definitions. Options should be clearly distinct.',
      medium: 'Mix recall and understanding questions. Some options should be plausible distractors.',
      hard: 'Use complex, analytical questions. Test deep understanding, application, and edge cases. Make distractors very similar to the correct answer.'
    }[difficulty] || ''

    const seed = Math.floor(Math.random() * 99999)

    const prompt = `You are an AI tutor. Generate 5 NEW multiple-choice questions about this document.
${topicLine}
Difficulty: ${difficulty.toUpperCase()} — ${difficultyGuide}
Variation seed: ${seed} (use this to ensure unique questions each time).
Return ONLY a valid JSON array, no markdown, no extra text:
[{"question":"...","options":["A","B","C","D"],"answer":0,"explanation":"..."}]

${context}`

    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.85,
        max_tokens: 1200,
      }),
    })
    if (!r.ok) throw new Error(`Groq error ${r.status}`)
    const data = await r.json()
    let raw = data.choices[0].message.content?.trim() || '[]'
    if (raw.startsWith('```')) raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
    const s = raw.indexOf('['), e = raw.lastIndexOf(']')
    if (s !== -1 && e > s) raw = raw.slice(s, e + 1)
    const quiz = JSON.parse(raw)
    if (!Array.isArray(quiz) || quiz.length === 0) throw new Error('Invalid quiz response')
    res.json({ quiz })
  } catch (err) {
    console.error('Generate quiz error:', err.message)
    res.status(500).json({ error: err.message })
  }
})

app.post('/quiz-scores', auth, async (req, res) => {
  const { documentId, score, total } = req.body
  if (!documentId || score == null || !total) return res.status(400).json({ error: 'documentId, score, and total required' })
  try {
    await pool.query(
      `INSERT INTO quiz_scores (document_id, user_id, score, total, completed_at)
       VALUES ($1,$2,$3,$4,NOW())
       ON CONFLICT (document_id, user_id) DO UPDATE SET score=$3, total=$4, completed_at=NOW()`,
      [documentId, req.user.id, score, total]
    )
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ══════════════════════════════════════════════════════════════
// NOTES
// ══════════════════════════════════════════════════════════════

app.get('/notes/:documentId', auth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT content FROM document_notes WHERE document_id=$1 AND user_id=$2',
      [req.params.documentId, req.user.id]
    )
    res.json({ content: rows[0]?.content || '' })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/notes/:documentId', auth, async (req, res) => {
  const { content } = req.body
  try {
    await pool.query(
      `INSERT INTO document_notes (document_id, user_id, content, updated_at)
       VALUES ($1,$2,$3,NOW())
       ON CONFLICT (document_id, user_id) DO UPDATE SET content=$3, updated_at=NOW()`,
      [req.params.documentId, req.user.id, content || '']
    )
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Start ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001
app.listen(PORT, () => console.log(`LearnAI server running on port ${PORT}`))
