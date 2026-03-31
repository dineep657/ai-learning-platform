// components/study/SummaryTab.jsx — structured AI summary with rich display
import React from 'react'
import { Card } from '../ui'

export default function SummaryTab({ summary }) {
  if (!summary) return (
    <div className="text-center py-16 text-muted">
      <div className="text-4xl mb-3">📭</div>
      <p>No summary available for this document.</p>
    </div>
  )

  const data = typeof summary === 'string' ? JSON.parse(summary) : summary

  return (
    <div className="space-y-5 animate-fade-up max-w-2xl mx-auto">
      {/* Title card */}
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 flex items-center justify-center text-2xl shrink-0">
            📝
          </div>
          <div>
            <h2 className="font-display text-xl font-medium text-ink mb-2">{data.title || 'Document Summary'}</h2>
            {data.overview && (
              <p className="text-muted text-sm leading-relaxed">{data.overview}</p>
            )}
          </div>
        </div>
      </Card>

      {/* Key points */}
      {data.keyPoints?.length > 0 && (
        <Card className="p-6">
          <h3 className="font-display text-base font-medium text-ink mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-brand-50 text-brand-600 text-xs flex items-center justify-center">✦</span>
            Key Points
          </h3>
          <ul className="space-y-3">
            {data.keyPoints.map((point, i) => (
              <li key={i} className="flex gap-3 items-start">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-brand-100 text-brand-700 text-[11px] font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="text-sm text-ink leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Conclusion */}
      {data.conclusion && (
        <Card className="p-6">
          <div className="flex gap-3">
            <div className="w-1 rounded-full bg-brand-400 shrink-0" />
            <div>
              <h3 className="font-display text-sm font-medium text-brand-600 mb-2 uppercase tracking-wide">Conclusion</h3>
              <p className="text-sm text-ink leading-relaxed">{data.conclusion}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Topics / tags if present */}
      {data.topics?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.topics.map((topic, i) => (
            <span key={i} className="px-3 py-1 bg-gray-100 text-muted rounded-full text-xs font-medium">
              {topic}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}