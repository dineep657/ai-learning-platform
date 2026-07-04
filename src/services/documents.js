// src/services/documents.js — API client for all document operations
const API = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001'

function authHeaders() {
  const token = localStorage.getItem('auth_token')
  return { Authorization: `Bearer ${token}` }
}

async function handleResponse(res) {
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`)
  return data
}

export async function getUserDocuments() {
  const res = await fetch(`${API}/documents`, { headers: authHeaders() })
  return handleResponse(res)
}

export async function getDocument(documentId) {
  const res = await fetch(`${API}/documents/${documentId}`, { headers: authHeaders() })
  return handleResponse(res)
}

export async function getDocumentStatus(documentId) {
  const res = await fetch(`${API}/documents/${documentId}/status`, { headers: authHeaders() })
  return handleResponse(res)
}

export async function retryDocument(documentId) {
  const res = await fetch(`${API}/documents/${documentId}/retry`, {
    method: 'POST',
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function getUserStats() {
  const res = await fetch(`${API}/stats`, { headers: authHeaders() })
  return handleResponse(res)
}

export async function saveQuizScore(documentId, _userId, score, total) {
  const res = await fetch(`${API}/quiz-scores`, {
    method: 'POST',
    headers: { ...authHeaders(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ documentId, score, total }),
  })
  return handleResponse(res)
}

export async function deleteDocument(documentId) {
  const res = await fetch(`${API}/documents/${documentId}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  return handleResponse(res)
}

export async function getRecentActivity() {
  const docs = await getUserDocuments()
  const recentQuizzes = (docs || [])
    .filter(d => d.quiz_scores?.length > 0)
    .slice(0, 5)
    .map(d => ({
      id: d.quiz_scores[0].id || d.id,
      documentId: d.id,
      documentName: d.name.replace(/\.pdf$/i, '').replace(/_/g, ' '),
      score: d.quiz_scores[0].score,
      total: d.quiz_scores[0].total,
      timestamp: d.quiz_scores[0].completed_at,
    }))
  return { recentQuizzes }
}

export function getDocumentFileUrl(storagePath) {
  if (!storagePath) return null
  const API = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001'
  const token = localStorage.getItem('auth_token')
  // Extract just the filename from the full path
  const filename = storagePath.split(/[\\/]/).pop()
  return `${API}/files/${filename}?token=${token}`
}
