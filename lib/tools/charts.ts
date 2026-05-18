import type { ChartConfig } from "../types"

/**
 * These are passthrough functions — Agent 3 calls them via Gemini function
 * calling.  The backend handles them by reading the args and assembling
 * ChartSpec[] from CleanedPayload.  The functions themselves just return
 * their config so we can log them.
 */

export function create_bar(params: ChartConfig): ChartConfig {
  return { ...params, type: "bar" }
}

export function create_pie(params: ChartConfig): ChartConfig {
  return { ...params, type: "pie" }
}

export function create_line(params: ChartConfig): ChartConfig {
  return { ...params, type: "line" }
}

export function create_table(params: ChartConfig): ChartConfig {
  return { ...params, type: "table" }
}
