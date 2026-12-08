"use client"

import * as React from "react"
import { FileWarningIcon, XIcon } from "lucide-react"

import { Button } from "@/registry/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Skeleton } from "@/registry/ui/skeleton"
import { cn } from "@/registry/lib/utils"
import { PaperDetailBody } from "./paper-detail-sections"
import {
  paperSignature,
  type PaperActionResult,
  type PaperAttachment,
  type PaperCitationEdge,
  type PaperCommit,
  type PaperDetailData,
  type PaperNote,
} from "./paper-detail-model"

export type {
  PaperActionResult,
  PaperAttachment,
  PaperCitationEdge,
  PaperDetailData,
  PaperField,
  PaperJournal,
  PaperNote,
  PaperPipelineStage,
  PaperRelatedItem,
  PaperTag,
} from "./paper-detail-model"

/**
 * 论文详情右侧抽屉。
 * 贴右缘、方角、无暗色遮罩。点外部或按 Esc 收起。
 * 透明层不吃滚轮，滚轮继续滚动左侧列表。
 * 宿主需要有定位（relative）和高度，抽屉用 absolute 铺在宿主里。
 */

function wheelDelta(event: WheelEvent): number {
  if (event.deltaMode === 1) return event.deltaY * 16
  if (event.deltaMode === 2) return event.deltaY * window.innerHeight
  return event.deltaY
}

function scrollableAncestors(target: Element | null): HTMLElement[] {
  const chain: HTMLElement[] = []
  let node = target instanceof HTMLElement ? target : null
  while (node !== null && node !== document.body) {
    const overflow = getComputedStyle(node).overflowY
    if (/(auto|scroll|overlay)/u.test(overflow) && node.scrollHeight > node.clientHeight + 1) {
      chain.push(node)
    }
    node = node.parentElement
  }
  return chain
}

function forwardWheelToLeft(event: WheelEvent, layer: HTMLElement): boolean {
  if (event.ctrlKey) return false
  const delta = wheelDelta(event)
  if (delta === 0) return false
  for (const hit of document.elementsFromPoint(event.clientX, event.clientY)) {
    if (layer.contains(hit)) continue
    for (const node of scrollableAncestors(hit)) {
      const max = node.scrollHeight - node.clientHeight
      const atEdge = delta < 0 ? node.scrollTop <= 0 : node.scrollTop >= max - 1
      if (atEdge) continue
      node.scrollTop = Math.max(0, Math.min(max, node.scrollTop + delta))
      return true
    }
  }
  return false
}

async function settle(result: PaperActionResult | undefined): Promise<string> {
  if (result === undefined) return ""
  const value = await result
  return typeof value === "string" ? value : ""
}

function Failure({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Empty className="border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileWarningIcon />
        </EmptyMedia>
        <EmptyTitle>论文详情读取失败</EmptyTitle>
        <EmptyDescription>{message}</EmptyDescription>
      </EmptyHeader>
      {onRetry !== undefined ? (
        <EmptyContent>
          <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
            重试
          </Button>
        </EmptyContent>
      ) : null}
    </Empty>
  )
}

