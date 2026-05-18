"use client"

import ReactMarkdown from "react-markdown"
import { Lightbulb } from "lucide-react"

interface InsightCardProps {
  insights: string
}

export default function InsightCard({ insights }: InsightCardProps) {
  return (
    <div className="rounded-2xl bg-gradient-to-br from-violet-500/10 to-indigo-500/10 border border-violet-500/20 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl bg-violet-500/20 flex items-center justify-center">
          <Lightbulb className="w-5 h-5 text-violet-400" />
        </div>
        <h2 className="text-white font-semibold text-lg">Key Insights</h2>
      </div>

      <div className="prose prose-invert prose-sm max-w-none
        prose-li:text-white/80 prose-li:marker:text-violet-400
        prose-strong:text-white prose-p:text-white/70
      ">
        <ReactMarkdown>{insights}</ReactMarkdown>
      </div>
    </div>
  )
}
