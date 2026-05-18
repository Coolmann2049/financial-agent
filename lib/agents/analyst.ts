import { genAI, callWithRetry } from "../llm"
import type { CleanedPayload, DocumentContext } from "../types"

export async function runAnalyst(
  jobId: string,
  data: CleanedPayload,
  context: DocumentContext
): Promise<{ insights: string; summary: string }> {

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    generationConfig: {
      responseMimeType: "application/json",
      maxOutputTokens: 2048,
    },
  })

  const rowSample = data.text
    ? data.text.slice(0, 3000)
    : JSON.stringify(data.rows.slice(0, 200))

  const prompt = `
You are a senior financial analyst reviewing a ${context.documentType} document.
Entity: ${context.entityName ?? "unknown"}
Period: ${context.fiscalPeriod ?? "unknown"}
Currency: ${context.currency ?? "unknown"}

Schema: ${JSON.stringify(data.schema)}
Stats: ${JSON.stringify(data.stats)}
Sample rows (up to 200): ${rowSample}

Return ONLY a JSON object — no markdown fences, no preamble:
{
  "insights": "<markdown string with 3–6 bullet points. Each bullet must cite a specific column name or numeric value from the data>",
  "summary": "<3–5 sentence plain English paragraph suitable for a CFO. Reference specific figures.>"
}

Rules:
- Be specific. Reference actual column names and values.
- Identify trends, anomalies, and notable patterns.
- Do not invent data. Only use what is in the schema and rows provided.
  `.trim()

  console.log(`[analyst] 🚀 Calling Gemini streaming...`)
  const streamResult = await callWithRetry(() => model.generateContentStream(prompt))

  let fullText = ""
  let chunkCount = 0
  for await (const chunk of streamResult.stream) {
    const delta = chunk.text()
    if (delta) {
      fullText += delta
      chunkCount++
      if (chunkCount === 1) console.log(`[analyst] 📡 First chunk received, streaming...`)
    }
  }
  console.log(`[analyst] 📥 Stream complete — ${chunkCount} chunks, ${fullText.length} chars`)

  // Use the final aggregated response (more reliable than assembled stream chunks)
  const finalText = (await streamResult.response).text()
  const textToParse = finalText || fullText
  console.log(`[analyst] 📄 Final text to parse (${textToParse.length} chars):`, textToParse.slice(0, 300))

  let insights = ""
  let summary  = ""

  try {
    const clean  = textToParse.replace(/^```json\s*|```\s*$/g, "").trim()
    const parsed = JSON.parse(clean)
    insights = String(parsed.insights ?? "")
    summary  = String(parsed.summary  ?? "")
    console.log(`[analyst] ✅ JSON parsed — insights: ${insights.length} chars, summary: ${summary.length} chars`)
  } catch (e) {
    console.error(`[analyst] ❌ JSON.parse failed:`, e)
    // Regex fallback — pull the field values out without full parse
    const insightsMatch = textToParse.match(/"insights"\s*:\s*"([\s\S]*?)(?<!\\)",?\s*"summary"/)
    const summaryMatch  = textToParse.match(/"summary"\s*:\s*"([\s\S]*?)(?<!\\)"[\s\n]*}/)
    insights = insightsMatch ? insightsMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"') : textToParse
    summary  = summaryMatch  ? summaryMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"') : ""
    console.log(`[analyst] ⚠️  Used regex fallback — insights: ${insights.length} chars`)
  }

  return { insights, summary }
}
