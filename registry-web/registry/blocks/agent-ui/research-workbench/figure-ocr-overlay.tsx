"use client"

import * as React from "react"
import { BookmarkPlusIcon, CopyIcon, ExternalLinkIcon, XIcon } from "lucide-react"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { tokenizeTextWithGlossary } from "./figure-library-helpers"
import type {
  ResearchGlossaryTerm,
  ResearchOcrBlock,
} from "./research-types"

export type OcrInteractionMode = "select" | "pan"

export interface OcrSelectableOverlayProps {
  ocrBlocks: readonly ResearchOcrBlock[]
  terms: readonly ResearchGlossaryTerm[]
  interactionMode: OcrInteractionMode
  showBoxes: boolean
  boxSize: { readonly width: number; readonly height: number }
  onSelectTerm: (term: ResearchGlossaryTerm) => void
  onSelectBlockText: (text: string) => void
}

export function OcrSelectableOverlay({
  ocrBlocks,
  terms,
  interactionMode,
  showBoxes,
  boxSize,
  onSelectTerm,
  onSelectBlockText,
}: OcrSelectableOverlayProps) {
  if (ocrBlocks.length === 0) return null
  const isSelectMode = interactionMode === "select"

  return (
    <div
      data-slot="figure-ocr-layer"
      data-interaction-mode={interactionMode}
      onMouseDown={isSelectMode ? (e) => e.stopPropagation() : undefined}
      className={cn(
        "absolute inset-0",
        isSelectMode ? "select-text" : "pointer-events-none select-none"
      )}
      style={{
        userSelect: isSelectMode ? "text" : "none",
        WebkitUserSelect: isSelectMode ? "text" : "none",
      }}
    >
      {ocrBlocks.map((blk) => {
        const [x0, y0, x1, y1] = blk.bbox
        const leftPct = Math.max(0, Math.min(99, x0 / 10))
        const topPct = Math.max(0, Math.min(99, y0 / 10))
        const widthPct = Math.max(1, Math.min(100 - leftPct, (x1 - x0) / 10))
        const heightPct = Math.max(1.2, Math.min(100 - topPct, (y1 - y0) / 10))
        const pxW = (widthPct / 100) * boxSize.width
        const pxH = (heightPct / 100) * boxSize.height
        const charUnits = [...blk.text].reduce(
          (acc, ch) => acc + (ch.charCodeAt(0) > 127 ? 1 : 0.56),
          0
        )
        const fontSize = Math.max(
          8,
          Math.min(28, Math.round(Math.min(pxH * 0.84, (pxW / Math.max(1, charUnits)) * 1.15)))
        )
        const matchedTerm = tokenizeTextWithGlossary(blk.text, terms).find((s) => s.term)?.term
        return (
          <React.Fragment key={blk.id}>
            <span
              data-slot="figure-ocr-block"
              data-ocr-id={blk.id}
              data-has-term={matchedTerm ? "true" : undefined}
              title={matchedTerm ? `点击查看词条：${matchedTerm.canonicalTerm}` : undefined}
              onMouseDown={isSelectMode ? (e) => e.stopPropagation() : undefined}
              onClick={() => {
                if (!isSelectMode) return
                const sel = window.getSelection?.()?.toString().trim() ?? ""
                if (!sel && matchedTerm) onSelectTerm(matchedTerm)
              }}
              onDoubleClick={() => {
                if (isSelectMode) onSelectBlockText(blk.text)
              }}
              className={cn(
                "absolute flex items-center whitespace-nowrap text-transparent selection:bg-primary/30 selection:text-transparent",
                matchedTerm
                  ? "cursor-pointer border-b border-dashed border-primary/75 hover:bg-primary/15"
                  : "cursor-text",
                showBoxes && "rounded-2xs bg-primary/10 ring-1 ring-primary/40"
              )}
              style={{
                left: `${leftPct.toFixed(2)}%`,
                top: `${topPct.toFixed(2)}%`,
                width: `${widthPct.toFixed(2)}%`,
                height: `${heightPct.toFixed(2)}%`,
                fontSize: `${fontSize}px`,
                lineHeight: 1,
                color: "transparent",
                userSelect: isSelectMode ? "text" : "none",
                WebkitUserSelect: isSelectMode ? "text" : "none",
              }}
            >
              {blk.text}
            </span>{" "}
          </React.Fragment>
        )
      })}
    </div>
  )
}

export function OcrSelectionActionBar({
  selectedText,
  copied,
  onCopy,
  onLookupBaidu,
  onSaveTerm,
  onClear,
}: {
  selectedText: string
  copied: boolean
  onCopy: () => void
  onLookupBaidu: () => void
  onSaveTerm?: () => void
  onClear: () => void
}) {
  if (!selectedText) return null
  return (
    <div
      data-slot="figure-selection-bar"
      className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-primary/25 bg-primary/10 px-3 py-1.5 text-xs"
    >
      <span className="min-w-0 truncate font-medium text-foreground">
        已划选：「{selectedText}」
      </span>
      <div className="flex shrink-0 items-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="xs"
          data-slot="figure-selection-copy"
          onClick={onCopy}
        >
          <CopyIcon aria-hidden />
          {copied ? "已复制" : "复制"}
        </Button>
        <Button
          type="button"
          variant="default"
          size="xs"
          data-slot="figure-selection-lookup"
          onClick={onLookupBaidu}
        >
          <ExternalLinkIcon aria-hidden />
          百度词条
        </Button>
        {onSaveTerm ? (
          <Button
            type="button"
            variant="secondary"
            size="xs"
            data-slot="figure-selection-save"
            onClick={onSaveTerm}
          >
            <BookmarkPlusIcon aria-hidden />
            沉淀词条
          </Button>
        ) : null}
        <button
          type="button"
          aria-label="清除划选"
          onClick={onClear}
          className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <XIcon className="size-3.5" aria-hidden />
        </button>
      </div>
    </div>
  )
}

export function OcrAccessibleFallback({
  ocrBlocks,
  onSelectBlock,
}: {
  ocrBlocks: readonly ResearchOcrBlock[]
  onSelectBlock: (text: string) => void
}) {
  if (ocrBlocks.length === 0) return null
  return (
    <div
      data-slot="figure-ocr-accessible-fallback"
      className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-border/60 bg-muted/25 px-3 py-2 text-xs"
    >
      <span className="text-muted-foreground">图内 OCR 词条快捷选取：</span>
      {ocrBlocks.slice(0, 10).map((blk) => (
        <button
          key={blk.id}
          type="button"
          data-slot="figure-ocr-fallback-btn"
          onClick={() => onSelectBlock(blk.text)}
          className="cursor-pointer rounded-md border border-border bg-card px-2 py-0.5 text-xs text-foreground transition-colors hover:bg-accent"
        >
          {blk.text}
        </button>
      ))}
    </div>
  )
}
