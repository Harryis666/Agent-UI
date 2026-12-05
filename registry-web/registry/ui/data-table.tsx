"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface DataTableColumn<Row> {
  key: string
  header: string
  align?: "left" | "right"
  cell: (row: Row) => React.ReactNode
}

export interface DataTableProps<Row extends { id: string }> {
  columns: DataTableColumn<Row>[]
  rows: Row[]
  caption?: string
  className?: string
}

export function DataTable<Row extends { id: string }>({
  columns,
  rows,
  caption,
  className,
}: DataTableProps<Row>) {
  const [selected, setSelected] = React.useState<string[]>([])
  const [sortKey, setSortKey] = React.useState<string | null>(null)
  const [query, setQuery] = React.useState("")
  const filtered = rows.filter((row) =>
    columns.some((column) => String(column.cell(row) ?? "").toLowerCase().includes(query.trim().toLowerCase()))
  )
  const sorted = sortKey
    ? [...filtered].sort((a, b) => {
        const column = columns.find((item) => item.key === sortKey)
        const left = String(column?.cell(a) ?? "")
        const right = String(column?.cell(b) ?? "")
        return left.localeCompare(right, "zh")
      })
    : filtered
  const allChecked = sorted.length > 0 && sorted.every((row) => selected.includes(row.id))

  return (
    <div data-slot="data-table" className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground tabular-nums">
          {caption ?? "记录"} {sorted.length}
          {selected.length > 0 ? ` · 已选 ${selected.length}` : ""}
        </p>
        <input
          value={query}
          placeholder="筛选"
          onChange={(event) => setQuery(event.target.value)}
          className="h-8 rounded-md border bg-background px-2 text-sm outline-none"
        />
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[32rem] border-collapse text-sm">
          <thead className="bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-2">
                <input
                  type="checkbox"
                  aria-label="全选"
                  checked={allChecked}
                  onChange={() =>
                    setSelected(allChecked ? [] : sorted.map((row) => row.id))
                  }
                />
              </th>
              {columns.map((column) => (
                <th key={column.key} className={cn("px-3 py-2", column.align === "right" && "text-right")}>
                  <Button variant="ghost" size="xs" onClick={() => setSortKey(column.key)}>
                    {column.header}
                  </Button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr key={row.id} className="border-t">
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    aria-label={`选择 ${row.id}`}
                    checked={selected.includes(row.id)}
                    onChange={() =>
                      setSelected((prev) =>
                        prev.includes(row.id) ? prev.filter((id) => id !== row.id) : [...prev, row.id]
                      )
                    }
                  />
                </td>
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn("px-3 py-2", column.align === "right" && "text-right tabular-nums")}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t text-xs text-muted-foreground">
              <td className="px-3 py-2" colSpan={columns.length + 1}>
                合计 {sorted.length} 行
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
