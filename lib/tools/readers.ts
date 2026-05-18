import fs from "fs"
import path from "path"
import * as XLSX from "xlsx"
import Papa from "papaparse"
import type { RawDataPayload, RawTextPayload } from "../types"

// ─── Excel ───────────────────────────────────────────────────────────────────

export async function read_xlsx(filePath: string): Promise<RawDataPayload> {
  const buffer = fs.readFileSync(filePath)
  const workbook = XLSX.read(buffer, { type: "buffer", cellDates: true })

  const sheets = workbook.SheetNames.map(name => ({
    name,
    rows: XLSX.utils.sheet_to_json<Record<string, any>>(workbook.Sheets[name], {
      defval: null,
      raw: false,
    }),
  }))

  return { type: "tabular", source: "xlsx", sheets }
}

// ─── CSV ─────────────────────────────────────────────────────────────────────

export async function read_csv(filePath: string): Promise<RawDataPayload> {
  const content = fs.readFileSync(filePath, "utf8")
  const result = Papa.parse<Record<string, any>>(content, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: true,
  })
  return { type: "tabular", source: "csv", rows: result.data }
}

// ─── PDF ─────────────────────────────────────────────────────────────────────

export async function read_pdf(filePath: string): Promise<RawTextPayload> {
  try {
    // Dynamic require to avoid issues if native bindings are missing
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse") as (buffer: Buffer) => Promise<{ text: string }>
    const buffer = fs.readFileSync(filePath)
    const data = await pdfParse(buffer)
    const text = (data.text ?? "").trim()

    if (text.length >= 100) {
      return { type: "text", source: "pdf", text }
    }

    // Too little text — try OCR
    console.warn("[read_pdf] Extracted text too short, falling back to OCR...")
    return await read_pdf_ocr(filePath)
  } catch (err) {
    console.warn("[read_pdf] pdf-parse failed:", err)
    return await read_pdf_ocr(filePath)
  }
}

async function read_pdf_ocr(filePath: string): Promise<RawTextPayload> {
  const { ocr_pdf } = await import("./ocr")
  return ocr_pdf(filePath)
}

// ─── DOCX ────────────────────────────────────────────────────────────────────

export async function read_docx(filePath: string): Promise<RawTextPayload> {
  const mammoth = await import("mammoth")
  const buffer = fs.readFileSync(filePath)
  const result = await mammoth.extractRawText({ buffer })
  return { type: "text", source: "docx", text: result.value }
}
