"use client"

import { cn } from "@/registry/lib/utils"
import type { ResearchChartBody, ResearchDatasetBody, ResearchDetailTab } from "./research-types"

function statusLabel(status: ResearchChartBody["status"]): string {
  switch (status) {
    case "ready":
      return "已渲染"
    case "failed":
      return "渲染失败"
    case "planning":
      return "尚未渲染"
    default: {
      const unreachable: never = status
      return unreachable
    }
  }
}

export function ChartDetail({ tab }: { tab: ResearchDetailTab }) {
  const body = tab.chart
  if (body === undefined) {
    return <p className="p-4 text-sm text-muted-foreground">还没有图表。</p>
  }
  const max = Math.max(...(body.series ?? []).map((item) => item.value), 1)
  return (
    <article data-slot="research-chart-detail" className="flex flex-col gap-3 p-4">
      <header className="flex flex-col gap-1">
        <p className="text-xs text-muted-foreground">{statusLabel(body.status)}</p>
        <h2 className="text-base font-semibold break-words">{tab.title}</h2>
      </header>
      {body.status === "ready" && body.series !== undefined && body.series.length > 0 ? (
        <div className="flex h-40 items-end gap-3 rounded-xl border bg-card p-4" aria-label="图表预览">
          {body.series.map((item) => (
            <div key={item.label} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1">
              <div
                className="rounded-t-sm bg-chart-2"
                style={{ height: `${Math.max(8, (item.value / max) * 100)}%` }}
              />
              <span className="truncate text-center text-xs text-muted-foreground">{item.label}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          {body.status === "failed" ? "渲染失败" : "尚未渲染"}
        </p>
      )}
      <p className="text-sm/relaxed break-words">{body.caption}</p>
      <p className="text-xs text-muted-foreground">{body.statusDetail}</p>
    </article>
  )
}

export function DatasetDetail({ tab }: { tab: ResearchDetailTab }) {
  const body = tab.dataset
  if (body === undefined) {
    return <p className="p-4 text-sm text-muted-foreground">还没有数据集。</p>
  }
  const [header, ...rows] = body.rows
  const preview = rows.slice(0, body.previewLimit)
  return (
    <article data-slot="research-dataset-detail" className="flex flex-col gap-4 p-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold break-words">{tab.title}</h2>
        <p className="text-xs text-muted-foreground tabular-nums">
          预览前 {Math.min(body.previewLimit, preview.length)} 行，共 {body.totalRows} 行。数据集按内容摘要认身份，这里不能改。
        </p>
      </header>
      {header === undefined || preview.length === 0 ? (
        <p className="text-sm text-muted-foreground">还没有数据。</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-80 text-left text-xs">
            <thead className="bg-muted/60">
              <tr>
                {header.map((cell) => (
                  <th key={cell} className="px-2 py-1.5 font-medium">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {preview.map((row, index) => (
                <tr key={index} className={cn(index % 2 === 1 && "bg-muted/30")}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="px-2 py-1.5 tabular-nums">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <section aria-label="字段">
        <h3 className="mb-2 text-sm font-medium">字段</h3>
        {body.fields.length === 0 ? (
          <p className="text-sm text-muted-foreground">还没有字段说明。</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {body.fields.map((field) => (
              <li key={field.name} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-mono text-xs">{field.name}</span>
                <span className="text-xs text-muted-foreground">
                  {field.type}
                  {field.note !== undefined ? ` · ${field.note}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </article>
  )
}
