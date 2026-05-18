import type {
  RawDataPayload,
  RawTextPayload,
  RawPayload,
  CleanedPayload,
  Column,
  ColumnStats,
} from "../types"

// ─── Entry point ─────────────────────────────────────────────────────────────

export function clean_data(raw: RawPayload): CleanedPayload {
  if (raw.type === "tabular") return cleanTabular(raw)
  return cleanText(raw)
}

// ─── Tabular (xlsx / csv) ────────────────────────────────────────────────────

function cleanTabular(raw: RawDataPayload): CleanedPayload {
  // Flatten: prefer rows, otherwise merge sheets
  let rows: Record<string, any>[]
  if (raw.rows) {
    rows = raw.rows
  } else if (raw.sheets && raw.sheets.length > 0) {
    rows = raw.sheets.flatMap(s => s.rows)
  } else {
    rows = []
  }

  // Remove completely empty rows
  rows = rows.filter(row =>
    Object.values(row).some(v => v !== null && v !== undefined && v !== "")
  )

  if (rows.length === 0) {
    return { schema: [], stats: [], rows: [], rowCount: 0, source: raw.source }
  }

  // Collect all column names (some rows may be missing keys)
  const allKeys = Array.from(
    new Set(rows.flatMap(r => Object.keys(r)))
  )

  // Remove columns that are entirely empty
  const usedKeys = allKeys.filter(key =>
    rows.some(r => r[key] !== null && r[key] !== undefined && r[key] !== "")
  )

  // Infer column types
  const schema: Column[] = usedKeys.map(name => ({
    name,
    type: inferType(rows.map(r => r[name])),
  }))

  // Compute per-column stats
  const stats: ColumnStats[] = schema.map(col => {
    const values = rows.map(r => r[col.name])
    const nullCount = values.filter(v => v === null || v === undefined || v === "").length
    const uniqueCount = new Set(values.filter(v => v != null && v !== "")).size

    if (col.type === "number") {
      const nums = values
        .map(v => parseFloat(String(v).replace(/[,$%]/g, "")))
        .filter(n => !isNaN(n))
      const min = Math.min(...nums)
      const max = Math.max(...nums)
      const mean = nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 0
      return { column: col.name, min, max, mean, nullCount, uniqueCount }
    }

    return { column: col.name, nullCount, uniqueCount }
  })

  // Clean numeric values — strip currency symbols / commas
  const cleanedRows = rows.map(row => {
    const clean: Record<string, any> = {}
    for (const col of schema) {
      const raw = row[col.name]
      if (col.type === "number" && raw != null && raw !== "") {
        const n = parseFloat(String(raw).replace(/[,$%\s]/g, ""))
        clean[col.name] = isNaN(n) ? raw : n
      } else {
        clean[col.name] = raw ?? null
      }
    }
    return clean
  })

  return {
    schema,
    stats,
    rows: cleanedRows,
    rowCount: cleanedRows.length,
    source: raw.source,
  }
}

// ─── Text (pdf / docx / ocr) ─────────────────────────────────────────────────

function cleanText(raw: RawTextPayload): CleanedPayload {
  let text = raw.text

  // Collapse excessive whitespace
  text = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n")

  if (raw.source === "ocr") {
    // Stricter noise removal for OCR output
    text = text
      .replace(/[^\x20-\x7E\n]/g, " ")       // strip non-ASCII
      .replace(/\b[a-z]{1}\b/g, "")           // remove lone single characters
      .replace(/[ \t]{2,}/g, " ")             // collapse horizontal whitespace
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  }

  return {
    schema: [{ name: "text", type: "string" }],
    stats: [{ column: "text", nullCount: 0, uniqueCount: 1 }],
    rows: [{ text }],
    rowCount: 1,
    source: raw.source,
    text,
  }
}

// ─── Type inference ──────────────────────────────────────────────────────────

function inferType(values: any[]): Column["type"] {
  const nonNull = values.filter(v => v !== null && v !== undefined && v !== "")
  if (nonNull.length === 0) return "unknown"

  let numCount = 0, dateCount = 0, boolCount = 0

  for (const v of nonNull) {
    const s = String(v).trim().replace(/[,$%]/g, "")
    if (!isNaN(parseFloat(s)) && isFinite(Number(s))) numCount++
    else if (v instanceof Date || !isNaN(Date.parse(s))) dateCount++
    else if (["true", "false", "yes", "no", "1", "0"].includes(s.toLowerCase())) boolCount++
  }

  const threshold = nonNull.length * 0.7

  if (numCount >= threshold) return "number"
  if (dateCount >= threshold) return "date"
  if (boolCount >= threshold) return "boolean"
  return "string"
}
