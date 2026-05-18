"use client"

import { Suspense, useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Dashboard from "@/components/Dashboard"
import Link from "next/link"
import type { AnalysisResult } from "@/lib/types"
import { BrainCircuit, ArrowLeft, History, Loader2, AlertCircle } from "lucide-react"

function DashboardContent() {
  const params   = useSearchParams()
  const router   = useRouter()
  const id       = params.get("id")

  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)

  useEffect(() => {
    if (!id) {
      router.replace("/")
      return
    }

    fetch(`/api/history/${id}`, {
      headers: { "x-api-key": process.env.NEXT_PUBLIC_DASHBOARD_API_KEY! },
    })
      .then(res => {
        if (!res.ok) throw new Error(`${res.status}`)
        return res.json()
      })
      .then(data => setAnalysis(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [id, router])

  return (
    <>
      {loading && (
        <div className="flex items-center justify-center py-32 gap-3 text-white/40">
          <Loader2 className="w-6 h-6 animate-spin" />
          Loading analysis...
        </div>
      )}

      {error && (
        <div className="flex items-center gap-3 p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 max-w-lg mx-auto mt-20">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <div>
            <p className="font-semibold">Failed to load analysis</p>
            <p className="text-sm opacity-70 mt-1">{error}</p>
          </div>
        </div>
      )}

      {analysis && <Dashboard analysis={analysis} />}
    </>
  )
}

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#0a0a0f] relative">
      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-violet-600/10 rounded-full blur-[120px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/10 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <BrainCircuit className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-bold text-lg">FinAgent</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-white/50 hover:text-white text-sm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            New Analysis
          </Link>
          <Link
            href="/history"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white text-sm transition-all"
          >
            <History className="w-4 h-4" />
            History
          </Link>
        </div>
      </nav>

      {/* Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-10">
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-32 gap-3 text-white/40">
              <Loader2 className="w-6 h-6 animate-spin" />
              Loading...
            </div>
          }
        >
          <DashboardContent />
        </Suspense>
      </div>
    </main>
  )
}
