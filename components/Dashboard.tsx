"use client"

import type { AnalysisResult } from "@/lib/types"
import InsightCard from "./InsightCard"
import SummaryCard from "./SummaryCard"
import ChartRenderer from "./ChartRenderer"
import { AlertTriangle, Building2, Calendar, DollarSign, FileBarChart2 } from "lucide-react"

const DOC_TYPE_LABELS: Record<string, string> = {
  profit_loss:      "Profit & Loss",
  balance_sheet:    "Balance Sheet",
  cash_flow:        "Cash Flow",
  invoice_ledger:   "Invoice Ledger",
  payroll:          "Payroll",
  budget_forecast:  "Budget Forecast",
  bank_statement:   "Bank Statement",
  unknown:          "Financial Document",
}

interface DashboardProps {
  analysis: AnalysisResult
}

export default function Dashboard({ analysis }: DashboardProps) {
  const { context, summary, insights, charts, isPartial, failedAt, filename, createdAt } = analysis

  return (
    <div className="space-y-6">
      {/* Partial warning */}
      {isPartial && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <div>
            <p className="font-semibold text-sm">Incomplete Analysis</p>
            <p className="text-xs opacity-80 mt-0.5">
              Pipeline failed at <code className="font-mono">{failedAt}</code> — partial results shown below.
            </p>
          </div>
        </div>
      )}

      {/* Classification badges */}
      <div className="flex flex-wrap gap-3">
        <Badge
          icon={<FileBarChart2 className="w-4 h-4" />}
          label="Document Type"
          value={DOC_TYPE_LABELS[context.documentType] ?? context.documentType}
          color="violet"
        />
        {context.fiscalPeriod && (
          <Badge
            icon={<Calendar className="w-4 h-4" />}
            label="Fiscal Period"
            value={context.fiscalPeriod}
            color="indigo"
          />
        )}
        {context.currency && (
          <Badge
            icon={<DollarSign className="w-4 h-4" />}
            label="Currency"
            value={context.currency}
            color="blue"
          />
        )}
        {context.entityName && (
          <Badge
            icon={<Building2 className="w-4 h-4" />}
            label="Entity"
            value={context.entityName}
            color="teal"
          />
        )}
      </div>

      {/* File metadata */}
      <div className="text-white/30 text-sm flex items-center gap-3">
        <span>{filename}</span>
        <span>·</span>
        <span>{new Date(createdAt).toLocaleString()}</span>
      </div>

      {/* Summary + Insights */}
      {summary  && <SummaryCard  summary={summary}   />}
      {insights && <InsightCard  insights={insights} />}

      {/* Charts */}
      {charts && charts.length > 0 && (
        <div>
          <h2 className="text-white font-semibold text-lg mb-4">Visualizations</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {charts.map((chart, i) => (
              <ChartRenderer key={i} spec={chart} />
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      {context.notes && (
        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
          <p className="text-white/40 text-xs uppercase tracking-wider mb-1">Classifier Notes</p>
          <p className="text-white/60 text-sm">{context.notes}</p>
        </div>
      )}
    </div>
  )
}

// ─── Badge ────────────────────────────────────────────────────────────────────

function Badge({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string
  color: "violet" | "indigo" | "blue" | "teal"
}) {
  const colorMap = {
    violet: "bg-violet-500/15 border-violet-500/30 text-violet-300",
    indigo: "bg-indigo-500/15 border-indigo-500/30 text-indigo-300",
    blue:   "bg-blue-500/15   border-blue-500/30   text-blue-300",
    teal:   "bg-teal-500/15   border-teal-500/30   text-teal-300",
  }

  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${colorMap[color]}`}>
      {icon}
      <div>
        <p className="text-[10px] opacity-60 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold">{value}</p>
      </div>
    </div>
  )
}
