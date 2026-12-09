"use client"

import * as React from "react"
import { ExternalLinkIcon, ScanTextIcon, SearchIcon, SendIcon, SparklesIcon, XIcon } from "lucide-react"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  OcrAccessibleFallback,
  OcrSelectableOverlay,
  OcrSelectionActionBar,
  type OcrInteractionMode,
} from "./figure-ocr-overlay"
import { tokenizeTextWithGlossary } from "./figure-library-helpers"
import type {
  ResearchGlossaryTerm,
  ResearchMaterial,
  ResearchOcrBlock,
  ResearchQaInsight,
  ResearchStructuredTranslation,
  ResearchTableNotes,
} from "./research-types"

export function GlossaryRichText({
  text,
  terms,
  onSelectTerm,
}: {
  text: string
  terms: readonly ResearchGlossaryTerm[]
  onSelectTerm: (term: ResearchGlossaryTerm) => void
}) {
  const segments = React.useMemo(
    () => tokenizeTextWithGlossary(text, terms),
    [text, terms]
  )
  return (
    <>
      {segments.map((seg, idx) =>
        seg.term ? (
          <button
            key={`${seg.term.termKey}-${idx}`}
            type="button"
            data-slot="figure-glossary-hit"
            data-term-key={seg.term.termKey}
            onClick={() => onSelectTerm(seg.term!)}
            className="inline cursor-pointer rounded-xs border-b border-dashed border-primary/70 px-0.5 font-medium text-foreground underline-offset-2 transition-colors hover:bg-primary/10"
          >
            {seg.text}
          </button>
        ) : (
          <React.Fragment key={`txt-${idx}`}>{seg.text}</React.Fragment>
        )
      )}
    </>
  )
}

