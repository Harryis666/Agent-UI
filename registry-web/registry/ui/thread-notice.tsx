"use client"

import {
  BanIcon,
  GaugeIcon,
  GitBranchIcon,
  RefreshCwIcon,
  SquareIcon,
  ShrinkIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"

export type ThreadNoticeKind =
  | "inherited"
  | "compaction"
  | "retry"
  | "quota"
  | "stopped"
  | "max-tokens"

export interface ThreadNoticeProps {
  kind: ThreadNoticeKind
  title: string
  summary: string
  detail?: string
  className?: string
}

function noticeTone(kind: ThreadNoticeKind): {
  icon: LucideIcon
  className: string
} {
  switch (kind) {
    case "inherited":
      return { icon: GitBranchIcon, className: "border-border bg-muted/40 text-muted-foreground" }
    case "compaction":
      return { icon: ShrinkIcon, className: "border-border bg-muted/40 text-muted-foreground" }
    case "retry":
      return { icon: RefreshCwIcon, className: "border-border bg-muted/40 text-muted-foreground" }
    case "quota":
      return { icon: BanIcon, className: "border-destructive/40 bg-destructive/10 text-destructive" }
    case "stopped":
      return { icon: SquareIcon, className: "border-destructive/40 bg-destructive/10 text-destructive" }
    case "max-tokens":
      return { icon: GaugeIcon, className: "border-warning/40 bg-warning/15 text-warning" }
    default: {
      const unhandled: never = kind
      return unhandled
    }
  }
}

export function ThreadNotice({ kind, title, summary, detail, className }: ThreadNoticeProps) {
  const tone = noticeTone(kind)
  const Icon = tone.icon

  return (
    <div
      data-slot="thread-notice"
      data-kind={kind}
      className={cn("flex h-6 min-w-0 items-center gap-1.5 rounded-md px-2 text-xs", tone.className, className)}
      title={detail}
    >
      <Icon aria-hidden className="size-3.5 shrink-0" />
      <span className="shrink-0 font-medium">{title}</span>
      <span aria-hidden className="size-0.5 shrink-0 rounded-full bg-current" />
      <span className="min-w-0 flex-1 truncate">{summary}</span>
    </div>
  )
}
