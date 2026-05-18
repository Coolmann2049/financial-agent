import { type NextRequest, NextResponse } from "next/server"

export function proxy(request: NextRequest) {
  // Only guard API routes
  if (!request.nextUrl.pathname.startsWith("/api")) {
    return NextResponse.next()
  }

  const key      = request.headers.get("x-api-key")
  const expected = process.env.DASHBOARD_API_KEY

  console.log(`[proxy] ${request.method} ${request.nextUrl.pathname} — key: "${key}" expected: "${expected}" match: ${key === expected}`)

  if (key !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  return NextResponse.next()
}

export const config = {
  matcher: "/api/:path*",
}
