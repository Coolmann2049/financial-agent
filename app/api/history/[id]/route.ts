import { NextRequest, NextResponse } from "next/server"
import { getAnalysisById } from "@/lib/db/queries"

export const runtime = "nodejs"

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const analysis = getAnalysisById(id)
    if (!analysis) {
      return NextResponse.json({ error: "Not found" }, { status: 404 })
    }
    return NextResponse.json(analysis)
  } catch (err) {
    console.error("[history/[id]] GET error:", err)
    return NextResponse.json({ error: "Failed to load analysis" }, { status: 500 })
  }
}
