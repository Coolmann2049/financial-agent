import { NextResponse } from "next/server"
import { getAnalyses } from "@/lib/db/queries"

export const runtime = "nodejs"

export async function GET() {
  try {
    const analyses = getAnalyses()
    return NextResponse.json(analyses)
  } catch (err) {
    console.error("[history] GET error:", err)
    return NextResponse.json({ error: "Failed to load history" }, { status: 500 })
  }
}
