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
        "flex w-full min-w-0 flex-col gap-3 rounded-2xl border border-warning/40 bg-warning/10 p-3 text-foreground",
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        <ShieldAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
        <div className="min-w-0">
          <p className="text-sm font-medium break-words">{title}</p>
          <p className="mt-1 text-xs break-words text-muted-foreground">{summary}</p>
        </div>
      </div>
      {detail ? (
        <pre className="max-h-36 overflow-auto rounded-xl border bg-background p-2.5 font-mono text-xs whitespace-pre-wrap text-foreground">
          {detail}
        </pre>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-1.5">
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
  )
}
