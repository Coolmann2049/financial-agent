import { NextRequest, NextResponse } from "next/server"
import path from "path"
import fs from "fs"
import { v4 as uuidv4 } from "uuid"
import { runStage, PipelineError } from "@/lib/pipeline"
import { read_xlsx, read_csv, read_pdf, read_docx } from "@/lib/tools/readers"
import { clean_data } from "@/lib/tools/cleaners"
import { runClassifier } from "@/lib/agents/classifier"
import { runAnalyst } from "@/lib/agents/analyst"
import { runVisualizer } from "@/lib/agents/visualizer"
import { saveAnalysis } from "@/lib/db/queries"
import type { AnalysisResult, RawPayload, RawDataPayload } from "@/lib/types"

export const runtime = "nodejs"
export const maxDuration = 300 // 5 minutes

// Ensure uploads directory exists
const UPLOADS_DIR = path.join(process.cwd(), "uploads")
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true })

const readerMap: Record<string, (p: string) => Promise<RawPayload>> = {
  ".xlsx": read_xlsx,
  ".xls":  read_xlsx,
  ".csv":  read_csv,
  ".pdf":  read_pdf,
  ".docx": read_docx,
}

// ─── Main handler (synchronous — awaits full pipeline before responding) ───────

export async function POST(request: NextRequest) {
  let filePath: string | null = null

  try {
    const formData = await request.formData()
    const file = formData.get("file") as File | null

    if (!file) {
      return NextResponse.json({ error: "file is required" }, { status: 400 })
    }

    const jobId         = uuidv4()
    const sanitizedName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, "_")
    filePath            = path.join(UPLOADS_DIR, `${jobId}-${sanitizedName}`)

    // Write to disk
    const arrayBuffer = await file.arrayBuffer()
    fs.writeFileSync(filePath, Buffer.from(arrayBuffer))

    const ext    = path.extname(sanitizedName).toLowerCase()
    const reader = readerMap[ext]

    if (!reader) {
      return NextResponse.json({ error: `Unsupported file type: ${ext}` }, { status: 422 })
    }

    console.log(`\n[analyze] ── Job started — file: ${sanitizedName} (${ext}) ──`)

    const result = await runPipeline(jobId, filePath, sanitizedName, reader)

    return NextResponse.json({ ok: true, id: result.id })

  } catch (err) {
    console.error("[analyze] ❌ Request error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  } finally {
    // Clean up uploaded file
    try { if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath) } catch {}
  }
}

// ─── Pipeline ─────────────────────────────────────────────────────────────────

async function runPipeline(
  jobId: string,
  filePath: string,
  filename: string,
  reader: (p: string) => Promise<RawPayload>
): Promise<{ id: string }> {
  const analysisId = uuidv4()
  const partial: Partial<AnalysisResult> = { id: analysisId, filename, jobId, createdAt: Date.now() }
  const tag = `[pipeline:${jobId.slice(0, 8)}]`

  try {
    // ── Step 1: Read ──────────────────────────────────────────────────────────
    console.log(`${tag} STEP 1: Reading file`)
    const raw = await runStage(jobId, "reader", () => reader(filePath))
    console.log(`${tag} ✅ Read — type: ${raw.type}, source: ${raw.source}`)

    // ── Step 2: Sheet selection (xlsx multi-sheet → use ALL sheets by default)
    let processedRaw = raw
    if (raw.type === "tabular" && raw.source === "xlsx" && raw.sheets && raw.sheets.length > 1) {
      console.log(`${tag} Multi-sheet xlsx (${raw.sheets.length} sheets) — using all sheets`)
      // Without WebSocket we can't ask the user interactively — use all sheets
      processedRaw = raw as RawDataPayload
    }

    // ── Step 3: Clean ─────────────────────────────────────────────────────────
    console.log(`${tag} STEP 3: Cleaning data`)
    const cleaned = await runStage(jobId, "cleaner", async () => clean_data(processedRaw))
    console.log(`${tag} ✅ Cleaned — ${cleaned.schema.length} cols, ${cleaned.rowCount} rows`)
    console.log(`${tag}    Schema: ${cleaned.schema.map(c => `${c.name}(${c.type})`).join(", ")}`)

    // ── Step 4: Classify ──────────────────────────────────────────────────────
    console.log(`${tag} STEP 4: Classifying (Gemini call #1)`)
    const context = await runStage(jobId, "classifier", () => runClassifier(jobId, filename, cleaned))
    console.log(`${tag} ✅ Classified — type: ${context.documentType}, period: ${context.fiscalPeriod}`)
    partial.context = context

    // ── Step 5: Analyse ───────────────────────────────────────────────────────
    console.log(`${tag} STEP 5: Analysing (Gemini call #2)`)
    const { insights, summary } = await runStage(jobId, "analyst", () => runAnalyst(jobId, cleaned, context))
    console.log(`${tag} ✅ Analysis — ${insights.length} chars insights, ${summary.length} chars summary`)
    partial.insights = insights
    partial.summary  = summary

    // ── Step 6: Visualize ─────────────────────────────────────────────────────
    console.log(`${tag} STEP 6: Visualizing (Gemini call #3)`)
    const charts = await runStage(jobId, "visualizer", () => runVisualizer(jobId, cleaned, context, insights))
    console.log(`${tag} ✅ Charts — ${charts.length}: ${charts.map(c => `${c.type}:${c.title}`).join(", ")}`)
    partial.charts = charts
    partial.schema  = cleaned.schema

    // ── Step 7: Save ──────────────────────────────────────────────────────────
    saveAnalysis({ ...partial, isPartial: false } as AnalysisResult & { isPartial: boolean })
    console.log(`${tag} ✅✅ COMPLETE — analysisId: ${analysisId}\n`)

    return { id: analysisId }

  } catch (err) {
    const stage = err instanceof PipelineError ? err.stage : "unknown"
    console.error(`${tag} ❌ Failed at stage: ${stage}`, err)

    if (partial.insights || partial.summary) {
      saveAnalysis({
        ...partial,
        isPartial: true,
        failedAt: stage,
        id: analysisId,
      } as AnalysisResult & { isPartial: boolean })
      console.log(`${tag} ⚠️  Partial results saved`)
      return { id: analysisId }
    }

    throw err
  }
}
