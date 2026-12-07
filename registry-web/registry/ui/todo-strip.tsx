"use client"

import { CheckIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"

export type TodoStripStatus = "pending" | "active" | "done"

export interface TodoStripItem {
  id: string
  label: string
  status: TodoStripStatus
}

export interface TodoStripProps {
  items: readonly TodoStripItem[]
  className?: string
}

export function TodoStrip({ items, className }: TodoStripProps) {
  if (items.length === 0) return null

  return (
    <ul
      data-slot="todo-strip"
      className={cn(
        "flex h-7 w-full min-w-0 items-center gap-3 overflow-hidden rounded-xl border bg-card/95 px-2 text-card-foreground shadow-sm backdrop-blur-sm",
        className
      )}
    >
      {items.map((item) => (
        <li key={item.id} className="flex min-w-0 items-center gap-1.5 text-xs">
          <span
            aria-hidden
            className={cn(
              "flex size-3.5 shrink-0 items-center justify-center rounded-full border",
              item.status === "done" && "border-success/40 bg-success/15 text-success",
              item.status === "active" && "border-info/40 bg-info/15",
              item.status === "pending" && "border-border bg-background"
            )}
          >
            {item.status === "done" ? <CheckIcon className="size-2.5" /> : null}
            {item.status === "active" ? (
              <span className="size-1.5 rounded-full bg-info" />
            ) : null}
          </span>
          <span
            className={cn(
              "min-w-0 truncate",
              item.status === "done"
                ? "text-muted-foreground line-through"
                : "text-foreground"
            )}
          >
            {item.label}
          </span>
        </li>
      ))}
    </ul>
  )
}
