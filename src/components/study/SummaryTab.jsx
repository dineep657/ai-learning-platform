// components/study/SummaryTab.jsx — displays AI-generated document summary
import React from 'react'
import { Card } from '../ui'

export default function SummaryTab({ summary }) {
  if (!summary) return <p className="text-muted text-sm">No summary available.</p>

  const data = typeof summary === 'string' ? JSON.parse(summary) : summary

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Title & overview */}
      <Card className="p-6">
        <h2 className="font-display text-2xl font-medium text-ink mb-3">{data.title}</h2>
        <p className="text-ink/80 leading-relaxed">{data.overview}</p>
      </Card>

      {/* Key points */}
      {data.keyPoints?.length > 0 && (
        <Card className="p-6">
          <h3 className="font-display text-lg font-medium text-ink mb-4">Key Points</h3>
          <ul className="space-y-3">
            {data.keyPoints.map((point, i) => (
              <li key={i} className="flex gap-3 items-start">
                <span className="mt-0.5 w-6 h-6 rounded-full bg-accent-light text-accent text-xs font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="text-ink/80 leading-relaxed text-sm">{point}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Conclusion */}
      {data.conclusion && (
        <Card className="p-6 border-l-4 border-l-accent">
          <h3 className="font-display text-base font-medium text-ink mb-2">Conclusion</h3>
          <p className="text-ink/80 text-sm leading-relaxed">{data.conclusion}</p>
        </Card>
      )}
    </div>
  )
}
