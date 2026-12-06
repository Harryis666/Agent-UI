"use client"

import * as React from "react"
import {
  FileTextIcon,
  LayersIcon,
  MessageSquarePlusIcon,
  PresentationIcon,
  ScrollTextIcon,
  Undo2Icon,
  XIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface CanvasSelectionItem {
  id: string
  title: string
  kindLabel: string
}

export type CanvasSynthesisFormat = "report" | "slides" | "manuscript"

export interface CanvasSelectionBarProps extends React.ComponentProps<"div"> {
  /** 当前选中的画布节点（单选、多选或虚线框选） */
  items: CanvasSelectionItem[]
  /** 是否存在可撤销的上一步画布写入 */
  canUndo?: boolean
  /** 移出某个选中节点 */
  onRemoveItem?: (id: string) => void
  /** 清空全部选区 */
  onClear?: () => void
  /** 围绕所选节点开启刷新上下文的临时对话 */
  onStartEphemeralChat?: () => void
  /** 将所选节点合成为一份新的产出 Object */
  onSynthesize?: (format: CanvasSynthesisFormat) => void
  /** 撤销最近一次采纳的画布修改 */
  onUndo?: () => void
}

const SYNTHESIS_OPTIONS: {
  format: CanvasSynthesisFormat
  label: string
  Icon: typeof FileTextIcon
}[] = [
  { format: "report", label: "调研报告", Icon: FileTextIcon },
  { format: "slides", label: "组会 PPT", Icon: PresentationIcon },
  { format: "manuscript", label: "论文段落", Icon: ScrollTextIcon },
]

/**
 * 选区上下文胶囊与合成操作条（CanvasSelectionBar）。
 * 吸收 Trickle Magic Canvas 选区折叠对话胶囊理念，克制收敛为节点级粒度：
 * 显示当前选中的节点芯片，支持一键开启独立临时对话、虚线框选合成产物 Object 与撤销操作。
 */
function CanvasSelectionBar({
  items,
  canUndo = false,
  onRemoveItem,
  onClear,
  onStartEphemeralChat,
  onSynthesize,
  onUndo,
  className,
  ...props
}: CanvasSelectionBarProps) {
  const [synthOpen, setSynthOpen] = React.useState(false)

  React.useEffect(() => {
    if (items.length === 0) setSynthOpen(false)
  }, [items.length])

  if (items.length === 0 && !canUndo) return null

  const visibleItems = items.slice(0, 3)
  const overflowCount = Math.max(0, items.length - visibleItems.length)

  return (
    <div
      role="toolbar"
      aria-label="画布选区操作"
      data-slot="canvas-selection-bar"
      className={cn(
        "relative flex max-w-full flex-wrap items-center gap-2 rounded-2xl border border-border bg-card/95 px-3 py-2 text-card-foreground shadow-md backdrop-blur-md",
        className
      )}
      {...props}
    >
      {/* 选中节点芯片 */}
      {items.length > 0 ? (
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
            已选 {items.length} 项
          </span>
          {visibleItems.map((item) => (
            <span
              key={item.id}
              data-slot="canvas-selection-chip"
              className="inline-flex max-w-44 items-center gap-1 rounded-full border border-border bg-secondary/70 py-0.5 pr-1 pl-2 text-xs text-secondary-foreground"
            >
              <span className="shrink-0 text-muted-foreground">
                {item.kindLabel}
              </span>
              <span className="min-w-0 truncate font-medium">{item.title}</span>
              {onRemoveItem ? (
                <button
                  type="button"
                  aria-label={`移出选区 ${item.title}`}
                  onClick={() => onRemoveItem(item.id)}
                  className="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                >
                  <XIcon aria-hidden="true" className="size-3" />
                </button>
              ) : null}
            </span>
          ))}
          {overflowCount > 0 ? (
            <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              +{overflowCount}
            </span>
          ) : null}
        </div>
      ) : null}

      {/* 右侧动作区 */}
      <div className="ml-auto flex shrink-0 flex-wrap items-center gap-1.5">
        {items.length > 0 && onStartEphemeralChat ? (
          <Button
            type="button"
            variant="default"
            size="xs"
            onClick={onStartEphemeralChat}
          >
            <MessageSquarePlusIcon aria-hidden="true" />
            开启临时对话
          </Button>
        ) : null}

        {items.length > 0 && onSynthesize ? (
          <div className="relative">
            <Button
              type="button"
              variant="secondary"
              size="xs"
              aria-expanded={synthOpen}
              onClick={() => setSynthOpen((prev) => !prev)}
            >
              <LayersIcon aria-hidden="true" />
              框选合成产出
            </Button>
            {synthOpen ? (
              <div
                role="menu"
                aria-label="选择合成产出形态"
                className="absolute right-0 bottom-full z-30 mb-2 flex min-w-40 flex-col gap-0.5 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-md"
              >
                {SYNTHESIS_OPTIONS.map((option) => {
                  const Icon = option.Icon
                  return (
                    <button
                      key={option.format}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSynthOpen(false)
                        onSynthesize(option.format)
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-popover-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent motion-reduce:transition-none"
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-3.5 text-muted-foreground"
                      />
                      <span>{option.label}</span>
                    </button>
                  )
                })}
              </div>
            ) : null}
          </div>
        ) : null}

        {canUndo && onUndo ? (
          <Button type="button" variant="outline" size="xs" onClick={onUndo}>
            <Undo2Icon aria-hidden="true" />
            撤销
          </Button>
        ) : null}

        {items.length > 0 && onClear ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="清空选区"
            title="清空选区"
            onClick={onClear}
          >
            <XIcon aria-hidden="true" />
          </Button>
        ) : null}
      </div>
    </div>
  )
}

export { CanvasSelectionBar }
