// utils/pdfExtractor.js — extracts text from PDF files in the browser
// Uses Mozilla's pdf.js library (pdfjs-dist)

/**
 * Extracts all text content from a PDF File object.
 * Iterates through every page and joins text items.
 * @param {File} file — the PDF File from an <input type="file">
 * @returns {Promise<string>} — full extracted text
 */
export async function extractTextFromPDF(file) {
  // Dynamically import to avoid SSR/build issues with pdf.js workers
  const pdfjsLib = await import('pdfjs-dist')

  // Point the worker to the CDN — avoids bundling the large worker file
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.js`

  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

  let fullText = ''

  // Process each page sequentially
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const content = await page.getTextContent()
    // Join text items, preserving newlines between blocks
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
    fullText += pageText + '\n'
  }

  return fullText.trim()
}
