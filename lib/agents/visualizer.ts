import { genAI, callWithRetry } from "../llm"
import { SchemaType } from "@google/generative-ai"
import type { CleanedPayload, DocumentContext, ChartConfig, ChartSpec } from "../types"

const chartToolDeclarations = [
  {
    name: "create_bar",
    description: "Create a bar chart for comparing values across categories",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        title:    { type: SchemaType.STRING, description: "Descriptive chart title" },
        dataKey:  { type: SchemaType.STRING, description: "Column name for the x-axis / category label" },
        valueKey: { type: SchemaType.STRING, description: "Column name for the y-axis / numeric value" },
      },
      required: ["title", "dataKey", "valueKey"],
    },
  },
  {
    name: "create_pie",
    description: "Create a pie chart for showing proportions or shares",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        title:    { type: SchemaType.STRING, description: "Descriptive chart title" },
        dataKey:  { type: SchemaType.STRING, description: "Column name for slice labels" },
        valueKey: { type: SchemaType.STRING, description: "Column name for slice values (numeric)" },
      },
      required: ["title", "dataKey", "valueKey"],
    },
  },
  {
    name: "create_line",
    description: "Create a line chart for time series or trend data",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        title:    { type: SchemaType.STRING, description: "Descriptive chart title" },
        dataKey:  { type: SchemaType.STRING, description: "Column name for the x-axis (usually date or period)" },
        valueKey: { type: SchemaType.STRING, description: "Column name for the y-axis numeric value" },
      },
      required: ["title", "dataKey", "valueKey"],
    },
  },
  {
    name: "create_table",
    description: "Create a summary table showing detailed row-level data",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        title:    { type: SchemaType.STRING, description: "Descriptive table title" },
        dataKey:  { type: SchemaType.STRING, description: "Primary label/identifier column" },
        valueKey: { type: SchemaType.STRING, description: "Primary numeric value column" },
      },
      required: ["title", "dataKey", "valueKey"],
    },
  },
]

export async function runVisualizer(
  jobId: string,
  data: CleanedPayload,
  context: DocumentContext,
  insights: string
): Promise<ChartSpec[]> {

  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tools: [{ functionDeclarations: chartToolDeclarations as any }],
  })

  const prompt = `
You are a data visualization agent for a ${context.documentType} financial document.
Entity: ${context.entityName ?? "unknown"} | Period: ${context.fiscalPeriod ?? "unknown"}

Available columns (ONLY use these — do not invent column names):
${JSON.stringify(data.schema)}

Column statistics:
${JSON.stringify(data.stats)}

Key analyst insights:
${insights}

Call 2–4 chart tools to best visualize this data. Choose chart types appropriate to the data:
- Bar charts: category comparisons
- Line charts: time series / trends  
- Pie charts: proportions / breakdowns
- Tables: detailed line-item data

Each chart needs a clear, descriptive title. Do NOT include data rows — only configuration.
  `.trim()

  console.log(`[visualizer] 🚀 Calling Gemini with function calling tools...`)
  const result = await callWithRetry(() => model.generateContent(prompt))
  const response = result.response
  const parts = response.candidates?.[0]?.content?.parts ?? []
  console.log(`[visualizer] 📥 Response received — ${parts.length} parts, ${parts.filter(p => p.functionCall).length} function calls`)

  const chartConfigs: ChartConfig[] = []

  for (const part of parts) {
    if (!part.functionCall) continue

    const { name, args } = part.functionCall as { name: string; args: Record<string, string> }
    const type = name.replace("create_", "") as ChartSpec["type"]

    console.log(`[visualizer] 📈 ${type} chart: ${args.title}`)

    chartConfigs.push({
      type,
      title: args.title,
      dataKey: args.dataKey,
      valueKey: args.valueKey,
    })
  }

  // Fallback: if the model returned no function calls, create a basic bar chart
  if (chartConfigs.length === 0 && data.schema.length >= 2) {
    const labelCol = data.schema.find(c => c.type === "string") ?? data.schema[0]
    const valueCol = data.schema.find(c => c.type === "number") ?? data.schema[1]
    chartConfigs.push({
      type: "bar",
      title: `${context.documentType.replace(/_/g, " ")} Overview`,
      dataKey: labelCol.name,
      valueKey: valueCol.name,
    })
  }

  // Backend assembles data — Agent 3 never touches raw rows
  const charts: ChartSpec[] = chartConfigs.map(config => ({
    ...config,
    data: data.rows
      .map(row => ({
        [config.dataKey]:  row[config.dataKey],
        [config.valueKey]: row[config.valueKey],
      }))
      .filter(row => row[config.dataKey] != null && row[config.valueKey] != null)
      .slice(0, 50), // cap at 50 data points per chart
  }))

  return charts
}
