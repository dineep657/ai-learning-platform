// services/documents.js — all Supabase DB + Storage operations

import { supabase } from '../supabase/client'
import { processDocument } from './openai'
import { extractTextFromPDF } from '../utils/pdfExtractor'

/** Upload PDF file to Supabase Storage in the user's private folder */
export async function uploadPDF(file, userId) {
  const safe = file.name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '')
  const path = `${userId}/${Date.now()}_${safe}`
  const { error } = await supabase.storage
    .from('pdfs')
    .upload(path, file, { contentType: 'application/pdf', upsert: false })
  if (error) throw new Error(`Upload failed: ${error.message}`)
  return path
}

/** Insert a new document row with status = 'processing' */
export async function createDocument(userId, name, storagePath, pageCount = 0) {
  const { data, error } = await supabase
    .from('documents')
    .insert({ user_id: userId, name, storage_path: storagePath, page_count: pageCount, status: 'processing', progress: 0 })
    .select()
    .single()
  if (error) throw new Error(`DB insert failed: ${error.message}`)
  return data
}

/** Persist AI-generated content and mark document as ready */
export async function saveAIContent(documentId, { summary, quiz, flashcards }) {
  const { error: contentErr } = await supabase.from('ai_content').upsert({
    document_id: documentId,
    summary:    JSON.stringify(summary),
    quiz:       JSON.stringify(quiz),
    flashcards: JSON.stringify(flashcards),
    generated_at: new Date().toISOString(),
  })
  if (contentErr) throw new Error(`AI content save: ${contentErr.message}`)

  const { error: docErr } = await supabase
    .from('documents')
    .update({ status: 'ready', progress: 100 })
    .eq('id', documentId)
  if (docErr) throw new Error(`Document update: ${docErr.message}`)
}

/**
 * Full pipeline: upload → extract text → create record → AI → save
 * onProgress(message, percent) called at each stage
 */
export async function processAndSavePDF(file, userId, onProgress) {
  onProgress?.('Uploading PDF…', 10)
  const storagePath = await uploadPDF(file, userId)

  onProgress?.('Extracting text…', 30)
  const text = await extractTextFromPDF(file)
  if (!text || text.trim().length < 50)
    throw new Error('Could not extract readable text from this PDF. Ensure it contains selectable text (not a scanned image).')

  onProgress?.('Creating document record…', 42)
  const doc = await createDocument(userId, file.name, storagePath, 0)

  onProgress?.('Generating AI content…', 60)
  let aiContent
  try {
    aiContent = await processDocument(text)
  } catch (err) {
    // Mark document as error on AI failure
    await supabase.from('documents').update({ status: 'error' }).eq('id', doc.id)
    throw err
  }

  onProgress?.('Saving results…', 90)
  await saveAIContent(doc.id, aiContent)
  onProgress?.('Done!', 100)

  return doc.id
}

/** Fetch all documents for a user with latest quiz score */
export async function getUserDocuments(userId) {
  const { data, error } = await supabase
    .from('documents')
    .select('*, quiz_scores(score, total, completed_at)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data
}

/** Fetch a single document with its AI content */
export async function getDocument(documentId) {
  const { data, error } = await supabase
    .from('documents')
    .select('*, ai_content(*)')
    .eq('id', documentId)
    .single()
  if (error) throw new Error(error.message)
  return data
}

/** Upsert quiz score (one per user per document) */
export async function saveQuizScore(documentId, userId, score, total) {
  const { error } = await supabase.from('quiz_scores').upsert(
    { document_id: documentId, user_id: userId, score, total, completed_at: new Date().toISOString() },
    { onConflict: 'document_id,user_id' }
  )
  if (error) throw new Error(error.message)
}

/** Delete a document and its storage file */
export async function deleteDocument(documentId, storagePath) {
  if (storagePath) await supabase.storage.from('pdfs').remove([storagePath])
  const { error } = await supabase.from('documents').delete().eq('id', documentId)
  if (error) throw new Error(error.message)
}

/** Get signed URL for PDF preview (valid 60s) */
export async function getPDFSignedUrl(storagePath) {
  const { data, error } = await supabase.storage
    .from('pdfs')
    .createSignedUrl(storagePath, 60)
  if (error) throw new Error(error.message)
  return data.signedUrl
}

/** Get user stats for dashboard */
export async function getUserStats(userId) {
  const { data: docs, error: docsError } = await supabase
    .from('documents')
    .select('id, status')
    .eq('user_id', userId)
  
  if (docsError) throw new Error(docsError.message)
  
  const { data: scores, error: scoresError } = await supabase
    .from('quiz_scores')
    .select('score, total')
    .eq('user_id', userId)
  
  if (scoresError) throw new Error(scoresError.message)
  
  const totalDocs = docs.length
  const completedQuizzes = scores.length
  const avgScore = scores.length > 0
    ? Math.round(scores.reduce((acc, s) => acc + (s.score / s.total) * 100, 0) / scores.length)
    : 0
  
  return {
    totalDocs,
    completedQuizzes,
    avgScore,
    studyStreak: 0 // Placeholder - would need a streak tracking table
  }
}

/** Get recent activity for dashboard */
export async function getRecentActivity(userId, limit = 5) {
  // Get recent documents
  const { data: docs, error: docsError } = await supabase
    .from('documents')
    .select('id, name, created_at, status')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)
  
  if (docsError) throw new Error(docsError.message)
  
  // Get recent quiz scores
  const { data: quizzes, error: quizzesError } = await supabase
    .from('quiz_scores')
    .select('id, document_id, score, total, completed_at, documents(name)')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })
    .limit(limit)
  
  if (quizzesError) throw new Error(quizzesError.message)
  
  const recentDocs = (docs || []).map(doc => ({
    id: doc.id,
    type: 'upload',
    title: doc.name.replace('.pdf', '').replace(/_/g, ' '),
    timestamp: doc.created_at,
    status: doc.status
  }))
  
  const recentQuizzes = (quizzes || []).map(quiz => ({
    id: quiz.id,
    documentId: quiz.document_id,
    documentName: quiz.documents?.name?.replace('.pdf', '').replace(/_/g, ' ') || 'Unknown',
    score: quiz.score,
    total: quiz.total,
    timestamp: quiz.completed_at
  }))
  
  return { recentDocs, recentQuizzes }
}