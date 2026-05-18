import { genAI, callWithRetry } from "../llm"
import type { CleanedPayload, DocumentContext } from "../types"

export async function runClassifier(
  jobId: string,
  filename: string,
  cleaned: CleanedPayload
): Promise<DocumentContext> {

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
    },
  })

  // Build a concise sample to avoid blowing the prompt
  const sample = cleaned.text
    ? cleaned.text.slice(0, 2000)
    : JSON.stringify(cleaned.rows.slice(0, 50))

  const prompt = `
You are a financial document classification agent.
Filename: ${filename}
Schema: ${JSON.stringify(cleaned.schema)}
Sample data: ${sample}

Return ONLY a JSON object matching this exact shape (no markdown, no preamble):
{
  "documentType": "profit_loss" | "balance_sheet" | "cash_flow" | "invoice_ledger" | "payroll" | "budget_forecast" | "bank_statement" | "unknown",
  "fiscalPeriod": string | null,
  "currency": string | null,
  "entityName": string | null,
  "primarySheets": string[],
  "notes": string
}

Do not guess. Use null for anything not clearly present in the data.
  `.trim()

  console.log(`[classifier] 🚀 Calling Gemini (responseMimeType: application/json)...`)
  const result = await callWithRetry(() => model.generateContent(prompt))
  const text = result.response.text()
  console.log(`[classifier] 📥 Raw Gemini response (${text.length} chars):`, text.slice(0, 200))

  let context: DocumentContext
  try {
    context = JSON.parse(text.replace(/```json|```/g, "").trim())
  } catch {
    context = {
      documentType: "unknown",
      fiscalPeriod: null,
      currency: null,
      entityName: null,
      primarySheets: [],
      notes: "Classifier returned non-JSON response.",
    }
  }

  console.log(`[classifier] ✅ Classified: ${context.documentType}`)
  return context
}
