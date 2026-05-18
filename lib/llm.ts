import { GoogleGenerativeAI } from "@google/generative-ai"

export const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)

/**
 * Wraps any async Gemini call with exponential-backoff retry logic.
 * Retries on HTTP 429 (rate limit) and 5xx (server error).
 */
export async function callWithRetry<T>(
  fn: () => Promise<T>,
  retries = 3,
  delayMs = 1000
): Promise<T> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn()
    } catch (err: any) {
      const status = err?.status ?? err?.httpStatus ?? err?.code
      const isRetryable =
        status === 429 ||
        (typeof status === "number" && status >= 500)
      if (!isRetryable || attempt === retries) throw err
      const wait = delayMs * 2 ** (attempt - 1)
      console.warn(`[llm] Attempt ${attempt} failed (status ${status}). Retrying in ${wait}ms...`)
      await new Promise(r => setTimeout(r, wait))
    }
  }
  throw new Error("callWithRetry: unreachable")
}
