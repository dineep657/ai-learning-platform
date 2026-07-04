// server/rag.js — Semantic RAG with embeddings (HuggingFace all-MiniLM-L6-v2)
import { pool } from './db.js'

const FALLBACK = 'This question is not covered in the uploaded document.'
const SIMILARITY_THRESHOLD = 0.30  // minimum cosine similarity to consider relevant
const TOP_N = 4                     // max chunks to send to AI
const HF_MODEL = 'sentence-transformers/all-MiniLM-L6-v2'

// ── EMBEDDING GENERATION ─────────────────────────────────────
/**
 * Generate a 384-dim embedding vector using HuggingFace Inference API.
 * Free tier: ~a few hundred requests/hour. No credit card needed.
 * Get a free token at https://huggingface.co/settings/tokens
 */
async function generateEmbedding(text) {
  const hfToken = process.env.HF_API_TOKEN
  if (!hfToken) throw new Error('HF_API_TOKEN not set in server/.env — get a free token at https://huggingface.co/settings/tokens')

  // Truncate to ~500 words to stay within model limits
  const truncated = text.split(/\s+/).slice(0, 500).join(' ')

  const res = await fetch(
    `https://api-inference.huggingface.co/models/${HF_MODEL}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hfToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inputs: truncated }),
    }
  )

  if (!res.ok) {
    const err = await res.text()
    // Model may be loading (cold start) — retry once after 10s
    if (res.status === 503) {
      console.log('[embed] Model loading, retrying in 10s...')
      await new Promise(r => setTimeout(r, 10000))
      return generateEmbedding(text)
    }
    throw new Error(`HuggingFace embedding error ${res.status}: ${err}`)
  }

  const data = await res.json()
  // HF returns array of embeddings for batch, or single array for single input
  const embedding = Array.isArray(data[0]) ? data[0] : data
  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error('Invalid embedding response from HuggingFace')
  }
  return embedding
}

// ── COSINE SIMILARITY ────────────────────────────────────────
function cosineSimilarity(a, b) {
  if (a.length !== b.length) return 0
  let dot = 0, normA = 0, normB = 0
  for (let i = 0; i < a.length; i++) {
    dot   += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom === 0 ? 0 : dot / denom
}

// ── CHUNKING ─────────────────────────────────────────────────
export function chunkText(text, targetWords = 600) {
  const paragraphs = text.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
  const chunks = []
  let current = [], wordCount = 0

  for (const para of paragraphs) {
    const words = para.split(/\s+/).length
    if (wordCount + words > targetWords && current.length > 0) {
      chunks.push(current.join('\n\n'))
      current = []; wordCount = 0
    }
    current.push(para); wordCount += words
  }
  if (current.length > 0) chunks.push(current.join('\n\n'))

  // Fallback: word-count split if no paragraph breaks
  if (chunks.length <= 1 && text.split(/\s+/).length > targetWords) {
    const words = text.split(/\s+/)
    const result = []
    for (let i = 0; i < words.length; i += targetWords) {
      result.push(words.slice(i, i + targetWords).join(' '))
    }
    return result
  }
  return chunks
}

// ── STORE CHUNKS WITH EMBEDDINGS ─────────────────────────────
export async function storeChunks(documentId, text) {
  const chunks = chunkText(text)
  console.log(`[rag] Generating embeddings for ${chunks.length} chunks...`)

  await pool.query('DELETE FROM document_chunks WHERE document_id = $1', [documentId])

  for (let i = 0; i < chunks.length; i++) {
    let embedding = null
    try {
      embedding = await generateEmbedding(chunks[i])
      // Small delay to avoid rate limiting
      if (i < chunks.length - 1) await new Promise(r => setTimeout(r, 200))
    } catch (err) {
      console.warn(`[rag] Embedding failed for chunk ${i} (storing without): ${err.message}`)
    }

    await pool.query(
      `INSERT INTO document_chunks (document_id, chunk_text, chunk_index, embedding)
       VALUES ($1, $2, $3, $4)`,
      [documentId, chunks[i], i, embedding ? JSON.stringify(embedding) : null]
    )
  }

  console.log(`[rag] Stored ${chunks.length} chunks with embeddings`)
  return chunks.length
}

// ── SEMANTIC RETRIEVAL ───────────────────────────────────────
export async function retrieveRelevantChunks(documentId, question, topN = TOP_N) {
  const { rows } = await pool.query(
    'SELECT chunk_text, chunk_index, embedding FROM document_chunks WHERE document_id = $1 ORDER BY chunk_index',
    [documentId]
  )

  if (rows.length === 0) return []

  const hasEmbeddings = rows.some(r => r.embedding !== null)
  const hfToken = process.env.HF_API_TOKEN

  // Try semantic search if token + embeddings available
  if (hfToken && hfToken !== 'your_hf_token_here' && hasEmbeddings) {
    try {
      const questionEmbedding = await generateEmbedding(question)
      const scored = rows
        .filter(r => r.embedding !== null)
        .map(row => {
          const chunkEmbed = typeof row.embedding === 'string'
            ? JSON.parse(row.embedding)
            : row.embedding
          return { ...row, score: cosineSimilarity(questionEmbedding, chunkEmbed), mode: 'semantic' }
        })
      scored.sort((a, b) => b.score - a.score)
      const top = scored.slice(0, topN)
      console.log(`[rag] Semantic scores: ${top.map(c => c.score.toFixed(3)).join(', ')}`)
      return top
    } catch (err) {
      console.warn(`[rag] Semantic search failed (${err.message}) — switching to keyword`)
    }
  }

  // Keyword fallback
  console.log('[rag] Using keyword matching')
  return keywordFallback(rows, question, topN)
}

// Keyword fallback (used when embeddings unavailable)
function keywordFallback(rows, question, topN) {
  const STOPWORDS = new Set(['a','an','the','is','are','was','were','be','been',
    'have','has','had','do','does','did','will','would','could','should','and',
    'but','or','in','on','at','by','to','of','it','this','that','with','from'])
  const qWords = [...new Set(
    question.toLowerCase().replace(/[^a-z0-9\s]/g,'').split(/\s+/)
      .filter(w => w.length > 2 && !STOPWORDS.has(w))
  )]
  const scored = rows.map(row => {
    const text = row.chunk_text.toLowerCase()
    const score = qWords.reduce((s, w) => {
      const m = (text.match(new RegExp(`\\b${w}\\b`, 'g')) || []).length
      return s + (m > 0 ? 1 + Math.log(m) : 0)
    }, 0)
    return { ...row, score, mode: 'keyword' }
  })
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, topN)
}

// ── RAG PIPELINE ─────────────────────────────────────────────
export async function ragAnswer(documentId, question) {
  const chunks = await retrieveRelevantChunks(documentId, question)

  // Check relevance threshold — adapts to semantic (0-1) vs keyword (0-N) scores
  const isSemantic = chunks[0]?.mode === 'semantic'
  const threshold = isSemantic ? SIMILARITY_THRESHOLD : 0.5
  if (chunks.length === 0 || chunks[0].score < threshold) {
    console.log(`[rag] Top score ${chunks[0]?.score?.toFixed(3) ?? 0} below threshold — returning fallback`)
    return { answer: FALLBACK, chunks: [], grounded: false }
  }

  // Build context from top chunks
  const context = chunks
    .map((c, i) => `[Section ${i + 1}]\n${c.chunk_text}`)
    .join('\n\n---\n\n')

  const groqKey = process.env.GROQ_API_KEY
  if (!groqKey) throw new Error('GROQ_API_KEY not set in server/.env')

  const prompt = `You are an AI assistant answering ONLY using the provided document context.

STRICT RULES:
- Answer ONLY if the answer exists in the context below
- If NOT found, respond EXACTLY with: "${FALLBACK}"
- Do NOT guess or add information not in the context
- Keep answers clear and concise

Context:
${context}

Question: ${question}`

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${groqKey}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      max_tokens: 600,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Groq API error ${res.status}: ${err}`)
  }

  const data = await res.json()
  let answer = data.choices[0].message.content?.trim() || FALLBACK

  // Post-validation: override if fallback phrase detected
  if (answer.toLowerCase().includes('not covered in the uploaded document')) {
    answer = FALLBACK
  }

  return {
    answer,
    grounded: answer !== FALLBACK,
    chunks: chunks.map(c => ({
      index: c.chunk_index,
      preview: c.chunk_text.slice(0, 120) + '…',
      score: parseFloat(c.score.toFixed(3)),
    })),
  }
}
