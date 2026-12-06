"use client"

import * as React from "react"
import { AlertTriangleIcon, Loader2Icon, TerminalIcon, XIcon } from "lucide-react"

import { cn } from "../../../lib/utils.ts"
import { Button } from "../../../ui/button.tsx"

/** One line of a run's stdout/stderr stream, as the hosts records it. */
export interface ResearchRunLogEvent {
  stream?: "stdout" | "stderr"
  kind?: string
  text: string
  toolName?: string
  at?: string
}

export interface ResearchRunLogProps {
  /** The run whose output is shown; used as the panel's identity only. */
  runId: string
  events: readonly ResearchRunLogEvent[]
  loading?: boolean
  /** Non-empty when the host cannot provide the stream (missing file, rotated away, unsupported runtime). */
  degraded?: string
  onClose?: () => void
  className?: string
}

const DEFAULT_VISIBLE = 400

/**
 * Read-only stream view for one run. The host owns fetching and polling; this
 * component only renders what it is given, keeps the tail in view, and says so
 * when lines were dropped instead of silently truncating.
 */
function ResearchRunLog({ runId, events, loading, degraded, onClose, className }: ResearchRunLogProps) {
  const scroller = React.useRef<HTMLDivElement | null>(null)
  const pinned = React.useRef(true)
  const shown = events.slice(-DEFAULT_VISIBLE)
  const dropped = events.length - shown.length

  React.useEffect(() => {
    const node = scroller.current
    if (!node || !pinned.current) return
    node.scrollTop = node.scrollHeight
  }, [events.length])

  return (
    <section
      data-slot="research-run-log"
      aria-label="运行日志"
      className={cn("flex min-h-0 flex-col bg-background text-foreground", className)}
    >
      <header className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <TerminalIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate font-mono" title={runId}>
            {runId}
          </span>
        </span>
        <span className="flex items-center gap-2">
          {loading ? <Loader2Icon aria-hidden="true" className="size-3.5 animate-spin text-muted-foreground" /> : null}
          {onClose ? (
            <Button type="button" size="sm" variant="ghost" onClick={onClose} aria-label="关闭运行日志">
              <XIcon aria-hidden="true" />
            </Button>
          ) : null}
        </span>
      </header>

      {degraded ? (
        <p
          role="status"
          className="flex items-start gap-2 border-b bg-warning/10 px-3 py-2 text-xs text-warning"
        >
          <AlertTriangleIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          <span className="min-w-0 break-words">日志不可用：{degraded}</span>
        </p>
      ) : null}

      {dropped > 0 ? (
        <p className="border-b px-3 py-1.5 text-xs text-muted-foreground">
          仅显示最近 {DEFAULT_VISIBLE} 行，较早的 {dropped} 行未载入。
        </p>
      ) : null}

      <div
        ref={scroller}
        role="log"
        aria-live="polite"
        tabIndex={0}
        onScroll={(event) => {
          const node = event.currentTarget
          pinned.current = node.scrollHeight - node.scrollTop - node.clientHeight < 24
        }}
        className="min-h-0 flex-1 overflow-auto px-3 py-2 font-mono text-xs leading-5"
      >
        {shown.length === 0 ? (
          <p className="text-muted-foreground">{loading ? "正在读取日志…" : "该运行尚无日志输出。"}</p>
        ) : (
          shown.map((event, index) => (
            <div
              key={`${index}-${event.at ?? ""}`}
              className={cn("whitespace-pre-wrap break-words", event.stream === "stderr" && "text-destructive")}
            >
              {event.toolName ? <span className="mr-2 text-muted-foreground">{event.toolName}</span> : null}
              {event.text}
            </div>
          ))
        )}
      </div>
    </section>
  )
}

export { ResearchRunLog }
