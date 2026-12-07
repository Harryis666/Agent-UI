"use client"

import * as React from "react"
import {
  ChevronDownIcon,
  ChevronRightIcon,
  GitBranchIcon,
  SparklesIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"

export interface CanvasVersionBranch {
  id: string
  label: string
}

export interface CanvasVersionEvidence {
  id: string
  title: string
  kindLabel: string
}

export interface CanvasVersionPillProps
  extends Omit<React.ComponentProps<"article">, "title"> {
  /** 版本号标识，如 "v1"、"v2"、"v3" */
  version: string
  /** 该版本的时间或阶段标记 */
  timestampLabel?: string
  /** 该版本的问题核心表述 */
  statement: string
  /** 推动本版演进的关键触发原因 */
  evolutionReason: string
  /** 是否为当前最新版本（默认展开实心卡；历史版本默认虚线折叠胶囊） */
  current?: boolean
  /** 受控展开状态 */
  expanded?: boolean
  onExpandedChange?: (expanded: boolean) => void
  /** 展开后的结构化说明 */
  what?: string
  why?: string
  howToVerify?: string
  /** 支撑本版认知变化的调研/实验条目 */
  evidences?: CanvasVersionEvidence[]
  /** 从该版本派生出的下游问题或产出 */
  branches?: CanvasVersionBranch[]
  onSelectBranch?: (branchId: string) => void
  onSelectEvidence?: (evidenceId: string) => void
}

/**
 * 科学问题版本演进胶囊 / 轨道节点（CanvasVersionPill）。
 * 吸收 Trickle Magic Canvas 虚线历史版本胶囊设计：
 * - 历史版本默认折叠为克制的虚线胶囊，展示版本号、演化动因与派生支线徽标，点击可原地展开回溯；
 * - 当前版本默认呈现为实心演进卡片，完整展示该版表述、三要素与关键证据链。
 */
function CanvasVersionPill({
  version,
  timestampLabel,
  statement,
  evolutionReason,
  current = false,
  expanded: expandedProp,
  onExpandedChange,
  what,
  why,
  howToVerify,
  evidences = [],
  branches = [],
  onSelectBranch,
  onSelectEvidence,
  className,
  ...props
}: CanvasVersionPillProps) {
  const [internalExpanded, setInternalExpanded] = React.useState(current)
  const expanded = expandedProp ?? internalExpanded

  function toggle() {
    const next = !expanded
    if (expandedProp === undefined) setInternalExpanded(next)
    onExpandedChange?.(next)
  }

  return (
    <article
      data-slot="canvas-version-pill"
      data-current={current ? "true" : "false"}
      data-expanded={expanded ? "true" : "false"}
      className={cn(
        "relative flex w-full flex-col overflow-hidden rounded-xl border transition-[border-color,background-color,box-shadow] duration-200 motion-reduce:transition-none",
        current
          ? "border-border bg-card text-card-foreground shadow-sm"
          : expanded
            ? "border-dashed border-ring/60 bg-card/90 text-card-foreground"
            : "border-dashed border-border bg-muted/35 text-foreground hover:border-ring/60 hover:bg-muted/60",
        className
      )}
      {...props}
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={toggle}
        className="flex w-full cursor-pointer items-start gap-2.5 px-3.5 py-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-md text-muted-foreground"
        >
          {expanded ? (
            <ChevronDownIcon className="size-3.5" />
          ) : (
            <ChevronRightIcon className="size-3.5" />
          )}
        </span>

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-md px-1.5 py-0.5 font-mono text-xs font-semibold tabular-nums",
                current
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground"
              )}
            >
              {version}
            </span>
            {current ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2 py-0.5 text-xs font-medium text-success">
                <SparklesIcon aria-hidden="true" className="size-3" />
                当前理解
              </span>
            ) : (
              <span className="text-xs text-muted-foreground">历史版本</span>
            )}
            {timestampLabel ? (
              <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                {timestampLabel}
              </span>
            ) : null}
          </span>

          <span
            className={cn(
              "text-sm leading-snug font-medium text-foreground",
              !expanded && "line-clamp-1"
            )}
          >
            {statement}
          </span>

          <span className="text-xs leading-relaxed text-muted-foreground">
            演进动因：{evolutionReason}
          </span>
        </span>
      </button>

      {/* 派生支线标牌（折叠或展开态皆可见，直观建立本版本 → 下游问题/产出映射） */}
      {branches.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/50 bg-muted/20 px-3.5 py-2">
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <GitBranchIcon aria-hidden="true" className="size-3 text-chart-2" />
            从此版派生
          </span>
          {branches.map((branch) => (
            <button
              key={branch.id}
              type="button"
              onClick={() => onSelectBranch?.(branch.id)}
              className="inline-flex cursor-pointer items-center rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
            >
              {branch.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* 展开明细 */}
      {expanded && (what || why || howToVerify || evidences.length > 0) ? (
        <div className="flex flex-col gap-3 border-t border-border/60 bg-background/60 px-4 py-3">
          {what || why || howToVerify ? (
            <dl className="grid grid-cols-1 gap-2.5 text-xs leading-relaxed">
              {what ? (
                <div className="flex flex-col gap-0.5">
                  <dt className="font-medium text-muted-foreground">是什么</dt>
                  <dd className="text-foreground">{what}</dd>
                </div>
              ) : null}
              {why ? (
                <div className="flex flex-col gap-0.5">
                  <dt className="font-medium text-muted-foreground">为什么</dt>
                  <dd className="text-foreground">{why}</dd>
                </div>
              ) : null}
              {howToVerify ? (
                <div className="flex flex-col gap-0.5">
                  <dt className="font-medium text-muted-foreground">怎么验证</dt>
                  <dd className="text-foreground">{howToVerify}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}

          {evidences.length > 0 ? (
            <div className="flex flex-col gap-1.5 border-t border-border/50 pt-2.5">
              <span className="text-xs font-medium text-muted-foreground">
                促成本版更新的依据
              </span>
              <div className="flex flex-wrap gap-1.5">
                {evidences.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectEvidence?.(item.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1 text-xs text-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                  >
                    <span className="text-muted-foreground">{item.kindLabel}</span>
                    <span className="max-w-48 truncate font-medium">
                      {item.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

export { CanvasVersionPill }
