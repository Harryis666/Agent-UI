"use client"

import * as React from "react"
import {
  BookOpenTextIcon,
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
        "group/deliverable flex h-15 w-full min-w-0 items-center gap-3 rounded-xl border bg-card px-3 text-left text-card-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
        canOpen ? "cursor-pointer" : "cursor-default",
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          config.iconWrap
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[13px] text-foreground">{item.title}</span>
        <span className="block truncate text-xs text-muted-foreground group-hover/deliverable:hidden">
          {item.summary || config.label}
        </span>
        <span className="hidden truncate text-xs text-muted-foreground group-hover/deliverable:block">
          Preview
        </span>
      </span>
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
