"use client"

import { cn } from "@/registry/lib/utils"

export interface TurnRailItem {
  id: string
  label: string
}

export interface TurnRailProps {
  items: readonly TurnRailItem[]
  activeId?: string
  onSelect?: (id: string) => void
  className?: string
}

export function TurnRail({ items, activeId, onSelect, className }: TurnRailProps) {
  if (items.length === 0) return null

  return (
    <nav
      data-slot="turn-rail"
      aria-label="回合"
      className={cn("flex h-full min-h-0 flex-col gap-1 overflow-y-auto py-1", className)}
    >
      {items.map((item, index) => {
        const active = item.id === activeId
        return (
          <button
            key={item.id}
            type="button"
            aria-current={active ? "true" : undefined}
            onClick={() => onSelect?.(item.id)}
            className={cn(
              "flex min-w-0 cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            )}
          >
            <span
              aria-hidden
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                active ? "bg-primary" : "bg-border"
              )}
            />
            <span className="shrink-0 tabular-nums">{index + 1}</span>
            <span className="min-w-0 truncate">{item.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
