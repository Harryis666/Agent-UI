"use client"

import * as React from "react"
import {
  ArrowRightIcon,
  SendHorizontalIcon,
  SparklesIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/registry/ui/popover"

export interface CanvasAdvisorSuggestion {
  id: string
  title: string
  detail: string
}

export interface CanvasAdvisorPopoverProps {
  /** 总秘书展示名（默认“小准总秘书”） */
  advisorName?: string
  /** 当前后台正在运行的子智能体数 */
  runningSubagentCount?: number
  /** 全局科研状态一句话诊断 */
  diagnosis: string
  /** 建议下一步动作清单 */
  suggestions: CanvasAdvisorSuggestion[]
  /** 受控打开状态 */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onPickSuggestion?: (suggestion: CanvasAdvisorSuggestion) => void
  onAsk?: (question: string) => void
  className?: string
}

/**
 * 画布顶部小准总秘书浮层（CanvasAdvisorPopover）。
 * 仅出现在“画布”视图顶部中央（“对话”视图中不出现任何灵动岛/浮层）；
 * 当用户在复杂问题图中感到迷茫时，随时点开获取全局态势诊断、下一步建议或发起快速问询。
 */
function CanvasAdvisorPopover({
  advisorName = "小准总秘书",
  runningSubagentCount = 0,
  diagnosis,
  suggestions,
  open: openProp,
  onOpenChange,
  onPickSuggestion,
  onAsk,
  className,
}: CanvasAdvisorPopoverProps) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  const [draft, setDraft] = React.useState("")
  const inputId = React.useId()

  const open = openProp ?? internalOpen
  function setOpen(next: boolean) {
    if (openProp === undefined) setInternalOpen(next)
    onOpenChange?.(next)
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    onAsk?.(trimmed)
    setDraft("")
    setOpen(false)
  }

  return (
    <div
      data-slot="canvas-advisor-popover"
      className={cn("inline-flex items-center", className)}
    >
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-expanded={open}
            className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-2.5 pr-3.5 text-xs text-foreground shadow-xs outline-none transition-colors hover:border-ring/70 hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
              <SparklesIcon aria-hidden="true" className="size-3" />
              {advisorName}
            </span>
            <span className="hidden text-muted-foreground sm:inline">
              {runningSubagentCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <span
                    aria-hidden="true"
                    className="size-1.5 animate-pulse rounded-full bg-info motion-reduce:animate-none"
                  />
                  {runningSubagentCount} 个子智能体推进中
                </span>
              ) : (
                "卡住了？随时问我下一步"
              )}
            </span>
          </button>
        </PopoverTrigger>

        <PopoverContent align="center" sideOffset={8} className="w-80 p-3.5">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <SparklesIcon aria-hidden="true" className="size-3.5 text-glow" />
                  当前课题态势诊断
                </span>
                {runningSubagentCount > 0 ? (
                  <span className="rounded-full bg-info/15 px-2 py-0.5 text-xs font-medium text-info tabular-nums">
                    {runningSubagentCount} 运行中
                  </span>
                ) : null}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {diagnosis}
              </p>
            </div>

            {suggestions.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  推荐下一步
                </span>
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onPickSuggestion?.(item)
                      setOpen(false)
                    }}
                    className="group flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg border border-border bg-background p-2.5 text-left outline-none transition-colors hover:border-ring/60 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-xs font-medium text-foreground">
                        {item.title}
                      </span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">
                        {item.detail}
                      </span>
                    </span>
                    <ArrowRightIcon
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none"
                    />
                  </button>
                ))}
              </div>
            ) : null}

            {onAsk ? (
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-1.5 border-t border-border/70 pt-2.5"
              >
                <label htmlFor={inputId} className="sr-only">
                  向{advisorName}提问
                </label>
                <input
                  id={inputId}
                  type="text"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="告诉我你现在卡在哪里..."
                  className="h-8 min-w-0 flex-1 rounded-md border border-input bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                />
                <Button
                  type="submit"
                  size="icon-sm"
                  aria-label="发送问题"
                  disabled={!draft.trim()}
                >
                  <SendHorizontalIcon aria-hidden="true" />
                </Button>
              </form>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}

export { CanvasAdvisorPopover }
