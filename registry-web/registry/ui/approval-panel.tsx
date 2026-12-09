"use client"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export type ApprovalDecision = "allow-once" | "allow-session" | "deny"

export interface ApprovalPanelProps {
  title: string
  summary: string
  detail?: string
  /** 顶栏短句，默认「等待批准」。 */
  allowSession?: boolean
  waitingLabel?: string
  onDecision?: (decision: ApprovalDecision) => void
  className?: string
}

export function ApprovalPanel({
  title,
  summary,
  detail,
  allowSession = true,
  waitingLabel = "等待批准",
  onDecision,
  className,
}: ApprovalPanelProps) {
  return (
    <section
      data-slot="approval-panel"
      aria-label={title}
      className={cn(
        "w-full overflow-hidden rounded-xl border border-warning/40 bg-card text-card-foreground shadow-md [--composer-text-max-height:336px]",
        className
      )}
    >
      <div className="flex items-center gap-2 bg-warning/15 px-4 py-2.5 text-[13px] leading-[18px] text-warning">
        <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
        {waitingLabel}
      </div>
      <div className="flex max-h-(--composer-text-max-height) flex-col gap-1.5 overflow-y-auto px-4 pt-3">
        <div className="text-[15px] font-medium leading-6 text-foreground">{title}</div>
        <p className="text-[13px] leading-5 text-muted-foreground">{summary}</p>
        {detail ? (
          <p className="font-mono text-[13px] leading-5 break-all text-muted-foreground">{detail}</p>
        ) : null}
      </div>
      <div className="flex flex-wrap justify-end gap-2 px-4 py-3.5">
        <Button type="button" variant="outline" size="sm" onClick={() => onDecision?.("deny")}>
          拒绝
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => onDecision?.("allow-once")}>
          允许一次
        </Button>
        {allowSession ? <Button type="button" size="sm" onClick={() => onDecision?.("allow-session")}>
          本会话始终允许
        </Button> : null}
      </div>
    </section>
  )
}
