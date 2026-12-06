"use client"

import * as React from "react"
import {
  ArrowUpRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  FileSearchIcon,
  FlaskConicalIcon,
  LayersIcon,
  MessageSquarePlusIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export type CanvasQuestionStatus =
  | "idle"
  | "running"
  | "attention"
  | "done"
  | "failed"

export interface CanvasQuestionStats {
  surveys: number
  experiments: number
  deliverables: number
}

export interface CanvasQuestionNodeProps
  extends Omit<React.ComponentProps<"article">, "title"> {
  /** 问题核心表述（骨架浏览态唯一核心信息：“这个科学问题是什么”） */
  title: string
  /** 当前版本号，如 "v3" */
  versionLabel: string
  /** 节点运行或推进状态 */
  status?: CanvasQuestionStatus
  /** 正在运行或最近活跃的子智能体名称 */
  agentLabel?: string
  /** 是否处于第二档“单击展开态” */
  expanded?: boolean
  /** 是否被选中（单选或框选） */
  selected?: boolean
  /** 是否处于某个产物节点的溯源高亮光环内 */
  highlighted?: boolean
  /** 是否为半自动 AI 建议的幽灵态预览节点 */
  ghost?: boolean
  /** 第二档展开信息：是什么 */
  what?: string
  /** 第二档展开信息：为什么值得研究 */
  why?: string
  /** 第二档展开信息：怎么验证 */
  howToVerify?: string
  /** 第二档展开信息：一行概括当前进展 */
  progressSummary?: string
  /** 关联支撑/产物数量统计（不放微芯片槽，仅作进展数据条） */
  stats?: CanvasQuestionStats
  /** 单击卡片（选中或切换展开） */
  onToggleExpand?: () => void
  /** 点击“进入演进轨道” */
  onOpenTrack?: () => void
  /** 点击“临时对话” */
  onStartChat?: () => void
}

function statusMeta(status: CanvasQuestionStatus): {
  label: string
  dotClass: string
  textClass: string
} {
  switch (status) {
    case "running":
      return {
        label: "推进中",
        dotClass: "bg-info animate-pulse motion-reduce:animate-none",
        textClass: "text-info",
      }
    case "attention":
      return {
        label: "待决断",
        dotClass: "bg-warning",
        textClass: "text-warning",
      }
    case "done":
      return {
        label: "已验证",
        dotClass: "bg-success",
        textClass: "text-success",
      }
    case "failed":
      return {
        label: "受阻",
        dotClass: "bg-destructive",
        textClass: "text-destructive",
      }
    case "idle":
      return {
        label: "静置",
        dotClass: "bg-muted-foreground",
        textClass: "text-muted-foreground",
      }
    default: {
      const unreachable: never = status
      return unreachable
    }
  }
}

/**
 * 科学问题双档卡片节点（CanvasQuestionNode）。
 * - 骨架浏览态（expanded=false）：只呈现“这个科学问题是什么”、版本与运行态，不含任何微芯片槽。
 * - 单击展开态（expanded=true）：披露“是什么 / 为什么 / 怎么验证 / 当前进展统计条”，并提供进入演进轨道与临时对话入口。
 */
function CanvasQuestionNode({
  title,
  versionLabel,
  status = "idle",
  agentLabel,
  expanded = false,
  selected = false,
  highlighted = false,
  ghost = false,
  what,
  why,
  howToVerify,
  progressSummary,
  stats,
  onToggleExpand,
  onOpenTrack,
  onStartChat,
  className,
  ...props
}: CanvasQuestionNodeProps) {
  const meta = statusMeta(status)
  const totalLinked =
    (stats?.surveys ?? 0) +
    (stats?.experiments ?? 0) +
    (stats?.deliverables ?? 0)
  const surveyRatio =
    totalLinked > 0 ? Math.round(((stats?.surveys ?? 0) / totalLinked) * 100) : 0
  const experimentRatio =
    totalLinked > 0
      ? Math.round(((stats?.experiments ?? 0) / totalLinked) * 100)
      : 0
  const deliverableRatio =
    totalLinked > 0 ? Math.max(0, 100 - surveyRatio - experimentRatio) : 0

  return (
    <article
      data-slot="canvas-question-node"
      data-expanded={expanded ? "true" : "false"}
      data-selected={selected ? "true" : "false"}
      data-highlighted={highlighted ? "true" : "false"}
      data-ghost={ghost ? "true" : "false"}
      data-status={status}
      className={cn(
        "@container/qnode relative flex w-full max-w-sm flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs transition-[border-color,box-shadow,background-color] duration-200 motion-reduce:transition-none",
        ghost
          ? "border-dashed border-glow/60 bg-glow/5"
          : "border-border hover:border-ring/70",
        selected && "border-ring ring-[3px] ring-ring/25 shadow-sm",
        highlighted && !selected && "border-glow/70 ring-2 ring-glow/20",
        className
      )}
      {...props}
    >
      {/* 左侧语义色条：科学问题使用 chart-2 / glow 阶，三套皮肤自动映射 */}
      <span
        aria-hidden="true"
        data-slot="canvas-question-node-rail"
        className={cn(
          "absolute inset-y-0 left-0 w-1",
          ghost ? "bg-glow/60" : "bg-chart-2"
        )}
      />

      {/* 第一档：骨架主头部（始终保持克制干爽） */}
      <button
        type="button"
        data-slot="canvas-question-node-trigger"
        aria-expanded={expanded}
        onClick={onToggleExpand}
        className="flex w-full cursor-pointer flex-col gap-2 py-3 pr-3 pl-4 text-left outline-none transition-colors hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset motion-reduce:transition-none"
      >
        <span className="flex w-full min-w-0 items-center justify-between gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 font-mono text-xs font-medium text-secondary-foreground tabular-nums">
              {versionLabel}
            </span>
            <span
              className={cn(
                "inline-flex min-w-0 items-center gap-1 text-xs font-medium",
                meta.textClass
              )}
            >
              <span
                aria-hidden="true"
                className={cn("size-1.5 shrink-0 rounded-full", meta.dotClass)}
              />
              <span className="truncate">{meta.label}</span>
            </span>
            {agentLabel ? (
              <span className="truncate text-xs text-muted-foreground">
                · {agentLabel}
              </span>
            ) : null}
          </span>
          <span
            aria-hidden="true"
            className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground"
          >
            {expanded ? (
              <ChevronUpIcon className="size-3.5" />
            ) : (
              <ChevronDownIcon className="size-3.5" />
            )}
          </span>
        </span>

        <span className="line-clamp-2 text-sm leading-snug font-semibold text-foreground">
          {title}
        </span>
      </button>

      {/* 第二档：单击展开态（是什么 / 为什么 / 怎么验证 / 当前进展统计条） */}
      {expanded ? (
        <div
          data-slot="canvas-question-node-body"
          className="flex flex-col gap-3 border-t border-border/70 bg-muted/20 py-3 pr-3 pl-4"
        >
          <dl className="flex flex-col gap-2 text-xs leading-relaxed">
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

          {progressSummary || stats ? (
            <div
              data-slot="canvas-question-node-progress"
              className="flex flex-col gap-2 rounded-lg border border-border/70 bg-background p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  当前进展
                </span>
                {totalLinked > 0 ? (
                  <span className="text-xs text-muted-foreground tabular-nums">
                    关联 {totalLinked} 项协作节点
                  </span>
                ) : null}
              </div>

              {progressSummary ? (
                <p className="text-xs leading-relaxed text-foreground">
                  {progressSummary}
                </p>
              ) : null}

              {stats ? (
                <div className="flex flex-col gap-1.5">
                  <div
                    aria-hidden="true"
                    className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  >
                    {surveyRatio > 0 ? (
                      <span
                        className="h-full bg-chart-1"
                        style={{ width: `${surveyRatio}%` }}
                      />
                    ) : null}
                    {experimentRatio > 0 ? (
                      <span
                        className="h-full bg-chart-3"
                        style={{ width: `${experimentRatio}%` }}
                      />
                    ) : null}
                    {deliverableRatio > 0 ? (
                      <span
                        className="h-full bg-chart-4"
                        style={{ width: `${deliverableRatio}%` }}
                      />
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <FileSearchIcon
                        aria-hidden="true"
                        className="size-3 text-chart-1"
                      />
                      调研 {stats.surveys}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FlaskConicalIcon
                        aria-hidden="true"
                        className="size-3 text-chart-3"
                      />
                      实验 {stats.experiments}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <LayersIcon
                        aria-hidden="true"
                        className="size-3 text-chart-4"
                      />
                      产出 {stats.deliverables}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {onOpenTrack || onStartChat ? (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              {onStartChat ? (
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={onStartChat}
                >
                  <MessageSquarePlusIcon aria-hidden="true" />
                  临时对话
                </Button>
              ) : (
                <span />
              )}
              {onOpenTrack ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={onOpenTrack}
                >
                  进入演进轨道
                  <ArrowUpRightIcon aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

export { CanvasQuestionNode }
