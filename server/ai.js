// server/ai.js — AI content generation
// Primary: Groq (14,400 req/day free) → Fallback: Gemini
import { GoogleGenerativeAI } from '@google/generative-ai'

const MAX_TEXT_CHARS = 2500

function buildPrompt(text) {
  const trimmed = text.slice(0, MAX_TEXT_CHARS)
  console.log(`[ai] Input: ${trimmed.length} chars (original: ${text.length})`)
  return `You are an AI tutor. Return ONLY a valid JSON object (no markdown, no extra text).

JSON structure:
{"summary":{"title":"string","overview":"string","keyPoints":["5 points"],"conclusion":"string"},"quiz":[{"question":"string","options":["A","B","C","D"],"answer":0,"explanation":"string"}],"flashcards":[{"front":"string","back":"string"}]}

Rules: exactly 5 quiz questions, exactly 8 flashcards, answer = 0-based index.

Document:
${trimmed}`
}

function parseResponse(raw) {
  let cleaned = raw.trim()
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
  }
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start !== -1 && end > start) cleaned = cleaned.slice(start, end + 1)

  let parsed
  try {
    parsed = JSON.parse(cleaned)
  } catch (e) {
    console.error('[ai] Raw response:', raw.slice(0, 500))
    throw new Error(`AI returned invalid JSON: ${e.message}`)
  }
  if (!parsed.summary || typeof parsed.summary !== 'object')
    throw new Error('AI response missing "summary" field')
  if (!Array.isArray(parsed.quiz) || parsed.quiz.length === 0)
    throw new Error('AI response missing or empty "quiz" array')
  if (!Array.isArray(parsed.flashcards) || parsed.flashcards.length === 0)
    throw new Error('AI response missing or empty "flashcards" array')
  return parsed
}

// ── Groq (primary — 14,400 req/day free) ─────────────────────
async function callGroq(apiKey, text) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: buildPrompt(text) }],
      temperature: 0.3,
      max_tokens: 1500,
    }),
  })
  if (!res.ok) {
    const body = await res.text()
    let msg = `Groq error ${res.status}`
    try { msg = JSON.parse(body)?.error?.message || msg } catch { }
    throw new Error(msg)
  }
  const data = await res.json()
  const content = data.choices?.[0]?.message?.content
  if (!content) throw new Error('Groq returned empty response')
  return content
}

// ── Gemini (fallback) ─────────────────────────────────────────
async function callGemini(apiKey, text) {
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
  })
  const result = await model.generateContent(buildPrompt(text))
  return result.response.text()
}

// ── Main export ───────────────────────────────────────────────
export async function generateAIContent(text) {
  const groqKey   = process.env.GROQ_API_KEY
  const geminiKey = process.env.GEMINI_API_KEY

  // Try Groq first
  if (groqKey) {
    try {
      console.log('[ai] Using Groq (llama-3.3-70b-versatile)')
      const raw = await callGroq(groqKey, text)
      return parseResponse(raw)
    } catch (err) {
      console.warn('[ai] Groq failed:', err.message)
      if (!geminiKey || geminiKey === 'your_gemini_key_here') throw err
      console.log('[ai] Falling back to Gemini...')
    }
  }

  // Fall back to Gemini
  if (geminiKey && geminiKey !== 'your_gemini_key_here') {
    try {
      console.log('[ai] Using Gemini')
      const raw = await callGemini(geminiKey, text)
      return parseResponse(raw)
    } catch (err) {
      throw new Error(`Gemini failed: ${err.message}`)
    }
  }

  throw new Error('No AI API key configured. Set GROQ_API_KEY or GEMINI_API_KEY in server/.env')
}
