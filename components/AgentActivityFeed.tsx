"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import ReactMarkdown from "react-markdown"
import SheetSelector from "./SheetSelector"
import type { WsEvent } from "@/lib/types"
import {
  CheckCircle2, Loader2, AlertCircle, Zap, ChevronDown
} from "lucide-react"

interface LogLine {
  event: string
  message: string
  timestamp: number
  status: "pending" | "done" | "error"
}

interface AgentActivityFeedProps {
  jobId: string
  ws: WebSocket
}

// Events that mark a stage as "in progress" until the next event comes
const IN_PROGRESS_EVENTS = new Set([
  "agent:router:start",
  "tool:read_xlsx:called",
  "tool:read_csv:called",
  "tool:read_pdf:called",
  "tool:read_docx:called",
  "tool:ocr_pdf:called",
  "tool:clean_data:called",
  "agent:classifier:start",
  "agent:analyst:start",
  "tool:create_insights:called",
  "agent:visualizer:start",
])

const SILENT_EVENTS = new Set(["tool:analyst:chunk"])

function eventLabel(event: string, message: string): string {
  const labels: Record<string, string> = {
    "agent:router:start":                  "Detecting file format...",
    "tool:read_xlsx:called":              "Reading Excel file",
    "tool:read_csv:called":               "Reading CSV file",
    "tool:read_pdf:called":               "Extracting PDF text",
    "tool:read_docx:called":              "Reading Word document",
    "tool:ocr_pdf:called":                "Text extraction failed — running OCR",
    "pipeline:sheet_selection_required":  "Select sheets to analyze",
    "pipeline:sheet_selection_timeout":   "Sheet selection timed out — using first sheet",
    "pipeline:resuming":                  "Sheet selection confirmed — continuing",
    "tool:clean_data:called":             "Cleaning and structuring data...",
    "tool:clean_data:complete":           message,
    "agent:classifier:start":             "Classifying document type...",
    "agent:classifier:complete":          message,
    "agent:analyst:start":               "Analyst agent started",
    "tool:create_insights:called":        "Generating business insights...",
    "agent:analyst:complete":            "Analysis complete",
    "agent:visualizer:start":            "Building visualizations...",
    "tool:create_bar:called":            message,
    "tool:create_pie:called":            message,
    "tool:create_line:called":           message,
    "tool:create_table:called":          message,
    "agent:visualizer:complete":         "Charts ready",
    "db:saved":                          "Results saved",
    "pipeline:partial_save":             message,
    "pipeline:complete":                 "Dashboard ready!",
    "pipeline:error":                    message,
  }
  return labels[event] ?? message
}

export default function AgentActivityFeed({ jobId, ws }: AgentActivityFeedProps) {
  const router  = useRouter()
  const scrollRef = useRef<HTMLDivElement>(null)

  const [lines, setLines]           = useState<LogLine[]>([])
  const [streamBuffer, setStream]   = useState("")
  const [sheetData, setSheetData]   = useState<{ sheets: string[] } | null>(null)
  const [done, setDone]             = useState(false)

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      let payload: WsEvent
      try { payload = JSON.parse(e.data) } catch { return }

      const { event, message } = payload

      // Streaming text chunk — don't add as log line
      if (event === "tool:analyst:chunk") {
        setStream(prev => prev + message)
        return
      }

      // Sheet selection — render interactive component
      if (event === "pipeline:sheet_selection_required") {
        try {
          const data = JSON.parse(message)
          setSheetData(data)
        } catch {}
      }

      // Navigate to dashboard on completion
      if (event === "pipeline:complete") {
        try {
          const data = JSON.parse(message)
          setDone(true)
          setTimeout(() => router.push(`/dashboard?id=${data.id}`), 1200)
        } catch {}
      }

      // Mark previous in-progress line as done
      setLines(prev => {
        const updated = prev.map((l, i) => {
          if (i === prev.length - 1 && l.status === "pending") {
            return { ...l, status: "done" as const }
          }
          return l
        })

        if (SILENT_EVENTS.has(event)) return updated

        const status: LogLine["status"] =
          event === "pipeline:error" ? "error" :
          IN_PROGRESS_EVENTS.has(event) ? "pending" : "done"

        return [...updated, { event, message, timestamp: payload.timestamp, status }]
      })
    }

    ws.addEventListener("message", handleMessage)
    return () => ws.removeEventListener("message", handleMessage)
  }, [ws, router])

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [lines, streamBuffer])

  return (
    <div className="w-full max-w-2xl mx-auto mt-6">
      <div className="rounded-2xl bg-gray-900/80 border border-white/10 overflow-hidden backdrop-blur-sm">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-3 border-b border-white/10 bg-white/5">
          <Zap className="w-4 h-4 text-violet-400" />
          <span className="text-white/70 text-sm font-medium">Agent Pipeline</span>
          <span className="ml-auto text-white/30 text-xs font-mono">{jobId.slice(0, 8)}...</span>
        </div>

        {/* Log lines */}
        <div
          ref={scrollRef}
          className="max-h-72 overflow-y-auto p-4 space-y-2 scrollbar-thin scrollbar-thumb-white/10"
        >
          {lines.length === 0 && (
            <div className="flex items-center gap-3 text-white/30 text-sm py-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              Connecting to pipeline...
            </div>
          )}

          {lines.map((line, i) => {
            const isSheetSelection = line.event === "pipeline:sheet_selection_required"

            return (
              <div key={i} className="flex flex-col gap-1">
                <div className="flex items-start gap-3 text-sm">
                  {/* Icon */}
                  <span className="shrink-0 mt-0.5">
                    {line.status === "error" ? (
                      <AlertCircle className="w-4 h-4 text-red-400" />
                    ) : line.status === "pending" ? (
                      <Loader2 className="w-4 h-4 text-violet-400 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    )}
                  </span>

                  {/* Label */}
                  <span className={`
                    flex-1
                    ${line.status === "error"   ? "text-red-300"     :
                      line.status === "pending"  ? "text-white/90"    :
                                                   "text-white/60"    }
                  `}>
                    {eventLabel(line.event, line.message)}
                  </span>

                  {/* Timestamp */}
                  <span className="shrink-0 text-white/20 text-xs font-mono">
                    {new Date(line.timestamp).toLocaleTimeString()}
                  </span>
                </div>

                {/* Sheet selector */}
                {isSheetSelection && sheetData && (
                  <SheetSelector
                    sheets={sheetData.sheets}
                    jobId={jobId}
                    ws={ws}
                  />
                )}
              </div>
            )
          })}

          {/* Live streaming text */}
          {streamBuffer && (
            <div className="mt-3 p-4 rounded-xl bg-violet-500/10 border border-violet-500/20">
              <div className="flex items-center gap-2 mb-2">
                <Loader2 className="w-3 h-3 text-violet-400 animate-spin" />
                <span className="text-violet-400 text-xs font-semibold uppercase tracking-wider">
                  Live Analysis
                </span>
              </div>
              <div className="prose prose-invert prose-sm max-w-none text-white/80">
                <ReactMarkdown>{streamBuffer}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* Done banner */}
          {done && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5" />
              Dashboard ready — redirecting...
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
