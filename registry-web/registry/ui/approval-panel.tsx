"use client"

import { ShieldAlertIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export type ApprovalDecision = "allow-once" | "allow-session" | "deny"

export interface ApprovalPanelProps {
  title: string
  summary: string
  detail?: string
  onDecision?: (decision: ApprovalDecision) => void
  className?: string
}

export function ApprovalPanel({
  title,
  summary,
  detail,
  onDecision,
  className,
}: ApprovalPanelProps) {
  return (
    <div
      data-slot="approval-panel"
      className={cn(
        "flex w-full min-w-0 flex-col gap-1.5 text-xs text-foreground",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <ShieldAlertIcon aria-hidden className="size-3.5 shrink-0 text-warning" />
        <span className="min-w-0 truncate font-medium">{title}</span>
        <span className="hidden min-w-0 flex-1 truncate text-muted-foreground sm:inline">{summary}</span>
        <div className="flex shrink-0 items-center gap-1">
        <Button type="button" variant="outline" size="xs" onClick={() => onDecision?.("deny")}>
          拒绝
        </Button>
        <Button
          type="button"
          variant="secondary"
          size="xs"
          onClick={() => onDecision?.("allow-session")}
        >
          本会话始终允许
        </Button>
        <Button type="button" size="xs" onClick={() => onDecision?.("allow-once")}>
          允许一次
        </Button>
        </div>
      </div>
      {detail ? <p className="truncate font-mono text-muted-foreground">{detail}</p> : null}
    </div>
  )
}
