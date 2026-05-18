"use client"

import { useState } from "react"
import { TableProperties, ChevronRight } from "lucide-react"

interface SheetSelectorProps {
  sheets: string[]
  jobId: string
  ws: WebSocket
}

export default function SheetSelector({ sheets, jobId, ws }: SheetSelectorProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set(sheets))
  const [confirmed, setConfirmed] = useState(false)

  const toggle = (name: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })
  }

  const confirm = () => {
    if (selected.size === 0) return
    ws.send(JSON.stringify({
      type: "sheet_selection",
      jobId,
      selectedSheets: Array.from(selected),
    }))
    setConfirmed(true)
  }

  if (confirmed) {
    return (
      <div className="flex items-center gap-2 text-emerald-400 text-sm py-2">
        <span className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-white text-xs">✓</span>
        Analyzing {selected.size} sheet{selected.size !== 1 ? "s" : ""}...
      </div>
    )
  }

  return (
    <div className="mt-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30">
      <div className="flex items-center gap-2 mb-3">
        <TableProperties className="w-4 h-4 text-amber-400" />
        <p className="text-amber-300 text-sm font-semibold">
          This workbook has {sheets.length} sheets — select which to analyze:
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {sheets.map(name => (
          <label
            key={name}
            className={`
              flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-all text-sm
              ${selected.has(name)
                ? "bg-violet-500/20 border-violet-500/60 text-violet-300"
                : "bg-white/5 border-white/20 text-white/50 hover:border-white/40"
              }
            `}
          >
            <input
              type="checkbox"
              className="hidden"
              checked={selected.has(name)}
              onChange={() => toggle(name)}
            />
            <span className={`w-4 h-4 rounded border flex items-center justify-center text-xs ${
              selected.has(name) ? "bg-violet-500 border-violet-400 text-white" : "border-white/30"
            }`}>
              {selected.has(name) && "✓"}
            </span>
            {name}
          </label>
        ))}
      </div>

      <button
        onClick={confirm}
        disabled={selected.size === 0}
        className={`
          flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all
          ${selected.size === 0
            ? "bg-white/5 text-white/30 cursor-not-allowed"
            : "bg-violet-600 hover:bg-violet-500 text-white"
          }
        `}
      >
        Analyze Selected ({selected.size})
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  )
}
