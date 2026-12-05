"use client"

import * as React from "react"
import { MessageSquareIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

import type { ResearchDockProps } from "./research-types"

function hasContent(node: React.ReactNode) {
  return node !== null && node !== undefined && node !== false && node !== ""
}

function ResearchDock({
  thread,
  composer,
  onExpand,
  className,
}: ResearchDockProps) {
  return (
    <div
      data-slot="research-dock"
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-3 px-4 pb-4",
        className
      )}
    >
      <div
        data-slot="research-dock-thread"
        className="pointer-events-auto flex h-[33cqh] min-h-0 flex-col overflow-hidden rounded-xl border bg-background/70 backdrop-blur"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-1.5">
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MessageSquareIcon aria-hidden="true" className="size-4" />
            对话
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={onExpand}>
            展开对话
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {hasContent(thread) ? (
            thread
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">
              还没有消息
            </p>
          )}
        </div>
      </div>
      <div
        data-slot="research-dock-composer"
        className="pointer-events-auto rounded-2xl border bg-background p-1.5 shadow-xs"
      >
        {hasContent(composer) ? (
          composer
        ) : (
          <p className="px-3 py-2 text-sm text-muted-foreground">
            输入框暂不可用
          </p>
        )}
      </div>
    </div>
  )
}

export { ResearchDock }
