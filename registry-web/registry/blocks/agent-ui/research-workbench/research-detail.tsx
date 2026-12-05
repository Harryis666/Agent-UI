"use client"

import * as React from "react"
import { Maximize2Icon, Minimize2Icon, XIcon } from "lucide-react"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import type { ResearchDetailProps, ResearchDetailTab } from "./research-types"

const MIN_WIDTH = 320
const MAX_WIDTH = 640
const KEY_STEP = 24

function clampWidth(width: number) {
  if (!Number.isFinite(width)) return MIN_WIDTH
  return Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, Math.round(width)))
}

function tabKindLabel(kind: ResearchDetailTab["kind"]): string {
  switch (kind) {
    case "survey":
      return "调研"
    case "paper":
      return "文献"
    case "material":
      return "素材"
    case "idea":
      return "想法"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

interface DragState {
  pointerId: number
  startX: number
  startWidth: number
}

export function ResearchDetail({
  open,
  mode,
  width,
  tabs,
  activeTabId,
  onActiveTabChange,
  onCloseTab,
  onClose,
  onModeChange,
  onWidthChange,
  className,
}: ResearchDetailProps) {
  const tabListRef = React.useRef<HTMLDivElement>(null)
  const dragRef = React.useRef<DragState | null>(null)
  const baseId = React.useId()

  if (!open) return null

  const sideWidth = clampWidth(width)
  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0]
  const isFull = mode === "full"

  const emitWidth = (next: number) => {
    const clamped = clampWidth(next)
    if (clamped !== sideWidth) onWidthChange(clamped)
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startWidth: sideWidth,
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    emitWidth(drag.startWidth + (drag.startX - event.clientX))
  }

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    dragRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const handleHandleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault()
      emitWidth(sideWidth + KEY_STEP)
    } else if (event.key === "ArrowRight") {
      event.preventDefault()
      emitWidth(sideWidth - KEY_STEP)
    }
  }

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (tabs.length === 0) return
    let nextIndex = index
    if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + tabs.length) % tabs.length
    else if (event.key === "Home") nextIndex = 0
    else if (event.key === "End") nextIndex = tabs.length - 1
    else return
    event.preventDefault()
    const next = tabs[nextIndex]
    if (!next) return
    onActiveTabChange(next.id)
    const buttons =
      tabListRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    buttons?.[nextIndex]?.focus()
  }

  return (
    <section
      data-slot="research-detail"
      data-mode={mode}
      aria-label="详情栏"
      style={isFull ? { paddingBottom: "42%" } : { width: sideWidth }}
      className={cn(
        "flex min-h-0 min-w-0 flex-col bg-background text-foreground",
        isFull
          ? "absolute inset-0 z-10"
          : "relative max-w-full shrink-0 border-l",
        className
      )}
    >
      {!isFull ? (
        <div
          data-slot="research-detail-handle"
          role="separator"
          aria-orientation="vertical"
          aria-label="调整详情栏宽度"
          aria-valuemin={MIN_WIDTH}
          aria-valuemax={MAX_WIDTH}
          aria-valuenow={sideWidth}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onKeyDown={handleHandleKeyDown}
          className="absolute inset-y-0 left-0 z-10 w-1.5 -translate-x-1/2 cursor-col-resize touch-none transition-colors outline-none hover:bg-primary/30 focus-visible:bg-primary/40 motion-reduce:transition-none"
        />
      ) : null}

      <header
        data-slot="research-detail-header"
        className="flex min-w-0 items-center gap-1 border-b px-2 py-1.5"
      >
        <div
          ref={tabListRef}
          role="tablist"
          aria-label="详情页签"
          className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        >
          {tabs.map((tab, index) => {
            const selected = tab.id === activeTab?.id
            return (
              <div
                key={tab.id}
                data-slot="research-detail-tab"
                data-state={selected ? "active" : "inactive"}
                className={cn(
                  "flex h-8 max-w-48 min-w-0 shrink-0 items-center rounded-md text-sm transition-colors motion-reduce:transition-none",
                  selected
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )}
              >
                <button
                  type="button"
                  role="tab"
                  id={`${baseId}-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={selected ? 0 : -1}
                  title={tab.title}
                  onClick={() => onActiveTabChange(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className="h-full min-w-0 flex-1 truncate rounded-md pr-1 pl-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  {tab.title}
                </button>
                <button
                  type="button"
                  aria-label={`关闭页签 ${tab.title}`}
                  onClick={() => onCloseTab(tab.id)}
                  className="mr-1 inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <XIcon className="size-3" aria-hidden />
                </button>
              </div>
            )
          })}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={isFull ? "切换为并排" : "切换为全宽"}
          title={isFull ? "切换为并排" : "切换为全宽"}
          onClick={() => onModeChange(isFull ? "side" : "full")}
        >
          {isFull ? <Minimize2Icon /> : <Maximize2Icon />}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="关闭详情栏"
          title="关闭详情栏"
          onClick={onClose}
        >
          <XIcon />
        </Button>
      </header>

      <div
        id={`${baseId}-panel`}
        role={activeTab ? "tabpanel" : undefined}
        aria-labelledby={activeTab ? `${baseId}-tab-${activeTab.id}` : undefined}
        data-slot="research-detail-body"
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
      >
        {activeTab ? (
          <article
            key={activeTab.id}
            className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4 p-4"
          >
            <header className="flex min-w-0 flex-col gap-1.5">
              <span className="text-xs font-medium text-muted-foreground">
                {tabKindLabel(activeTab.kind)}
              </span>
              <h2 className="text-lg/snug font-semibold tracking-tight break-words">
                {activeTab.title}
              </h2>
              <p
                data-slot="research-detail-source"
                title={activeTab.sourceLabel}
                className="truncate text-xs text-muted-foreground"
              >
                {activeTab.sourceLabel}
              </p>
            </header>
            <div className="flex flex-col gap-3 text-sm/relaxed break-words">
              {activeTab.paragraphs.map((paragraph, index) => (
                <p key={`${activeTab.id}-${index}`}>{paragraph}</p>
              ))}
            </div>
          </article>
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>还没有打开的页签</EmptyTitle>
              <EmptyDescription>
                在对话里点产物卡片或文献链接，内容会在这里打开。
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </div>
    </section>
  )
}
