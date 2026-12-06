"use client"

import * as React from "react"
import {
  SendHorizontalIcon,
  ShieldCheckIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { CanvasProposalCard } from "@/registry/ui/canvas-proposal-card"

import type {
  CanvasProposalItem,
  EphemeralChatMessage,
} from "./research-canvas-types"

export interface EphemeralContextNode {
  id: string
  title: string
  kindLabel: string
}

export interface ResearchCanvasEphemeralChatProps {
  open: boolean
  contextNodes: EphemeralContextNode[]
  activeRuleCount: number
  messages: EphemeralChatMessage[]
  proposals: CanvasProposalItem[]
  onSend: (text: string) => void
  onAcceptProposal: (proposalId: string) => void
  onDismissProposal: (proposalId: string) => void
  onClose: () => void
  className?: string
}

const QUICK_PROMPTS = [
  "根据当前实验与文献，把所选问题凝练到下一版表述",
  "从这些节点中提炼一个值得验证的下游科学问题",
  "把选中的节点整理为一份可溯源的组会汇报大纲",
]

/**
 * 节点级刷新上下文临时对话浮层（ResearchCanvasEphemeralChat）。
 * - 定位在画布容器内部（不使用 position: fixed，不锁宿主滚动）；
 * - 每次打开均基于选中节点与启用中的课题铁律动态组装全新上下文，不污染主对话流；
 * - Agent 输出半自动幽灵态变更建议卡，由研究者审阅后一键采纳写入画布。
 */
function ResearchCanvasEphemeralChat({
  open,
  contextNodes,
  activeRuleCount,
  messages,
  proposals,
  onSend,
  onAcceptProposal,
  onDismissProposal,
  onClose,
  className,
}: ResearchCanvasEphemeralChatProps) {
  const [draft, setDraft] = React.useState("")
  const inputId = React.useId()
  const scrollRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [messages.length, proposals.length])

  if (!open) return null

  const proposalById = new Map(proposals.map((item) => [item.id, item]))

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    onSend(trimmed)
    setDraft("")
  }

  return (
    <section
      role="dialog"
      aria-label="节点临时对话"
      data-slot="research-canvas-ephemeral-chat"
      className={cn(
        "absolute top-3 right-3 bottom-3 z-30 flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-card/98 text-card-foreground shadow-lg backdrop-blur-md",
        className
      )}
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <SparklesIcon aria-hidden="true" className="size-4 text-glow" />
            临时对话 · 刷新上下文
          </span>
          <span className="text-xs text-muted-foreground">
            独立上下文不污染主会话，采纳建议后才写入画布
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="关闭临时对话"
          onClick={onClose}
        >
          <XIcon aria-hidden="true" />
        </Button>
      </header>

      {/* 已组装的上下文胶囊条 */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border/60 bg-muted/30 px-4 py-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground tabular-nums">
          <ShieldCheckIcon aria-hidden="true" className="size-3 text-chart-2" />
          已注入 {activeRuleCount} 条铁律
        </span>
        {contextNodes.map((node) => (
          <span
            key={node.id}
            className="inline-flex max-w-44 items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-xs text-foreground"
          >
            <span className="shrink-0 text-muted-foreground">
              {node.kindLabel}
            </span>
            <span className="min-w-0 truncate font-medium">{node.title}</span>
          </span>
        ))}
      </div>

      {/* 消息与建议卡流 */}
      <div
        ref={scrollRef}
        aria-live="polite"
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-xs leading-relaxed text-muted-foreground">
              已按当前选中节点组装全新上下文。你可以直接评价节点、要求推演下一版本，或一键点选下方指令：
            </p>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  className="cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-left text-xs leading-relaxed text-foreground outline-none transition-colors hover:border-ring/60 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const proposal =
              msg.proposalId !== undefined
                ? proposalById.get(msg.proposalId)
                : undefined
            return (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col gap-2",
                  msg.role === "user" ? "items-end" : "items-start"
                )}
              >
                <div
                  className={cn(
                    "max-w-full rounded-xl px-3 py-2 text-xs leading-relaxed",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background text-foreground"
                  )}
                >
                  {msg.text}
                </div>
                {proposal ? (
                  <CanvasProposalCard
                    kind={proposal.kind}
                    title={proposal.title}
                    summary={proposal.summary}
                    highlights={proposal.highlights}
                    state={proposal.state}
                    onAccept={() => onAcceptProposal(proposal.id)}
                    onDismiss={() => onDismissProposal(proposal.id)}
                  />
                ) : null}
              </div>
            )
          })
        )}
      </div>

      {/* 底部输入栏 */}
      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 items-center gap-2 border-t border-border/70 bg-background/80 p-3"
      >
        <label htmlFor={inputId} className="sr-only">
          输入对选中节点的评价或指令
        </label>
        <input
          id={inputId}
          type="text"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="评价选中节点，或让 Agent 提出演进建议..."
          className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
        />
        <Button
          type="submit"
          size="icon-sm"
          aria-label="发送临时对话"
          disabled={!draft.trim()}
        >
          <SendHorizontalIcon aria-hidden="true" />
        </Button>
      </form>
    </section>
  )
}

export { ResearchCanvasEphemeralChat }
