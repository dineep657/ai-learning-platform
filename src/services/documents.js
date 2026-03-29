// services/documents.js — Supabase operations for PDFs and AI results

import { supabase } from '../supabase/client'
import { processDocument } from './openai'
import { extractTextFromPDF } from '../utils/pdfExtractor'

/**
 * Uploads a PDF to Supabase Storage under the user's folder.
 * Returns the storage path for later retrieval.
 */
export async function uploadPDF(file, userId) {
  const filename = `${Date.now()}_${file.name.replace(/\s+/g, '_')}`
  const path = `${userId}/${filename}`

  const { error } = await supabase.storage
    .from('pdfs') // bucket name — create this in Supabase dashboard
    .upload(path, file, { contentType: 'application/pdf', upsert: false })

  if (error) throw new Error(`Upload failed: ${error.message}`)
  return path
}

/**
 * Creates a document record in the database immediately after upload.
 * Status starts as 'processing' and updates to 'ready' when AI finishes.
 */
export async function createDocument(userId, name, storagePath, pageCount) {
  const { data, error } = await supabase
    .from('documents')
    .insert({
      user_id: userId,
      name,
      storage_path: storagePath,
      page_count: pageCount,
      status: 'processing',
      progress: 0,
    })
    .select()
    .single()

  if (error) throw new Error(`DB insert failed: ${error.message}`)
  return data
}

/**
 * Saves AI-generated content (summary, quiz, flashcards) to the database.
 * Also marks the document as 'ready'.
 */
export async function saveAIContent(documentId, { summary, quiz, flashcards }) {
  const { error } = await supabase.from('ai_content').upsert({
    document_id: documentId,
    summary: JSON.stringify(summary),
    quiz: JSON.stringify(quiz),
    flashcards: JSON.stringify(flashcards),
    generated_at: new Date().toISOString(),
  })

  if (error) throw new Error(`AI content save failed: ${error.message}`)

  // Mark document as ready
  await supabase.from('documents').update({ status: 'ready', progress: 0 }).eq('id', documentId)
}

/**
 * Full pipeline: upload file → extract text → generate AI content → save to DB.
 * This is called from the upload page and handles the complete flow.
 */
export async function processAndSavePDF(file, userId, onProgress) {
  onProgress?.('Uploading PDF…', 10)

  // 1. Upload to storage
  const storagePath = await uploadPDF(file, userId)
  onProgress?.('Extracting text…', 30)

  // 2. Extract text client-side with pdf.js
  const text = await extractTextFromPDF(file)
  if (!text || text.length < 50) throw new Error('Could not extract readable text from this PDF.')
  onProgress?.('Creating document record…', 40)

  // 3. Create DB record
  const doc = await createDocument(userId, file.name, storagePath, 0)
  onProgress?.('Generating AI summary & quiz…', 60)

  // 4. Generate all AI content (summary, quiz, flashcards) in parallel
  const aiContent = await processDocument(text)
  onProgress?.('Saving results…', 90)

  // 5. Persist AI results
  await saveAIContent(doc.id, aiContent)
  onProgress?.('Done!', 100)

  return doc.id
}

/**
 * Fetches all documents belonging to the current user,
 * joined with their latest quiz score.
 */
export async function getUserDocuments(userId) {
  const { data, error } = await supabase
    .from('documents')
    .select(`
      *,
      quiz_scores (score, total, completed_at)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data
}

/**
 * Fetches a single document with its AI-generated content.
 */
export async function getDocument(documentId) {
  const { data, error } = await supabase
    .from('documents')
    .select('*, ai_content(*)')
    .eq('id', documentId)
    .single()

  if (error) throw new Error(error.message)
  return data
}

/**
 * Saves a quiz score for a document. Upserts so only one score
 * per user per document is kept (the most recent).
 */
export async function saveQuizScore(documentId, userId, score, total) {
  const { error } = await supabase.from('quiz_scores').upsert({
    document_id: documentId,
    user_id: userId,
    score,
    total,
    completed_at: new Date().toISOString(),
  })
  if (error) throw new Error(error.message)
}

/**
 * Deletes a document and its associated storage file.
 */
export async function deleteDocument(documentId, storagePath) {
  await supabase.storage.from('pdfs').remove([storagePath])
  const { error } = await supabase.from('documents').delete().eq('id', documentId)
  if (error) throw new Error(error.message)
}

/**
 * Gets the public URL for a stored PDF (for preview purposes).
 */
export function getPDFUrl(storagePath) {
  const { data } = supabase.storage.from('pdfs').getPublicUrl(storagePath)
  return data.publicUrl
}
