"use client"

import { FileText } from "lucide-react"

interface SummaryCardProps {
  summary: string
}

export default function SummaryCard({ summary }: SummaryCardProps) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
          <FileText className="w-5 h-5 text-emerald-400" />
        </div>
        <h2 className="text-white font-semibold text-lg">Executive Summary</h2>
      </div>
      <p className="text-white/75 leading-relaxed">{summary}</p>
    </div>
  )
}
