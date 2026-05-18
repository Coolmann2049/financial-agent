// ─── Raw Payloads (from readers) ────────────────────────────────────────────

export interface SheetData {
  name: string
  rows: Record<string, any>[]
}

export interface RawDataPayload {
  type: "tabular"
  sheets?: SheetData[]
  rows?: Record<string, any>[]
  source: "xlsx" | "csv"
}

export interface RawTextPayload {
  type: "text"
  text: string
  source: "pdf" | "docx" | "ocr"
}

export type RawPayload = RawDataPayload | RawTextPayload

// ─── Cleaned Payload ─────────────────────────────────────────────────────────

export interface Column {
  name: string
  type: "number" | "string" | "date" | "boolean" | "unknown"
}

export interface ColumnStats {
  column: string
  min?: number
  max?: number
  mean?: number
  nullCount: number
  uniqueCount: number
}

export interface CleanedPayload {
  schema: Column[]
  stats: ColumnStats[]
  rows: Record<string, any>[]
  rowCount: number
  source: string
  // For text-based docs
  text?: string
}

// ─── Document Context (Classifier output) ────────────────────────────────────

export type DocumentType =
  | "profit_loss"
  | "balance_sheet"
  | "cash_flow"
  | "invoice_ledger"
  | "payroll"
  | "budget_forecast"
  | "bank_statement"
  | "unknown"

export interface DocumentContext {
  documentType: DocumentType
  fiscalPeriod: string | null
  currency: string | null
  entityName: string | null
  primarySheets: string[]
  notes: string
}

// ─── Chart Types ──────────────────────────────────────────────────────────────

export type ChartType = "bar" | "pie" | "line" | "table"

export interface ChartConfig {
  type: ChartType
  title: string
  dataKey: string
  valueKey: string
}

export interface ChartSpec extends ChartConfig {
  data: Record<string, any>[]
}

// ─── Analysis Result ──────────────────────────────────────────────────────────

export interface AnalysisResult {
  id: string
  jobId: string
  filename: string
  createdAt: number
  summary: string
  insights: string
  charts: ChartSpec[]
  schema: Column[]
  context: DocumentContext
  isPartial: boolean
  failedAt?: string
}

export interface AnalysisMeta {
  id: string
  filename: string
  createdAt: number
  documentType: string
  fiscalPeriod: string | null
  rowCount: number
  isPartial: boolean
  failedAt?: string
}

// ─── WebSocket Event ──────────────────────────────────────────────────────────

export interface WsEvent {
  jobId: string
  event: string
  message: string
  timestamp: number
}
