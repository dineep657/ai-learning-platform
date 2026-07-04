// server/processor.js — async document processing pipeline
import fs from 'fs'
import { pool } from './db.js'
import { extractPdfText } from './pdf.js'
import { generateAIContent } from './ai.js'
import { storeChunks } from './rag.js'

export async function processDocument(documentId, filePath) {
  console.log(`[processor] Starting: ${documentId}`)

  try {
    // ── Step 1: Check DB cache ──────────────────────────────
    const { rows: cached } = await pool.query(
      'SELECT id FROM ai_content WHERE document_id = $1',
      [documentId]
    )
    if (cached.length > 0) {
      console.log(`[processor] Cache hit — skipping AI for ${documentId}`)
      await pool.query(
        `UPDATE documents SET status='ready', progress=100, error_message=NULL WHERE id=$1`,
        [documentId]
      )
      return
    }

    // ── Step 2: Extract PDF text ────────────────────────────
    await setStatus(documentId, 'processing', 10)
    console.log(`[processor] Extracting text: ${filePath}`)

    if (!fs.existsSync(filePath)) {
      throw new Error('Uploaded file not found on disk. Please re-upload.')
    }

    let text, numPages
    try {
      const result = await extractPdfText(filePath)
      text = result.text
      numPages = result.numPages
    } catch (err) {
      throw new Error(`PDF extraction failed: ${err.message}`)
    }

    if (!text || text.trim().length < 30) {
      throw new Error(
        'PDF contains no readable text. It may be a scanned image or password-protected.'
      )
    }

    await pool.query(
      'UPDATE documents SET page_count=$1, progress=30 WHERE id=$2',
      [numPages, documentId]
    )
    console.log(`[processor] Extracted ${text.length} chars, ${numPages} pages`)

    // ── Step 3: Store RAG chunks ────────────────────────────
    await setStatus(documentId, 'processing', 45)
    try {
      const numChunks = await storeChunks(documentId, text)
      console.log(`[processor] Stored ${numChunks} RAG chunks`)
    } catch (err) {
      console.warn('[processor] Chunk storage warning (non-fatal):', err.message)
    }

    // ── Step 4: Generate AI content ─────────────────────────
    await setStatus(documentId, 'processing', 55)
    console.log(`[processor] Calling Gemini...`)

    let aiResult
    try {
      aiResult = await generateAIContent(text)
    } catch (err) {
      throw new Error(`AI generation failed: ${err.message}`)
    }

    console.log(
      `[processor] AI done — ${aiResult.quiz.length} questions, ${aiResult.flashcards.length} flashcards`
    )

    // ── Step 4: Save to DB ──────────────────────────────────
    await setStatus(documentId, 'processing', 80)

    await pool.query(
      `INSERT INTO ai_content (document_id, summary, quiz, flashcards, generated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (document_id) DO UPDATE
         SET summary=$2, quiz=$3, flashcards=$4, generated_at=NOW()`,
      [
        documentId,
        JSON.stringify(aiResult.summary),
        JSON.stringify(aiResult.quiz),
        JSON.stringify(aiResult.flashcards),
      ]
    )

    // ── Step 5: Mark complete ───────────────────────────────
    await pool.query(
      `UPDATE documents SET status='ready', progress=100, error_message=NULL WHERE id=$1`,
      [documentId]
    )
    console.log(`[processor] Completed: ${documentId}`)

  } catch (err) {
    console.error(`[processor] Failed ${documentId}:`, err.message)
    try {
      await pool.query(
        `UPDATE documents SET status='error', error_message=$1 WHERE id=$2`,
        [err.message, documentId]
      )
    } catch (dbErr) {
      console.error('[processor] Could not save error to DB:', dbErr.message)
    }
  }
}

async function setStatus(documentId, status, progress) {
  await pool.query(
    `UPDATE documents SET status=$1, progress=$2 WHERE id=$3`,
    [status, progress, documentId]
  )
}
