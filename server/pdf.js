// server/pdf.js — PDF text extraction using pdf-parse v1
import { createRequire } from 'module'
import fs from 'fs'

// pdf-parse v1 is CJS-only, use createRequire for ESM compatibility
const require = createRequire(import.meta.url)
const pdfParse = require('pdf-parse')

/**
 * Extract text from a PDF file path.
 * Returns { text, numPages }
 */
export async function extractPdfText(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`)
  }

  const buffer = fs.readFileSync(filePath)

  if (!buffer || buffer.length === 0) {
    throw new Error('File is empty')
  }

  // Verify PDF magic bytes (%PDF)
  if (buffer.slice(0, 4).toString() !== '%PDF') {
    throw new Error('File is not a valid PDF')
  }

  const data = await pdfParse(buffer)

  const text = data.text || ''
  console.log(`[pdf] Extracted ${text.length} chars from ${data.numpages} pages`)

  return {
    text,
    numPages: data.numpages || 0,
  }
}
