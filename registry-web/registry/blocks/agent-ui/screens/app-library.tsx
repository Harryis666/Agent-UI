"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

interface AppItem {
  id: string
  name: string
  category: string
  summary: string
  initial: string
}

const APPS: AppItem[] = [
  { id: "ledger", name: "Ledger", category: "财务", summary: "把收款和逾期账单同步进来。", initial: "L" },
  { id: "relay", name: "Relay", category: "协作", summary: "把团队消息收成一条时间线。", initial: "R" },
  { id: "caldera", name: "Caldera", category: "协作", summary: "读取日历空档，安排回访。", initial: "C" },
  { id: "folio", name: "Folio", category: "文档", summary: "把方案和纪要放在客户旁边。", initial: "F" },
  { id: "grid", name: "Grid", category: "数据", summary: "把表格里的预测交给智能体核对。", initial: "G" },
]

export function AppLibrary({ className }: { className?: string }) {
  const [category, setCategory] = React.useState("全部")
  const [connected, setConnected] = React.useState<string[]>(["ledger"])
  const categories = ["全部", ...new Set(APPS.map((app) => app.category))]
  const visible = APPS.filter((app) => category === "全部" || app.category === category)

  return (
    <div data-slot="block-app-library" className={cn("flex w-full flex-col gap-4", className)}>
      <div className="flex flex-wrap gap-1">
        {categories.map((item) => (
          <Button
            key={item}
            variant={category === item ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setCategory(item)}
          >
            {item}
          </Button>
        ))}
      </div>
      <div className="@container/apps">
      <ul className="grid grid-cols-1 gap-3 @xl/apps:grid-cols-2">
        {visible.map((app) => {
          const on = connected.includes(app.id)
          return (
            <li key={app.id} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-sm font-semibold">
                  {app.initial}
                </span>
                <span className="text-xs text-muted-foreground">{app.category}</span>
              </div>
              <p className="text-sm font-medium">{app.name}</p>
              <p className="text-xs text-muted-foreground">{app.summary}</p>
              <div>
                <Button
                  variant={on ? "secondary" : "outline"}
                  size="sm"
                  onClick={() =>
                    setConnected((prev) =>
                      on ? prev.filter((id) => id !== app.id) : [...prev, app.id]
                    )
                  }
                >
                  {on ? "已连接" : "连接"}
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      </div>
    </div>
  )
}
