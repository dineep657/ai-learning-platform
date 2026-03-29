// services/openai.js — all OpenAI API interactions
// Sends extracted PDF text to GPT-4 to generate learning materials

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY
const API_URL = 'https://api.openai.com/v1/chat/completions'

/**
 * Core function to call OpenAI chat completions
 */
async function callOpenAI(messages, temperature = 0.5) {
  if (!OPENAI_API_KEY) throw new Error('Missing VITE_OPENAI_API_KEY in .env')

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini', // cost-efficient, fast model
      messages,
      temperature,
    }),
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error?.message || 'OpenAI API error')
  }

  const data = await res.json()
  return data.choices[0].message.content
}

/**
 * Splits large text into ~3000-char chunks with sentence-boundary awareness.
 * Prevents hitting token limits when processing long PDFs.
 */
export function chunkText(text, maxChars = 3000) {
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
 * Generates a structured summary of the PDF content.
 * Uses the first ~6000 chars to keep costs manageable.
 */
export async function generateSummary(text) {
  const excerpt = text.slice(0, 6000)
  const content = await callOpenAI([
    {
      role: 'system',
      content: `You are an expert educational assistant. Create a clear, well-structured summary of the provided document.
Format your response as JSON: { "title": "...", "overview": "...", "keyPoints": ["...", "...", "..."], "conclusion": "..." }
Keep overview under 150 words. Provide 4-6 key points. No markdown fences.`,
    },
    { role: 'user', content: `Summarize this document:\n\n${excerpt}` },
  ])

  try {
    return JSON.parse(content.replace(/```json|```/g, '').trim())
  } catch {
    // Fallback if JSON parse fails
    return { title: 'Document Summary', overview: content, keyPoints: [], conclusion: '' }
  }
}

/**
 * Generates 5 MCQ quiz questions from the PDF content.
 * Returns structured JSON for easy rendering.
 */
export async function generateQuiz(text) {
  const excerpt = text.slice(0, 5000)
  const content = await callOpenAI([
    {
      role: 'system',
      content: `You are an expert quiz creator. Generate exactly 5 multiple-choice questions based on the provided document.
Return ONLY valid JSON — no markdown, no extra text:
[{"question":"...","options":["A","B","C","D"],"answer":0,"explanation":"..."}]
- answer is the 0-based index of the correct option
- Make questions test genuine understanding, not trivial recall
- Explanations should be 1-2 sentences`,
    },
    { role: 'user', content: `Create quiz questions for:\n\n${excerpt}` },
  ])

  return JSON.parse(content.replace(/```json|```/g, '').trim())
}

/**
 * Generates 8 flashcard pairs (term → definition) from the PDF content.
 */
export async function generateFlashcards(text) {
  const excerpt = text.slice(0, 5000)
  const content = await callOpenAI([
    {
      role: 'system',
      content: `You are an expert at creating study flashcards. Generate exactly 8 flashcards from the document.
Return ONLY valid JSON:
[{"front":"Key concept or question (max 10 words)","back":"Clear answer or definition (1-2 sentences)"}]
No markdown fences, no extra text.`,
    },
    { role: 'user', content: `Create flashcards for:\n\n${excerpt}` },
  ])

  return JSON.parse(content.replace(/```json|```/g, '').trim())
}

/**
 * Main entry point — generates all three learning materials in parallel.
 * Returns { summary, quiz, flashcards }
 */
export async function processDocument(text) {
  const [summary, quiz, flashcards] = await Promise.all([
    generateSummary(text),
    generateQuiz(text),
    generateFlashcards(text),
  ])
  return { summary, quiz, flashcards }
}
