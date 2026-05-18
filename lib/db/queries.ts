import { getDb } from "./client"
import type { AnalysisResult, AnalysisMeta, ChartSpec, Column, DocumentContext } from "../types"

// ─── Save ────────────────────────────────────────────────────────────────────

export function saveAnalysis(
  result: Partial<AnalysisResult> & { isPartial: boolean }
): string {
  const db = getDb()

  const id = result.id ?? crypto.randomUUID()

  const stmt = db.prepare(`
    INSERT INTO analyses
      (id, job_id, filename, created_at, summary, insights, charts, schema_json, context_json, row_count, is_partial, failed_at)
    VALUES
      (@id, @jobId, @filename, @createdAt, @summary, @insights, @charts, @schemaJson, @contextJson, @rowCount, @isPartial, @failedAt)
    ON CONFLICT(id) DO UPDATE SET
      summary      = excluded.summary,
      insights     = excluded.insights,
      charts       = excluded.charts,
      schema_json  = excluded.schema_json,
      context_json = excluded.context_json,
      row_count    = excluded.row_count,
      is_partial   = excluded.is_partial,
      failed_at    = excluded.failed_at
  `)

  stmt.run({
    id,
    jobId:       result.jobId     ?? "",
    filename:    result.filename  ?? "",
    createdAt:   result.createdAt ?? Date.now(),
    summary:     result.summary   ?? "",
    insights:    result.insights  ?? "",
    charts:      JSON.stringify(result.charts  ?? []),
    schemaJson:  JSON.stringify(result.schema  ?? []),
    contextJson: JSON.stringify(result.context ?? {}),
    rowCount:    result.charts ? 0 : 0, // filled below
    isPartial:   result.isPartial ? 1 : 0,
    failedAt:    result.failedAt  ?? null,
  })

  return id
}

// ─── List ────────────────────────────────────────────────────────────────────

export function getAnalyses(): AnalysisMeta[] {
  const db = getDb()

  const rows = db
    .prepare(`SELECT id, filename, created_at, context_json, row_count, is_partial, failed_at
              FROM analyses ORDER BY created_at DESC`)
    .all() as any[]

  return rows.map(r => {
    let ctx: Partial<DocumentContext> = {}
    try { ctx = JSON.parse(r.context_json) } catch {}
    return {
      id:           r.id,
      filename:     r.filename,
      createdAt:    r.created_at,
      documentType: ctx.documentType ?? "unknown",
      fiscalPeriod: ctx.fiscalPeriod ?? null,
      rowCount:     r.row_count ?? 0,
      isPartial:    r.is_partial === 1,
      failedAt:     r.failed_at ?? undefined,
    }
  })
}

// ─── Get by ID ───────────────────────────────────────────────────────────────

export function getAnalysisById(id: string): AnalysisResult | null {
  const db = getDb()

  const row = db
    .prepare(`SELECT * FROM analyses WHERE id = ?`)
    .get(id) as any

  if (!row) return null

  let charts: ChartSpec[] = []
  let schema: Column[] = []
  let context: DocumentContext = {
    documentType: "unknown",
    fiscalPeriod: null,
    currency: null,
    entityName: null,
    primarySheets: [],
    notes: "",
  }

  try { charts  = JSON.parse(row.charts)       } catch {}
  try { schema  = JSON.parse(row.schema_json)  } catch {}
  try { context = JSON.parse(row.context_json) } catch {}

  return {
    id:        row.id,
    jobId:     row.job_id,
    filename:  row.filename,
    createdAt: row.created_at,
    summary:   row.summary,
    insights:  row.insights,
    charts,
    schema,
    context,
    isPartial: row.is_partial === 1,
    failedAt:  row.failed_at ?? undefined,
  }
}
