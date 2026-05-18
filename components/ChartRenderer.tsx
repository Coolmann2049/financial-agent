"use client"

import {
  BarChart, Bar, PieChart, Pie, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell
} from "recharts"
import type { ChartSpec } from "@/lib/types"

const COLORS = [
  "#8b5cf6", "#6366f1", "#3b82f6", "#06b6d4",
  "#10b981", "#f59e0b", "#ef4444", "#ec4899",
]

interface ChartRendererProps {
  spec: ChartSpec
}

function formatValue(value: any): string {
  if (typeof value === "number") {
    if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
    if (Math.abs(value) >= 1_000)     return `${(value / 1_000).toFixed(1)}K`
    return value.toFixed(2)
  }
  return String(value ?? "")
}

function truncateLabel(label: string, maxLen = 14): string {
  return String(label ?? "").length > maxLen
    ? String(label).slice(0, maxLen) + "…"
    : String(label ?? "")
}

export default function ChartRenderer({ spec }: ChartRendererProps) {
  const { type, title, dataKey, valueKey, data } = spec

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-white/30 text-sm">
        No data available for this chart
      </div>
    )
  }

  const commonTooltipStyle = {
    backgroundColor: "#1e1b4b",
    border: "1px solid rgba(139,92,246,0.3)",
    borderRadius: "8px",
    color: "#e5e7eb",
  }

  const renderChart = () => {
    switch (type) {
      case "bar":
        return (
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 40 }}>
              <defs>
                <linearGradient id={`bar-grad-${title}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#8b5cf6" stopOpacity={0.9} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0.7} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis
                dataKey={dataKey}
                tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
                tickFormatter={v => truncateLabel(v)}
                angle={-30}
                textAnchor="end"
              />
              <YAxis
                tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
                tickFormatter={formatValue}
              />
              <Tooltip
                contentStyle={commonTooltipStyle}
                formatter={(v: any) => [formatValue(v), valueKey]}
                labelFormatter={v => truncateLabel(String(v), 30)}
              />
              <Bar dataKey={valueKey} fill={`url(#bar-grad-${title})`} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )

      case "line":
        return (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={data} margin={{ top: 5, right: 20, left: 0, bottom: 40 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis
                dataKey={dataKey}
                tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
                tickFormatter={v => truncateLabel(v)}
                angle={-30}
                textAnchor="end"
              />
              <YAxis
                tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }}
                tickFormatter={formatValue}
              />
              <Tooltip
                contentStyle={commonTooltipStyle}
                formatter={(v: any) => [formatValue(v), valueKey]}
              />
              <Line
                type="monotone"
                dataKey={valueKey}
                stroke="#8b5cf6"
                strokeWidth={2.5}
                dot={{ fill: "#8b5cf6", r: 4 }}
                activeDot={{ r: 6, fill: "#a78bfa" }}
              />
            </LineChart>
          </ResponsiveContainer>
        )

      case "pie":
        return (
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={data}
                dataKey={valueKey}
                nameKey={dataKey}
                cx="50%"
                cy="50%"
                outerRadius={100}
                innerRadius={40}
                paddingAngle={3}
                label={({ name, percent }) =>
                  `${truncateLabel(String(name), 12)} ${((percent ?? 0) * 100).toFixed(0)}%`
                }
                labelLine={{ stroke: "rgba(255,255,255,0.2)" }}
              >
                {data.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={commonTooltipStyle}
                formatter={(v: any) => [formatValue(v), valueKey]}
              />
            </PieChart>
          </ResponsiveContainer>
        )

      case "table":
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-2 px-3 text-white/50 font-medium">{dataKey}</th>
                  <th className="text-right py-2 px-3 text-white/50 font-medium">{valueKey}</th>
                </tr>
              </thead>
              <tbody>
                {data.slice(0, 20).map((row, i) => (
                  <tr
                    key={i}
                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                  >
                    <td className="py-2 px-3 text-white/70">{truncateLabel(String(row[dataKey] ?? ""), 40)}</td>
                    <td className="py-2 px-3 text-right text-violet-300 font-mono">
                      {formatValue(row[valueKey])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length > 20 && (
              <p className="text-center text-white/30 text-xs mt-2">
                Showing 20 of {data.length} rows
              </p>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="rounded-2xl bg-gray-900/60 border border-white/10 p-5">
      <h3 className="text-white font-semibold mb-4 text-base">{title}</h3>
      {renderChart()}
    </div>
  )
}
