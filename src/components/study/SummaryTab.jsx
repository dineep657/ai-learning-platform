// components/study/SummaryTab.jsx — dark theme summary display
import React from 'react'

export default function SummaryTab({ summary }) {
  if (!summary) return (
    <div className="text-center py-16">
      <div className="text-4xl mb-3">📭</div>
      <p className="text-slate-400">No summary available for this document.</p>
    </div>
  )

  const data = typeof summary === 'string' ? JSON.parse(summary) : summary

  return (
    <div className="space-y-5 animate-fade-up max-w-2xl mx-auto">
      {/* Title card */}
      <div className="p-6 bg-white/[0.03] border border-white/[0.08] rounded-2xl">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/20 flex items-center justify-center text-2xl shrink-0">📝</div>
          <div>
            <h2 className="text-xl font-bold text-white mb-2">{data.title || 'Document Summary'}</h2>
            {data.overview && <p className="text-slate-400 text-sm leading-relaxed">{data.overview}</p>}
          </div>
        </div>
      </div>

      {/* Key points */}
      {data.keyPoints?.length > 0 && (
        <div className="p-6 bg-white/[0.03] border border-white/[0.08] rounded-2xl">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-violet-500/20 text-violet-400 text-xs flex items-center justify-center">✦</span>
            Key Points
          </h3>
          <ul className="space-y-3">
            {data.keyPoints.map((point, i) => (
              <li key={i} className="flex gap-3 items-start">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-violet-500/20 text-violet-400 text-[11px] font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="text-sm text-slate-300 leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Conclusion */}
      {data.conclusion && (
        <div className="p-6 bg-white/[0.03] border border-white/[0.08] rounded-2xl">
          <div className="flex gap-3">
            <div className="w-1 rounded-full bg-violet-500 shrink-0" />
            <div>
              <h3 className="text-sm font-semibold text-violet-400 mb-2 uppercase tracking-wide">Conclusion</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{data.conclusion}</p>
            </div>
          </div>
        </div>
      )}

      {/* Topics */}
      {data.topics?.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {data.topics.map((topic, i) => (
            <span key={i} className="px-3 py-1 bg-white/5 border border-white/10 text-slate-400 rounded-full text-xs font-medium">
              {topic}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
