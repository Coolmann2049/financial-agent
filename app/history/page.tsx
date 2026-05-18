"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import HistoryList from "@/components/HistoryList"
import type { AnalysisMeta } from "@/lib/types"
import { BrainCircuit, ArrowLeft, History, Loader2, AlertCircle, RefreshCw } from "lucide-react"

export default function HistoryPage() {
  const [analyses, setAnalyses] = useState<AnalysisMeta[]>([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    setError(null)
    fetch("/api/history", {
      headers: { "x-api-key": process.env.NEXT_PUBLIC_DASHBOARD_API_KEY! },
    })
      .then(res => {
        if (!res.ok) throw new Error(`${res.status}`)
        return res.json()
      })
      .then(data => setAnalyses(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  return (
    <main className="min-h-screen bg-[#0a0a0f] relative">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-indigo-600/10 rounded-full blur-[100px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/10 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <BrainCircuit className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-bold text-lg">FinAgent</span>
        </div>
        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-white/50 hover:text-white text-sm transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          New Analysis
        </Link>
      </nav>

      {/* Content */}
      <div className="relative z-10 max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <History className="w-5 h-5 text-violet-400" />
              <h1 className="text-white text-2xl font-bold">Analysis History</h1>
            </div>
            <p className="text-white/40 text-sm">
              {analyses.length} past {analyses.length === 1 ? "analysis" : "analyses"}
            </p>
          </div>
          <button
            onClick={load}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/50 hover:text-white text-sm transition-all"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20 gap-3 text-white/30">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading history...
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 mb-6">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {!loading && <HistoryList analyses={analyses} />}
      </div>
    </main>
  )
}
