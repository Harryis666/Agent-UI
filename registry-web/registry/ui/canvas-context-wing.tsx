"use client"

import * as React from "react"
import {
  BookMarkedIcon,
  CheckIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PlusIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface CanvasTopicRule {
  id: string
  text: string
  active: boolean
}

export interface CanvasContextWingProps extends React.ComponentProps<"aside"> {
  /** 课题标题 */
  topicTitle: string
  /** 课题目标与概览 */
  overview: string
  /** 关键阶段纪要 */
  minutes?: string[]
  /** 课题约束与铁律规矩（自动注入节点对话与子智能体） */
  rules: CanvasTopicRule[]
  /** 是否折叠为左侧细耳标 */
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  onToggleRule?: (ruleId: string) => void
  onAddRule?: (text: string) => void
}

/**
 * 课题概览与规矩左翼卡片（CanvasContextWing）。
 * 吸收 Trickle Magic Canvas 左侧“知识与规矩翼”设计：
 * 固定在科研画布左侧，展示课题总目标、纪要与自动注入全部节点对话的铁律规矩，支持一键折叠为细耳标。
 */
function CanvasContextWing({
  topicTitle,
  overview,
  minutes = [],
  rules,
  collapsed: collapsedProp,
  onCollapsedChange,
  onToggleRule,
  onAddRule,
  className,
  ...props
}: CanvasContextWingProps) {
  const [internalCollapsed, setInternalCollapsed] = React.useState(false)
  const [adding, setAdding] = React.useState(false)
  const [draft, setDraft] = React.useState("")
  const inputId = React.useId()

  const collapsed = collapsedProp ?? internalCollapsed
  const activeRuleCount = rules.filter((rule) => rule.active).length

  function setCollapsed(next: boolean) {
    if (collapsedProp === undefined) setInternalCollapsed(next)
    onCollapsedChange?.(next)
  }

  function handleAddSubmit(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    onAddRule?.(trimmed)
    setDraft("")
    setAdding(false)
  }

  if (collapsed) {
    return (
      <aside
        data-slot="canvas-context-wing"
        data-collapsed="true"
        aria-label="课题概览与规矩"
        className={cn("flex shrink-0 flex-col items-start", className)}
        {...props}
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-expanded={false}
          aria-label="展开课题概览与铁律规矩"
          className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-border bg-card/95 px-2.5 py-3 text-card-foreground shadow-sm backdrop-blur-md outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none"
        >
          <PanelLeftOpenIcon aria-hidden="true" className="size-4 text-muted-foreground" />
          <span className="text-xs font-medium [writing-mode:vertical-rl]">
            课题规矩
          </span>
          <span className="rounded-full bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground tabular-nums">
            {activeRuleCount}
          </span>
        </button>
      </aside>
    )
  }

  return (
    <aside
      data-slot="canvas-context-wing"
      data-collapsed="false"
      aria-label="课题概览与规矩"
      className={cn(
        "flex w-full max-w-xs shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-card/95 text-card-foreground shadow-sm backdrop-blur-md",
        className
      )}
      {...props}
    >
      <header className="flex items-center justify-between gap-2 border-b border-border/70 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <BookMarkedIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
          <h2 className="truncate text-xs font-semibold text-foreground">
            课题概览与规矩
          </h2>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label="收起课题概览与规矩"
          title="收起左翼"
          onClick={() => setCollapsed(true)}
        >
          <PanelLeftCloseIcon aria-hidden="true" />
        </Button>
      </header>

      <div className="flex flex-col gap-3 p-3.5">
        {/* 课题概览与纪要 */}
        <section className="flex flex-col gap-1.5">
          <h3 className="text-xs font-semibold text-foreground">{topicTitle}</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {overview}
          </p>
          {minutes.length > 0 ? (
            <ul className="mt-1 flex flex-col gap-1 border-t border-border/60 pt-2 text-xs text-muted-foreground">
              {minutes.map((item) => (
                <li key={item} className="flex items-start gap-1.5 leading-relaxed">
                  <span
                    aria-hidden="true"
                    className="mt-1.5 size-1 shrink-0 rounded-full bg-muted-foreground/70"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* 目标与铁律规矩 */}
        <section className="flex flex-col gap-2 border-t border-border/70 pt-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <ShieldCheckIcon aria-hidden="true" className="size-3.5 text-chart-2" />
              目标与铁律
              <span className="font-normal text-muted-foreground tabular-nums">
                ({activeRuleCount}/{rules.length})
              </span>
            </span>
            {onAddRule ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setAdding((prev) => !prev)}
              >
                <PlusIcon aria-hidden="true" />
                新增
              </Button>
            ) : null}
          </div>

          <p className="text-xs text-muted-foreground">
            启用的规矩会自动注入每个节点的临时对话与子智能体。
          </p>

          <div className="flex flex-col gap-1.5">
            {rules.map((rule) => (
              <button
                key={rule.id}
                type="button"
                role="checkbox"
                aria-checked={rule.active}
                onClick={() => onToggleRule?.(rule.id)}
                className={cn(
                  "flex w-full cursor-pointer items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-xs leading-relaxed outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none",
                  rule.active
                    ? "border-border bg-secondary/60 text-foreground hover:bg-secondary"
                    : "border-dashed border-border/70 bg-transparent text-muted-foreground line-through hover:bg-muted/40"
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-sm border",
                    rule.active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-input bg-background text-transparent"
                  )}
                >
                  <CheckIcon className="size-3" />
                </span>
                <span className="min-w-0 flex-1">{rule.text}</span>
              </button>
            ))}
          </div>

          {adding && onAddRule ? (
            <form onSubmit={handleAddSubmit} className="flex flex-col gap-1.5 pt-1">
              <label htmlFor={inputId} className="sr-only">
                新增一条课题铁律
              </label>
              <input
                id={inputId}
                type="text"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="输入新的研究约束或铁律..."
                className="h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              />
              <div className="flex items-center justify-end gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => {
                    setAdding(false)
                    setDraft("")
                  }}
                >
                  取消
                </Button>
                <Button type="submit" size="xs" disabled={!draft.trim()}>
                  添加规矩
                </Button>
              </div>
            </form>
          ) : null}
        </section>
      </div>
    </aside>
  )
}

export { CanvasContextWing }
