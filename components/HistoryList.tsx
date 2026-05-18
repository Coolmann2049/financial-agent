"use client"

import Link from "next/link"
import type { AnalysisMeta } from "@/lib/types"
import { AlertTriangle, FileBarChart2, Calendar, ChevronRight } from "lucide-react"

const DOC_TYPE_LABELS: Record<string, string> = {
  profit_loss:      "P&L",
  balance_sheet:    "Balance Sheet",
  cash_flow:        "Cash Flow",
  invoice_ledger:   "Invoices",
  payroll:          "Payroll",
  budget_forecast:  "Budget",
  bank_statement:   "Bank Stmt",
  unknown:          "Financial",
}

interface HistoryListProps {
  analyses: AnalysisMeta[]
}

export default function HistoryList({ analyses }: HistoryListProps) {
  if (analyses.length === 0) {
    return (
      <div className="text-center py-16 text-white/30">
        <FileBarChart2 className="w-12 h-12 mx-auto mb-4 opacity-30" />
        <p className="text-lg font-medium">No analyses yet</p>
        <p className="text-sm mt-1">Upload a financial document to get started</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {analyses.map(a => (
        <Link
          key={a.id}
          href={`/dashboard?id=${a.id}`}
          className="group flex items-center gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-violet-500/30 transition-all duration-200"
        >
          {/* Icon */}
          <div className="w-10 h-10 rounded-xl bg-violet-500/20 flex items-center justify-center shrink-0">
            <FileBarChart2 className="w-5 h-5 text-violet-400" />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-white font-medium text-sm truncate">{a.filename}</p>
              {a.isPartial && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs">
                  <AlertTriangle className="w-3 h-3" />
                  Partial
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-1 text-white/40 text-xs">
              <span className="flex items-center gap-1">
                <FileBarChart2 className="w-3 h-3" />
                {DOC_TYPE_LABELS[a.documentType] ?? a.documentType}
              </span>
              {a.fiscalPeriod && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {a.fiscalPeriod}
                </span>
              )}
              <span>{new Date(a.createdAt).toLocaleDateString()}</span>
              <span>{new Date(a.createdAt).toLocaleTimeString()}</span>
            </div>
          </div>

          {/* Arrow */}
          <ChevronRight className="w-5 h-5 text-white/20 group-hover:text-violet-400 transition-colors shrink-0" />
        </Link>
      ))}
    </div>
  )
}
