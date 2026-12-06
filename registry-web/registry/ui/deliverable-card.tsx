"use client"

import * as React from "react"
import {
  AlertTriangleIcon,
  ArrowUpRightIcon,
  BookOpenTextIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  FileCheck2Icon,
  FileCode2Icon,
  FileTextIcon,
  ImageIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"

export type DeliverableKind =
  | "survey"
  | "paper"
  | "material"
  | "note"
  | "file"

export interface TurnDeliverableItem {
  id: string
  kind: DeliverableKind
  title: string
  summary?: string
  /** 修订版本号，如 2 渲染为 v2 */
  version?: number
  /** 已通过证据审计的原文锚点数量 */
  verifiedCount?: number
  /** 降级或不可打开原因（如仅摘要级证据、路径失效） */
  degradedReason?: string
  /** 是否允许在右侧详情栏打开（默认 true） */
  openable?: boolean
  /** 关联详情页签 ID */
  tabId?: string
  /** 资源协议地址，如 `werden:survey/...` */
  address?: string
}

export interface TurnDeliverableCardProps {
  item: TurnDeliverableItem
  onOpen?: (item: TurnDeliverableItem) => void
  className?: string
}

export interface TurnDeliverableListProps {
  items: TurnDeliverableItem[]
  collapsedLimit?: number
  onOpen?: (item: TurnDeliverableItem) => void
  className?: string
}

const KIND_CONFIG: Record<
  DeliverableKind,
  { label: string; Icon: LucideIcon; iconWrap: string }
> = {
  survey: {
    label: "调研综述",
    Icon: FileCheck2Icon,
    iconWrap: "bg-chart-2/15 text-chart-2",
  },
  paper: {
    label: "入库文献",
    Icon: BookOpenTextIcon,
    iconWrap: "bg-info/15 text-info",
  },
  material: {
    label: "科研素材",
    Icon: ImageIcon,
    iconWrap: "bg-chart-3/15 text-chart-3",
  },
  note: {
    label: "实验与课题笔记",
    Icon: FileTextIcon,
    iconWrap: "bg-chart-1/20 text-chart-4",
  },
  file: {
    label: "工作区产物",
    Icon: FileCode2Icon,
    iconWrap: "bg-muted text-muted-foreground",
  },
}

function TurnDeliverableCard({
  item,
  onOpen,
  className,
}: TurnDeliverableCardProps) {
  const config = KIND_CONFIG[item.kind] ?? KIND_CONFIG.file
  const Icon = config.Icon
  const canOpen = item.openable !== false && onOpen !== undefined

  return (
    <button
      type="button"
      disabled={!canOpen}
      data-slot="turn-deliverable-card"
      data-kind={item.kind}
      onClick={() => {
        if (canOpen) onOpen(item)
      }}
      className={cn(
        "group/deliverable flex w-full min-w-0 items-start gap-3 rounded-xl border border-border/80 bg-card p-3.5 text-left text-card-foreground shadow-2xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
        canOpen
          ? "cursor-pointer hover:border-primary/35 hover:bg-accent/35"
          : "cursor-default opacity-80",
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg",
          config.iconWrap
        )}
      >
        <Icon className="size-4" />
      </span>

      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {config.label}
          </span>
          {item.version !== undefined ? (
            <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs tabular-nums text-foreground">
              v{item.version}
            </span>
          ) : null}
          {item.verifiedCount !== undefined && item.verifiedCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-xs font-medium tabular-nums text-success">
              <CheckCircle2Icon aria-hidden className="size-3" />
              {item.verifiedCount} 处原文已核实
            </span>
          ) : null}
          {item.degradedReason ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">
              <AlertTriangleIcon aria-hidden className="size-3" />
              {item.degradedReason}
            </span>
          ) : null}
        </span>

        <span className="truncate text-sm font-semibold text-card-foreground">
          {item.title}
        </span>

        {item.summary ? (
          <span className="line-clamp-2 text-xs/relaxed text-muted-foreground">
            {item.summary}
          </span>
        ) : null}
      </span>

      {canOpen ? (
        <span
          aria-hidden
          className="mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors group-hover/deliverable:bg-muted group-hover/deliverable:text-foreground"
        >
          <ArrowUpRightIcon className="size-4" />
        </span>
      ) : null}
    </button>
  )
}

function TurnDeliverableList({
  items,
  collapsedLimit = 4,
  onOpen,
  className,
}: TurnDeliverableListProps) {
  const [expanded, setExpanded] = React.useState(false)
  if (items.length === 0) return null

  const hasOverflow = items.length > collapsedLimit
  const visible =
    hasOverflow && !expanded ? items.slice(0, collapsedLimit) : items
  const hiddenCount = items.length - visible.length

  return (
    <div
      data-slot="turn-deliverable-list"
      className={cn("flex w-full min-w-0 flex-col gap-2 pt-1", className)}
    >
      <div
        className={cn(
          "grid min-w-0 gap-2",
          items.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"
        )}
      >
        {visible.map((item) => (
          <TurnDeliverableCard
            key={item.id}
            item={item}
            {...(onOpen ? { onOpen } : {})}
          />
        ))}
      </div>

      {hasOverflow ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex w-fit cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {expanded ? (
            <>
              <ChevronUpIcon aria-hidden className="size-3.5" />
              收起交付物列表
            </>
          ) : (
            <>
              <ChevronDownIcon aria-hidden className="size-3.5" />
              展开其余 <span className="tabular-nums">{hiddenCount}</span> 项交付物
            </>
          )}
        </button>
      ) : null}
    </div>
  )
}

export { TurnDeliverableCard, TurnDeliverableList }