function Reader({ excerpt, onBack }: { excerpt: string[]; onBack: () => void }) {
  const [note, setNote] = React.useState("")
  return (
    <div data-slot="paper-detail-reader" className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3.5 py-2">
        <span className="text-xs text-muted-foreground">
          解析稿
          {excerpt.length > 0 ? <span className="tabular-nums"> · {excerpt.length} 行</span> : null}
        </span>
        <Button type="button" size="xs" variant="outline" onClick={onBack}>
          返回详情
        </Button>
      </div>
      {excerpt.length === 0 ? (
        <Empty className="border-0">
          <EmptyHeader>
            <EmptyTitle>这篇论文还没有全文</EmptyTitle>
            <EmptyDescription>题录已经登记，解析稿里还没有可定位的行。</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" size="xs" onClick={() => setNote("演示数据，获取全文尚未接通。")}>
                获取全文
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setNote("演示数据，关联本地 PDF 请回到详情的附件栏。")}
              >
                关联本地 PDF
              </Button>
            </div>
            {note !== "" ? (
              <p role="status" className="text-xs text-muted-foreground">
                {note}
              </p>
            ) : null}
          </EmptyContent>
        </Empty>
      ) : (
        <div aria-label="论文正文" className="min-h-0 flex-1 overflow-y-auto py-2 font-mono text-xs leading-6">
          {excerpt.map((line, index) => (
            <p key={index + 1} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2 px-3">
              <span className="text-right text-muted-foreground tabular-nums">{index + 1}</span>
              <span className="break-words whitespace-pre-wrap">{line}</span>
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export interface PaperDetailDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  paper: PaperDetailData | null
  pending?: boolean
  error?: string
  notice?: string
  label?: string
  className?: string
  onRetry?: () => void
  onOpenReader?: () => void
  onOpenPaper?: (paperId: string) => void
  onImportCitations?: (items: PaperCitationEdge[]) => PaperActionResult
  onSaveNote?: (note: PaperNote) => PaperActionResult
  onDeleteNote?: (id: string) => PaperActionResult
  onOpenAttachment?: (attachment: PaperAttachment) => void
  onAttachLocal?: (path: string) => PaperActionResult
  onAddRelated?: (id: string) => PaperActionResult
  onRemoveRelated?: (id: string) => PaperActionResult
  onAddTag?: (labels: string[]) => PaperActionResult
  onRemoveTag?: (id: string) => PaperActionResult
  onTitleChange?: (title: string) => PaperActionResult
  onFieldChange?: (key: string, value: string) => PaperActionResult
  onCreatorsChange?: (names: string[]) => PaperActionResult
  onAbstractChange?: (value: string) => PaperActionResult
  onExport?: (format: "bibtex" | "ris") => PaperActionResult
  graph?: React.ReactNode
  paths?: React.ReactNode
}

function PaperDetailPanel({
  paper,
  pending = false,
  error = "",
  notice = "",
  onRetry,
  onOpenReader,
  ...body
}: Omit<PaperDetailDrawerProps, "open" | "onOpenChange" | "label" | "className">) {
  const incomingKey = paperSignature(paper)
  const [snapshot, setSnapshot] = React.useState(paper)
  const [seenKey, setSeenKey] = React.useState(incomingKey)
  if (seenKey !== incomingKey) {
    setSeenKey(incomingKey)
    setSnapshot(paper)
  }
  const snapshotRef = React.useRef(snapshot)
  snapshotRef.current = snapshot
  const [reading, setReading] = React.useState(false)
  const paperId = snapshot?.id ?? ""

  React.useEffect(() => {
    setReading(false)
  }, [paperId])

  const commit = React.useCallback<PaperCommit>((recipe, notify) => {
    const previous = snapshotRef.current
    setSnapshot((current) => (current === null ? current : recipe(current)))
    return settle(notify?.()).then((failure) => {
      if (failure !== "") setSnapshot(previous)
      return failure
    })
  }, [])

  let content: React.ReactNode
  if (error !== "") {
    content = <Failure message={error} onRetry={onRetry} />
  } else if (snapshot === null && pending) {
    content = (
      <div role="status" aria-label="读取中" className="flex flex-col gap-3 p-4">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3 w-2/5" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  } else if (snapshot === null) {
    content = (
      <Empty className="border-0">
        <EmptyHeader>
          <EmptyTitle>还没有打开论文</EmptyTitle>
          <EmptyDescription>从列表里选择一篇，详情会在这扇抽屉里打开。</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  } else if (reading) {
    content = <Reader excerpt={snapshot.excerpt} onBack={() => setReading(false)} />
  } else {
    content = (
      <PaperDetailBody
        paper={snapshot}
        pending={pending}
        notice={notice}
        commit={commit}
        onRead={() => {
          setReading(true)
          onOpenReader?.()
        }}
        {...body}
      />
    )
  }

  return (
    <div data-slot="paper-detail-panel" className="flex h-full min-h-0 flex-col">
      {content}
    </div>
  )
}

export function PaperDetailDrawer({
  open,
  onOpenChange,
  label = "论文详情",
  className,
  paper,
  ...panel
}: PaperDetailDrawerProps) {
  const panelRef = React.useRef<HTMLElement>(null)
  const scrimRef = React.useRef<HTMLDivElement>(null)
  const closeRef = React.useRef(onOpenChange)
  closeRef.current = onOpenChange

  React.useEffect(() => {
    if (!open) return
    const frame = requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true })
    })
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      const layer = panelRef.current?.closest("[data-drawer-layer]")
      if (layer?.querySelector('[role="dialog"]:not([data-drawer])')) return
      event.preventDefault()
      event.stopPropagation()
      closeRef.current(false)
    }
    document.addEventListener("keydown", onKey, true)
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener("keydown", onKey, true)
    }
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const layer = scrimRef.current
    if (layer === null) return
    const onWheel = (event: WheelEvent) => {
      if (forwardWheelToLeft(event, layer)) event.preventDefault()
    }
    layer.addEventListener("wheel", onWheel, { passive: false })
    return () => layer.removeEventListener("wheel", onWheel)
  }, [open])

  if (!open) return null

  return (
    <div data-slot="paper-detail-drawer" data-drawer-layer="1" className={cn("absolute inset-0 z-30", className)}>
      <div
        ref={scrimRef}
        data-drawer-scrim="1"
        className="absolute inset-0"
        aria-hidden
        onClick={() => onOpenChange(false)}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        data-drawer="1"
        data-drawer-id={paper?.id ?? ""}
        className="absolute inset-y-0 right-0 z-10 flex w-[calc(100%-2rem)] max-w-md min-w-0 flex-col overflow-hidden rounded-none border-l border-border bg-background text-foreground shadow-xl outline-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-4 motion-safe:duration-200 motion-reduce:animate-none"
      >
        <header className="flex h-12 shrink-0 items-center gap-2 border-b pr-2 pl-4">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{label}</span>
          <Button type="button" size="icon-sm" variant="ghost" aria-label="关闭详情" title="关闭详情 (Esc)" onClick={() => onOpenChange(false)}>
            <XIcon />
          </Button>
        </header>
        <div className="min-h-0 flex-1">
          <PaperDetailPanel paper={paper} {...panel} />
        </div>
      </aside>
    </div>
  )
}
