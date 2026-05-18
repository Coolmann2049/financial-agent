import type { RawTextPayload } from "../types"

/**
 * OCR fallback for scanned PDFs.
 *
 * Uses tesseract.js — if it fails to load (missing native bindings on some
 * systems) we log a warning and return whatever text we have.
 */
export async function ocr_pdf(filePath: string): Promise<RawTextPayload> {
  try {
    const Tesseract = await import("tesseract.js")
    const { createWorker } = Tesseract

    console.log("[ocr_pdf] Starting OCR on", filePath)
    const worker = await createWorker("eng")
    const { data: { text } } = await worker.recognize(filePath)
    await worker.terminate()

    return { type: "text", source: "ocr", text: text.trim() }
  } catch (err) {
    console.warn(
      "[ocr_pdf] tesseract.js failed to load or run. OCR unavailable on this system.",
      err
    )
    return {
      type: "text",
      source: "pdf",
      text: "[OCR unavailable — could not extract text from this PDF. Please convert to a text-based PDF or use CSV/Excel.]",
    }
  }
}
