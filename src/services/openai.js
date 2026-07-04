// services/ai.js — Groq API integration (free tier: 20 req/min, 500K tokens/day)
// Get API key: https://console.groq.com/keys

const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY
const API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = 'llama-3.1-8b-instant' // or 'mixtral-8x7b-32768', 'gemma-7b-it'

/**
 * Core chat completion with retry using Groq API
 */
async function callGroq(messages, temperature = 0.4, retries = 2) {
  if (!GROQ_API_KEY) throw new Error('Missing VITE_GROQ_API_KEY in .env')

  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature,
        max_tokens: 1500,
      }),
    })

    if (res.status === 429 && attempt < retries) {
      await new Promise(r => setTimeout(r, (attempt + 1) * 3000))
      continue
    }

    if (!res.ok) {
      const errText = await res.text()
      console.error('Groq API error response:', errText)
      throw new Error(`Groq API error (${res.status}): ${errText}`)
    }

    const data = await res.json()
    console.log('Groq response:', data)
    return data.choices?.[0]?.message?.content || ''
  }
}

/**
 * Safely parse JSON from AI response — strips markdown fences
 */
function safeJsonParse(text, fallback) {
  console.log('Parsing AI response:', text.slice(0, 200))
  try {
    const clean = text
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim()
    return JSON.parse(clean)
  } catch (e) {
    console.warn('JSON parse failed:', e.message)
    return fallback
  }
}

/**
 * Smart text chunking preserving sentence boundaries
 */
export function chunkText(text, maxChars = 3500) {
  if (text.length <= maxChars) return [text]
  const sentences = text.split(/(?<=[.?!])\s+/)
  const chunks = []
  let current = ''
  for (const sentence of sentences) {
    if ((current + sentence).length > maxChars) {
      if (current) chunks.push(current.trim())
      current = sentence
    } else {
      current += ' ' + sentence
    }
  }
  if (current) chunks.push(current.trim())
  return chunks
}

/**
 * Generate structured document summary
 */
export async function generateSummary(text) {
  const excerpt = text.slice(0, 6000)
  const content = await callGroq([
    {
      role: 'system',
      content: `You are an expert educational content creator. Analyze the document and produce a clear, structured summary.
Return ONLY valid JSON (no markdown) in this exact shape:
{
  "title": "concise document title",
  "overview": "2-3 sentence overview of the main subject",
  "keyPoints": ["point 1", "point 2", "..."],
  "conclusion": "1-2 sentence conclusion or takeaway",
  "topics": ["topic1", "topic2"]
}
Rules: overview ≤120 words, 4-6 key points, topics are 1-3 words each.`,
    },
    { role: 'user', content: `Summarize this document:\n\n${excerpt}` },
  ])

  return safeJsonParse(content, {
    title: 'Document Summary',
    overview: content.slice(0, 200),
    keyPoints: [],
    conclusion: '',
    topics: [],
  })
}

/**
 * Generate 5 MCQ quiz questions
 */
export async function generateQuiz(text) {
  const excerpt = text.slice(0, 5500)
  const content = await callGroq([
    {
      role: 'system',
      content: `You are an expert assessment designer. Create exactly 5 multiple-choice questions from the document.
Return ONLY valid JSON array (no markdown):
[
  {
    "question": "clear question text",
    "options": ["option A", "option B", "option C", "option D"],
    "answer": 0,
    "explanation": "why the correct answer is right"
  }
]
Rules: "answer" is the 0-based index of the correct option. Make questions test conceptual understanding, not trivia. Keep explanations to 1-2 sentences.`,
    },
    { role: 'user', content: `Generate quiz for:\n\n${excerpt}` },
  ])

  return safeJsonParse(content, [])
}

/**
 * Generate 8 flashcard pairs
 */
export async function generateFlashcards(text) {
  const excerpt = text.slice(0, 5500)
  const content = await callGroq([
    {
      role: 'system',
      content: `You are a spaced-repetition expert. Create exactly 8 flashcards from the document.
Return ONLY valid JSON array (no markdown):
[
  {
    "front": "short concept or question (max 12 words)",
    "back": "clear, concise answer or definition (1-2 sentences)"
  }
]
Focus on the most important concepts, definitions, and relationships in the document.`,
    },
    { role: 'user', content: `Create flashcards for:\n\n${excerpt}` },
  ])

  return safeJsonParse(content, [])
}

/**
 * Main pipeline — generates all content in parallel for speed
 */
export async function processDocument(text) {
  const [summary, quiz, flashcards] = await Promise.all([
    generateSummary(text),
    generateQuiz(text),
    generateFlashcards(text),
  ])
  return { summary, quiz, flashcards }
}