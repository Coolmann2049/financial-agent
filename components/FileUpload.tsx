"use client"

import { useCallback, useState } from "react"
import { Upload, FileText, AlertCircle } from "lucide-react"

interface FileUploadProps {
  onUploadStart: (jobId: string, ws: WebSocket) => void
}

const ACCEPTED = ".xlsx,.xls,.csv,.pdf,.docx"
const ACCEPTED_MIME = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "text/csv",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]

export default function FileUpload({ onUploadStart }: FileUploadProps) {
  const [dragging, setDragging] = useState(false)
  const [file, setFile]         = useState<File | null>(null)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)

  const handleFile = (f: File) => {
    setError(null)
    setFile(f)
  }

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) handleFile(f)
  }

  const handleSubmit = async () => {
    if (!file) return
    setLoading(true)
    setError(null)

    try {
      const jobId = crypto.randomUUID()

      // 1. Open WS first — before POST — to avoid missing early events
      const wsUrl = `ws://localhost:3000?jobId=${jobId}`
      const ws = new WebSocket(wsUrl)
      await new Promise<void>((resolve, reject) => {
        ws.addEventListener("open",  () => resolve(), { once: true })
        ws.addEventListener("error", () => reject(new Error("WebSocket failed to connect")), { once: true })
      })

      // 2. Notify parent (renders activity feed)
      onUploadStart(jobId, ws)

      // 3. POST file
      const formData = new FormData()
      formData.append("file",  file)
      formData.append("jobId", jobId)

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "x-api-key": process.env.NEXT_PUBLIC_DASHBOARD_API_KEY! },
        body: formData,
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `HTTP ${res.status}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed")
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer
          ${dragging
            ? "border-violet-400 bg-violet-500/10 scale-[1.02]"
            : file
              ? "border-emerald-500/60 bg-emerald-500/5"
              : "border-white/20 bg-white/5 hover:border-violet-500/50 hover:bg-violet-500/5"
          }
        `}
        onClick={() => document.getElementById("file-input")?.click()}
      >
        <input
          id="file-input"
          type="file"
          accept={ACCEPTED}
          className="hidden"
          onChange={handleChange}
        />

        <div className="flex flex-col items-center gap-4">
          {file ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 flex items-center justify-center">
                <FileText className="w-7 h-7 text-emerald-400" />
              </div>
              <div>
                <p className="text-white font-semibold text-lg">{file.name}</p>
                <p className="text-white/50 text-sm mt-1">
                  {(file.size / 1024).toFixed(1)} KB · Click to change
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-2xl bg-violet-500/20 flex items-center justify-center">
                <Upload className="w-7 h-7 text-violet-400" />
              </div>
              <div>
                <p className="text-white font-semibold text-lg">
                  Drop your financial document here
                </p>
                <p className="text-white/40 text-sm mt-1">
                  Excel, CSV, PDF, or DOCX · Click to browse
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                {[".xlsx", ".csv", ".pdf", ".docx"].map(ext => (
                  <span
                    key={ext}
                    className="px-3 py-1 rounded-full bg-white/10 text-white/60 text-xs font-mono"
                  >
                    {ext}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Upload button */}
      <button
        onClick={handleSubmit}
        disabled={!file || loading}
        className={`
          w-full py-4 rounded-2xl font-semibold text-lg transition-all duration-300
          ${(!file || loading)
            ? "bg-white/10 text-white/30 cursor-not-allowed"
            : "bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:from-violet-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-violet-500/25 active:scale-[0.98]"
          }
        `}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-3">
            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Uploading...
          </span>
        ) : (
          "Analyze Document →"
        )}
      </button>
    </div>
  )
}
