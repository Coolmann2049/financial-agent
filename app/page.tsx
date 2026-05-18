"use client"

import { useState, useRef } from "react"
import { useRouter } from "next/navigation"
import { BrainCircuit, History, Sparkles, Upload, FileText, Loader2, AlertCircle } from "lucide-react"
import Link from "next/link"

const ACCEPTED = [".xlsx", ".xls", ".csv", ".pdf", ".docx"]

export default function HomePage() {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  const [file,    setFile]    = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState<string | null>(null)
  const [stage,   setStage]   = useState<string>("")

  const handleFile = (f: File) => {
    setError(null)
    setFile(f)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }

  const handleSubmit = async () => {
    if (!file || loading) return
    setLoading(true)
    setError(null)

    const stages = [
      "Reading document...",
      "Cleaning data...",
      "Classifying document type...",
      "Generating insights...",
      "Building visualizations...",
    ]
    let i = 0
    setStage(stages[0])
    const interval = setInterval(() => {
      i = (i + 1) % stages.length
      setStage(stages[i])
    }, 3500)

    try {
      const formData = new FormData()
      formData.append("file", file)

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "x-api-key": process.env.NEXT_PUBLIC_DASHBOARD_API_KEY! },
        body: formData,
      })

      const body = await res.json()

      if (!res.ok) throw new Error(body.error ?? `Server error ${res.status}`)

      router.push(`/dashboard?id=${body.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
      setLoading(false)
    } finally {
      clearInterval(interval)
    }
  }

  return (
    <main className="min-h-screen bg-[#0a0a0f] relative overflow-hidden">
      {/* Background glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-20%] left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-violet-600/20 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[100px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
            <BrainCircuit className="w-5 h-5 text-white" />
          </div>
          <span className="text-white font-bold text-lg">FinAgent</span>
        </div>
        <Link
          href="/history"
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white text-sm transition-all"
        >
          <History className="w-4 h-4" />
          History
        </Link>
      </nav>

      {/* Hero */}
      <div className="relative z-10 flex flex-col items-center px-6 pt-16 pb-10 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-400 text-sm font-medium mb-6">
          <Sparkles className="w-4 h-4" />
          Powered by Gemini 2.5 Flash
        </div>

        <h1 className="text-5xl md:text-6xl font-black text-white tracking-tight leading-tight max-w-3xl">
          Turn Financial Documents
          <span className="block bg-gradient-to-r from-violet-400 to-indigo-400 bg-clip-text text-transparent">
            Into Instant Insights
          </span>
        </h1>

        <p className="mt-6 text-white/50 text-lg max-w-xl leading-relaxed">
          Upload any Excel, CSV, PDF, or Word document. An AI agent pipeline classifies,
          analyzes, and visualizes your data — in seconds.
        </p>

        <div className="flex flex-wrap justify-center gap-2 mt-5">
          {["Excel & CSV", "PDF & DOCX", "Auto Charts", "CFO Insights", "SQLite History"].map(f => (
            <span key={f} className="px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-white/50 text-sm">
              {f}
            </span>
          ))}
        </div>
      </div>

      {/* Upload card */}
      <div className="relative z-10 px-6 pb-20 max-w-xl mx-auto w-full">
        {loading ? (
          /* ── Loading state ─────────────────────────────────────────────── */
          <div className="rounded-2xl bg-white/5 border border-white/10 p-10 flex flex-col items-center gap-4 text-center">
            <div className="relative">
              <div className="w-16 h-16 rounded-full bg-violet-500/20 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-violet-400 animate-spin" />
              </div>
              <div className="absolute inset-0 rounded-full bg-violet-500/10 animate-ping" />
            </div>
            <div>
              <p className="text-white font-semibold text-lg">Analyzing your document</p>
              <p className="text-violet-400 text-sm mt-1 transition-all duration-500">{stage}</p>
              <p className="text-white/30 text-xs mt-3">3 Gemini agents are processing your file…</p>
            </div>
          </div>
        ) : (
          /* ── Upload state ──────────────────────────────────────────────── */
          <div className="space-y-4">
            {/* Drop zone */}
            <div
              id="drop-zone"
              onDragOver={e => e.preventDefault()}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
              className="rounded-2xl bg-white/5 border-2 border-dashed border-white/20 hover:border-violet-500/50 hover:bg-white/8 p-10 flex flex-col items-center gap-4 text-center cursor-pointer transition-all duration-200 group"
            >
              <input
                ref={inputRef}
                type="file"
                className="hidden"
                accept={ACCEPTED.join(",")}
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
              />

              {file ? (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-violet-500/20 flex items-center justify-center">
                    <FileText className="w-7 h-7 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-white font-semibold">{file.name}</p>
                    <p className="text-white/40 text-sm mt-1">{(file.size / 1024).toFixed(1)} KB · Click to change</p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-white/5 group-hover:bg-violet-500/10 flex items-center justify-center transition-colors">
                    <Upload className="w-7 h-7 text-white/40 group-hover:text-violet-400 transition-colors" />
                  </div>
                  <div>
                    <p className="text-white font-medium">Drop your file here</p>
                    <p className="text-white/40 text-sm mt-1">or click to browse</p>
                    <p className="text-white/25 text-xs mt-2">Excel · CSV · PDF · DOCX</p>
                  </div>
                </>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              id="analyze-btn"
              onClick={handleSubmit}
              disabled={!file}
              className="w-full py-3.5 rounded-xl font-semibold text-sm transition-all duration-200
                bg-gradient-to-r from-violet-600 to-indigo-600 text-white
                hover:from-violet-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-violet-500/25
                disabled:opacity-30 disabled:cursor-not-allowed disabled:shadow-none"
            >
              Analyze Document →
            </button>
          </div>
        )}
      </div>

      {/* How it works */}
      {!loading && (
        <div className="relative z-10 border-t border-white/5 py-16 px-6">
          <h2 className="text-center text-white/30 text-xs uppercase tracking-widest mb-10">How It Works</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto">
            {[
              { n: "1", t: "Upload", d: "Drop any financial doc — Excel, CSV, PDF, Word" },
              { n: "2", t: "Parse & Clean", d: "Auto text extraction and schema inference" },
              { n: "3", t: "AI Analysis", d: "Classify → Analyze → Visualize with Gemini" },
              { n: "4", t: "Dashboard", d: "Interactive charts and CFO-ready insights" },
            ].map(s => (
              <div key={s.n} className="text-center">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center mx-auto mb-3 text-white font-bold text-sm">
                  {s.n}
                </div>
                <p className="text-white font-semibold text-sm mb-1">{s.t}</p>
                <p className="text-white/40 text-xs leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  )
}