export function GlossaryCardPopover({
  term,
  onClose,
}: {
  term: ResearchGlossaryTerm
  onClose: () => void
}) {
  const sourceBadge =
    term.sourceType === "baidu_baike"
      ? "百度百科沉淀"
      : term.sourceType === "table_notes"
        ? "表注缩写提取"
        : "结合论文语境解释"
  return (
    <div
      role="dialog"
      aria-label={`词条解释：${term.canonicalTerm}`}
      data-slot="figure-glossary-card"
      data-term-key={term.termKey}
      className="flex flex-col gap-2 rounded-xl border bg-card p-3 text-card-foreground shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold">{term.canonicalTerm}</span>
          <span className="rounded-sm bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground">
            {term.zhShortTitle}
          </span>
          <span className="rounded-full bg-info/15 px-2 py-0.5 text-xs text-foreground">
            {sourceBadge}
          </span>
        </div>
        <button
          type="button"
          aria-label="关闭词条卡片"
          onClick={onClose}
          className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <XIcon className="size-3.5" aria-hidden />
        </button>
      </div>
      <p className="text-xs/relaxed text-foreground">{term.zhExplanation}</p>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        {term.sourcePaperTitle ? (
          <span className="truncate">出处：{term.sourcePaperTitle}</span>
        ) : (
          <span>专业术语词条库</span>
        )}
        <a
          href={term.baiduUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-slot="figure-glossary-baidu-link"
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
        >
          查看百度词条
          <ExternalLinkIcon className="size-3" aria-hidden />
        </a>
      </div>
    </div>
  )
}

export function TableNotesSection({
  notes,
  terms,
  onSelectTerm,
}: {
  notes: ResearchTableNotes
  terms: readonly ResearchGlossaryTerm[]
  onSelectTerm: (term: ResearchGlossaryTerm) => void
}) {
  const hasZh = Boolean(notes.notesZh?.trim())
  const [lang, setLang] = React.useState<"zh" | "en">("zh")
  const effectiveLang = lang === "zh" && !hasZh ? "en" : lang

  return (
    <section
      data-slot="figure-table-notes"
      className="flex flex-col gap-2 rounded-xl border bg-muted/35 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          表格底部 Notes 表注摘录
        </span>
        {hasZh && notes.notesOriginal.trim() ? (
          <div
            role="group"
            aria-label="表注语言切换"
            className="inline-flex items-center rounded-full border bg-muted p-0.5 text-xs"
          >
            {(["zh", "en"] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={effectiveLang === item}
                data-notes-lang-btn={item}
                onClick={() => setLang(item)}
                className={cn(
                  "cursor-pointer rounded-full px-2 py-0.5 text-xs transition-colors",
                  effectiveLang === item
                    ? "bg-card font-medium text-card-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item === "zh" ? "中文" : "英文"}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <p
        data-slot={effectiveLang === "zh" ? "figure-table-notes-zh" : "figure-table-notes-en"}
        className="text-xs/relaxed text-foreground"
      >
        <GlossaryRichText
          text={effectiveLang === "zh" ? (notes.notesZh ?? notes.notesOriginal) : notes.notesOriginal}
          terms={terms}
          onSelectTerm={onSelectTerm}
        />
      </p>
      {notes.abbreviations && notes.abbreviations.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {notes.abbreviations.map((abbr) => (
            <span
              key={abbr.abbr}
              data-slot="figure-table-abbr"
              className="inline-flex items-center gap-1 rounded-md border bg-card px-2 py-0.5 text-xs"
            >
              <strong>{abbr.abbr}</strong>
              <span className="text-muted-foreground">
                = {abbr.expansionZh ? `${abbr.expansionZh} (${abbr.expansionEn})` : abbr.expansionEn}
              </span>
            </span>
          ))}
        </div>
      ) : null}
    </section>
  )
}

export function StructuredTranslationSection({
  translation,
}: {
  translation: ResearchStructuredTranslation
}) {
  if (!translation.hasDenseText || translation.sections.length === 0) return null
  return (
    <section
      data-slot="figure-structured-translation"
      className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          图内密集英文结构化翻译
        </span>
        {translation.titleZh ? (
          <span className="truncate text-xs text-muted-foreground">{translation.titleZh}</span>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        {translation.sections.map((sec, idx) => {
          const hasZh = Boolean(sec.zhText.trim())
          return (
            <div key={`${sec.label}-${idx}`} className="rounded-lg border bg-card px-2.5 py-2 text-xs">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {sec.label} · {hasZh ? sec.zhText : sec.sourceText}
                  {!hasZh ? (
                    <span className="ml-1.5 rounded-full bg-warning/15 px-1.5 py-0.5 text-xs font-normal text-foreground">
                      待视觉翻译
                    </span>
                  ) : null}
                </span>
                {hasZh ? <span className="text-muted-foreground">{sec.sourceText}</span> : null}
              </div>
              {sec.children && sec.children.length > 0 ? (
                <ul className="mt-1.5 flex flex-col gap-1 border-l-2 border-border pl-2.5">
                  {sec.children.map((child, cIdx) => {
                    const childHasZh = Boolean(child.zhText.trim())
                    return (
                      <li key={`${child.label}-${cIdx}`} className="flex flex-wrap justify-between gap-2">
                        <span className="text-foreground">
                          {child.label}：{childHasZh ? child.zhText : child.sourceText}
                          {!childHasZh ? (
                            <span className="ml-1 rounded-full bg-warning/15 px-1.5 py-0.5 text-xs text-foreground">
                              待视觉翻译
                            </span>
                          ) : null}
                        </span>
                        {childHasZh ? <span className="text-muted-foreground">{child.sourceText}</span> : null}
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </div>
          )
        })}
      </div>
    </section>
  )
}

export function OcrImageStage({
  material,
  ocrBlocks,
  terms,
  selectedText,
  renderFallbackPreview,
  onSelectionTextChange,
  onSelectTerm,
  onLookupTerm,
  onSaveTerm,
}: {
  material: ResearchMaterial
  ocrBlocks: readonly ResearchOcrBlock[]
  terms: readonly ResearchGlossaryTerm[]
  selectedText: string
  renderFallbackPreview: (item: ResearchMaterial) => React.ReactNode
  onSelectionTextChange: (text: string) => void
  onSelectTerm: (term: ResearchGlossaryTerm) => void
  onLookupTerm: (rawTerm: string) => void
  onSaveTerm?: (rawTerm: string) => void
}) {
  const [boxSize, setBoxSize] = React.useState({ width: 640, height: 400 })
  const [showBoxes, setShowBoxes] = React.useState(false)
  const [copied, setCopied] = React.useState(false)
  const [interactionMode, setInteractionMode] = React.useState<OcrInteractionMode>("select")
  const [zoom, setZoom] = React.useState(1)
  const pan = React.useRef({ x: 0, y: 0 })
  const dragPanRef = React.useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)
  const wrapperRef = React.useRef<HTMLDivElement | null>(null)

  function moveImage(x: number, y: number) {
    pan.current = { x, y }
    if (wrapperRef.current) wrapperRef.current.style.translate = `${x}px ${y}px`
  }

  React.useEffect(() => {
    setZoom(1)
    moveImage(0, 0)
    setInteractionMode("select")
  }, [material.id])

  React.useEffect(() => {
    const el = wrapperRef.current
    if (!el || typeof ResizeObserver === "undefined") return
    const sync = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 10 && rect.height > 10) {
        setBoxSize({ width: rect.width, height: rect.height })
      }
    }
    sync()
    const obs = new ResizeObserver(sync)
    obs.observe(el)
    return () => obs.disconnect()
  }, [material.id, material.imageSrc])

  const captureSelection = () => {
    if (interactionMode !== "select") return
    if (typeof window === "undefined" || typeof window.getSelection !== "function") return
    const raw = window.getSelection()?.toString().replace(/\s+/g, " ").trim() ?? ""
    if (raw.length >= 1 && raw.length <= 96) {
      onSelectionTextChange(raw)
      setCopied(false)
    }
  }

  const handleCopy = async () => {
    if (!selectedText) return
    try {
      await navigator.clipboard?.writeText(selectedText)
      setCopied(true)
    } catch (_clipboardDenied) {
      void _clipboardDenied
    }
  }

  return (
    <div className="relative flex min-h-64 flex-1 flex-col overflow-hidden rounded-xl border bg-card">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-3 py-1.5 text-xs">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <ScanTextIcon className="size-3.5 text-primary" aria-hidden />
          {ocrBlocks.length > 0
            ? `已 OCR 识别 ${ocrBlocks.length} 处图面文字 · 支持划词查词与拖拽缩放`
            : "当前图表无图内文字框，可在右侧图注中划词或直接搜索词条"}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <div role="group" aria-label="划词与拖拽模式切换" data-slot="ocr-mode-toggle" className="inline-flex items-center rounded-full border bg-muted p-0.5">
            {([
              { key: "select", label: "划词" },
              { key: "pan", label: "拖拽" },
            ] as const).map((opt) => (
              <button
                key={opt.key}
                type="button"
                aria-pressed={interactionMode === opt.key}
                data-ocr-mode={opt.key}
                onClick={() => setInteractionMode(opt.key)}
                className={cn(
                  "cursor-pointer rounded-full px-2 py-0.5 text-xs transition-colors",
                  interactionMode === opt.key ? "bg-card font-medium text-card-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div data-slot="ocr-zoom-controls" className="inline-flex items-center gap-0.5 rounded-full border bg-card px-1 py-0.5">
            <button type="button" aria-label="缩小图片" onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))} className="cursor-pointer px-1.5 text-xs text-muted-foreground hover:text-foreground">-</button>
            <button type="button" aria-label="重置缩放" onClick={() => { setZoom(1); moveImage(0, 0) }} className="cursor-pointer px-1 font-mono text-xs text-foreground">{Math.round(zoom * 100)}%</button>
            <button type="button" aria-label="放大图片" onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))} className="cursor-pointer px-1.5 text-xs text-muted-foreground hover:text-foreground">+</button>
          </div>
          {ocrBlocks.length > 0 ? (
            <button
              type="button"
              aria-pressed={showBoxes}
              data-slot="figure-ocr-toggle-boxes"
              onClick={() => setShowBoxes((v) => !v)}
              className={cn(
                "cursor-pointer rounded-full border px-2 py-0.5 text-xs transition-colors",
                showBoxes
                  ? "border-primary bg-primary/15 font-medium text-foreground"
                  : "bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {showBoxes ? "隐藏识别框" : "显示识别框"}
            </button>
          ) : null}
        </div>
      </div>

      <OcrSelectionActionBar
        selectedText={selectedText}
        copied={copied}
        onCopy={() => void handleCopy()}
        onLookupBaidu={() => onLookupTerm(selectedText)}
        {...(onSaveTerm ? { onSaveTerm: () => onSaveTerm(selectedText) } : {})}
        onClear={() => {
          onSelectionTextChange("")
          window.getSelection?.()?.removeAllRanges()
        }}
      />

      <div
        className={cn("flex min-h-0 flex-1 items-center justify-center overflow-auto p-4", interactionMode === "pan" && "cursor-grab")}
        onPointerDown={(e) => {
          if (interactionMode !== "pan") return
          e.currentTarget.setPointerCapture(e.pointerId)
          dragPanRef.current = { startX: e.clientX, startY: e.clientY, origX: pan.current.x, origY: pan.current.y }
        }}
        onPointerMove={(e) => {
          const drag = dragPanRef.current
          if (!drag || interactionMode !== "pan") return
          moveImage(drag.origX + e.clientX - drag.startX, drag.origY + e.clientY - drag.startY)
        }}
        onLostPointerCapture={() => {
          dragPanRef.current = null
        }}
      >
        <div
          ref={wrapperRef}
          data-slot="figure-ocr-stage"
          onMouseUp={captureSelection}
          style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
          className={cn(
            "relative",
            interactionMode === "select" ? "select-text" : "select-none",
            material.imageSrc ? "inline-block max-w-full" : "w-full max-w-xl"
          )}
        >
          {material.imageSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={material.imageSrc}
              alt={material.title}
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget
                if (el.clientWidth > 10 && el.clientHeight > 10) {
                  setBoxSize({ width: el.clientWidth, height: el.clientHeight })
                }
              }}
              className="block max-h-[66vh] max-w-full rounded-lg object-contain select-none pointer-events-none"
            />
          ) : (
            <div className="h-64 w-full select-none pointer-events-none">
              {renderFallbackPreview(material)}
            </div>
          )}

          <OcrSelectableOverlay
            ocrBlocks={ocrBlocks}
            terms={terms}
            interactionMode={interactionMode}
            showBoxes={showBoxes}
            boxSize={boxSize}
            onSelectTerm={onSelectTerm}
            onSelectBlockText={(txt) => {
              onSelectionTextChange(txt)
              setCopied(false)
            }}
          />
        </div>
      </div>

      {!material.imageSrc && ocrBlocks.length > 0 ? (
        <OcrAccessibleFallback
          ocrBlocks={ocrBlocks}
          onSelectBlock={(txt) => {
            onSelectionTextChange(txt)
            setCopied(false)
          }}
        />
      ) : null}
    </div>
  )
}

export function GlossaryAndQaSection({
  terms,
  qaInsights,
  qaMessages,
  onSelectTerm,
  onLookupTerm,
  onSendQuestion,
  onDistillQa,
}: {
  terms: readonly ResearchGlossaryTerm[]
  qaInsights: readonly ResearchQaInsight[]
  qaMessages: readonly { role: "user" | "assistant"; content: string }[]
  onSelectTerm: (term: ResearchGlossaryTerm) => void
  onLookupTerm: (rawTerm: string) => void
  onSendQuestion: (question: string) => void
  onDistillQa: () => void
}) {
  const [termQuery, setTermQuery] = React.useState("")
  const [question, setQuestion] = React.useState("")
  return (
    <div className="flex flex-col gap-3">
      <section data-slot="figure-glossary-section" className="flex flex-col gap-2 rounded-xl border bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">03 · 专业词条库（{terms.length}）</span>
          <div className="flex items-center gap-1">
            <input
              type="search"
              value={termQuery}
              onChange={(e) => setTermQuery(e.target.value)}
              placeholder="搜词条或跳百度…"
              aria-label="直接搜索专业词条"
              data-slot="figure-glossary-search-input"
              className="h-7 w-32 rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            />
            <Button
              type="button"
              variant="outline"
              size="xs"
              data-slot="figure-glossary-search-btn"
              onClick={() => {
                if (termQuery.trim()) {
                  onLookupTerm(termQuery.trim())
                  setTermQuery("")
                }
              }}
            >
              <SearchIcon aria-hidden />
              查词
            </Button>
          </div>
        </div>
        {terms.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {terms.map((t) => (
              <button
                key={t.termKey}
                type="button"
                data-slot="figure-glossary-chip"
                data-term-key={t.termKey}
                onClick={() => onSelectTerm(t)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border bg-muted/60 px-2 py-1 text-xs hover:bg-accent"
              >
                <span className="font-medium">{t.canonicalTerm}</span>
                <span className="text-muted-foreground">· {t.zhShortTitle}</span>
              </button>
            ))}
          </div>
        ) : null}
      </section>

      <section data-slot="figure-qa-section" className="flex flex-col gap-2 rounded-xl border bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">04 · 看图对话与结论沉淀</span>
          {qaMessages.length >= 2 ? (
            <Button type="button" variant="secondary" size="xs" data-slot="figure-qa-distill" onClick={onDistillQa}>
              <SparklesIcon aria-hidden />
              沉淀到详细内容
            </Button>
          ) : null}
        </div>
        {qaInsights.length > 0 ? (
          <ul data-slot="figure-qa-insights" className="flex flex-col gap-1.5 rounded-lg bg-success/10 p-2.5 text-xs">
            {qaInsights.map((ins) => (
              <li key={ins.id} className="list-none">
                <strong className="text-foreground">已沉淀（{ins.questionSummary}）：</strong>
                <span className="text-foreground">{ins.distilledZh}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {qaMessages.map((msg, idx) => (
          <div
            key={`qa-${idx}`}
            data-slot="figure-qa-message"
            data-role={msg.role}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-xs/relaxed",
              msg.role === "user" ? "bg-primary/10 text-foreground" : "bg-muted text-foreground"
            )}
          >
            {msg.content}
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="看不懂的细节直接问，回答可一键沉淀…"
            aria-label="对当前图表提问"
            data-slot="figure-qa-input"
            className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          />
          <Button
            type="button"
            variant="default"
            size="sm"
            data-slot="figure-qa-send"
            onClick={() => {
              if (question.trim()) {
                onSendQuestion(question.trim())
                setQuestion("")
              }
            }}
          >
            <SendIcon aria-hidden />
            提问
          </Button>
        </div>
      </section>
    </div>
  )
}
