"use client"

import * as React from "react"
import { BookmarkIcon, ChevronLeftIcon, ChevronRightIcon, PresentationIcon, RefreshCwIcon, SparklesIcon, TagIcon, XIcon } from "lucide-react"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { TagAssignModal } from "./figure-tag-modal"
import {
  baiduBaikeUrl,
  buildCompareAiPrompt,
  buildFallbackGlossaryTerm,
  FIGURE_TAXONOMY_OPTIONS,
  inferMaterialTaxonomy,
  paperTypeLabel,
} from "./figure-library-helpers"
import {
  GlossaryAndQaSection,
  GlossaryCardPopover,
  GlossaryRichText,
  OcrImageStage,
  StructuredTranslationSection,
  TableNotesSection,
} from "./figure-lightbox-sections"
import type {
  ResearchFigureTaxonomy,
  ResearchGlossaryTerm,
  ResearchMaterial,
  ResearchQaInsight,
} from "./research-types"

export function ResearchFigureLightbox({
  material,
  allMaterials,
  glossaryTerms,
  activeTopicTitle,
  activeTopicId,
  renderPreview,
  onSelectMaterial,
  onClose,
  onOpenOrigin,
  onUpdateMaterial,
  onReEnrichMaterial,
  onResolveGlossaryTerm,
  onAskMaterialQuestion,
  onDistillMaterialQa,
  onAttachToPpt,
  onImitate,
}: {
  material: ResearchMaterial
  allMaterials: readonly ResearchMaterial[]
  glossaryTerms: readonly ResearchGlossaryTerm[]
  activeTopicTitle?: string
  activeTopicId?: string
  renderPreview: (item: ResearchMaterial) => React.ReactNode
  onSelectMaterial: (item: ResearchMaterial) => void
  onClose: () => void
  onOpenOrigin: (materialId: string) => void
  onUpdateMaterial?: (materialId: string, patch: Partial<ResearchMaterial> & { topicId?: string }) => void
  onReEnrichMaterial?: (materialId: string) => Promise<ResearchMaterial | void> | void
  onResolveGlossaryTerm?: (
    term: string,
    materialId?: string
  ) => Promise<ResearchGlossaryTerm | undefined> | ResearchGlossaryTerm | undefined
  onAskMaterialQuestion?: (materialId: string, question: string) => Promise<string> | string
  onDistillMaterialQa?: (
    materialId: string,
    payload: { requestKey: string; questionSummary: string; distilledZh: string }
  ) => Promise<void> | void
  onAttachToPpt?: (materialId: string, manualTags: string[]) => void
  onImitate?: (materialId: string) => void
}) {
  const [captionLang, setCaptionLang] = React.useState<"zh" | "en">("zh")
  const [activeTerm, setActiveTerm] = React.useState<ResearchGlossaryTerm | null>(null)
  const [extraTerms, setExtraTerms] = React.useState<ResearchGlossaryTerm[]>([])
  const [tagDraft, setTagDraft] = React.useState("")
  const [selectedText, setSelectedText] = React.useState("")
  const [qaMessages, setQaMessages] = React.useState<{ role: "user" | "assistant"; content: string }[]>([])
  const [reEnriching, setReEnriching] = React.useState(false)
  const [tagModalMode, setTagModalMode] = React.useState<"favorite" | "ppt" | null>(null)

  const distilledKeysRef = React.useRef<Set<string>>(new Set())
  const pendingQaRef = React.useRef<{ materialId: string; turns: { question: string; answer: string }[]; existing: readonly ResearchQaInsight[] }>({
    materialId: material.id,
    turns: [],
    existing: material.qaInsights ?? [],
  })
  const distillCbRef = React.useRef(onDistillMaterialQa)
  const updateCbRef = React.useRef(onUpdateMaterial)
  distillCbRef.current = onDistillMaterialQa
  updateCbRef.current = onUpdateMaterial

  const flushPendingDistill = React.useCallback(() => {
    const { materialId, turns, existing } = pendingQaRef.current
    if (turns.length === 0) return
    const freshInsights: ResearchQaInsight[] = []
    for (const turn of turns) {
      const requestKey = `qa-distill:${materialId}:${turn.question.trim().slice(0, 48)}:${turn.answer.trim().slice(0, 32)}`
      if (distilledKeysRef.current.has(requestKey)) continue
      distilledKeysRef.current.add(requestKey)
      const questionSummary = turn.question.slice(0, 24)
      const distilledZh = turn.answer
      if (distillCbRef.current) {
        void Promise.resolve(distillCbRef.current(materialId, { requestKey, questionSummary, distilledZh })).catch(() => undefined)
      } else {
        freshInsights.push({
          id: `qa-${Date.now()}-${freshInsights.length}`,
          questionSummary,
          distilledZh,
        })
      }
    }
    pendingQaRef.current.turns = []
    if (!distillCbRef.current && freshInsights.length > 0) {
      updateCbRef.current?.(materialId, { qaInsights: [...existing, ...freshInsights] })
    }
  }, [])

  React.useEffect(() => {
    if (pendingQaRef.current.materialId !== material.id) {
      flushPendingDistill()
    }
    pendingQaRef.current = {
      materialId: material.id,
      turns: [],
      existing: material.qaInsights ?? [],
    }
    setCaptionLang("zh")
    setActiveTerm(null)
    setSelectedText("")
    setQaMessages([])
    setTagModalMode(null)
  }, [material.id, flushPendingDistill])

  React.useEffect(() => {
    pendingQaRef.current.existing = material.qaInsights ?? []
  }, [material.qaInsights])

  React.useEffect(() => () => {
    flushPendingDistill()
  }, [flushPendingDistill])

  const mergedTerms = React.useMemo(() => {
    const map = new Map<string, ResearchGlossaryTerm>()
    for (const item of [...extraTerms, ...glossaryTerms]) map.set(item.termKey, item)
    return [...map.values()]
  }, [extraTerms, glossaryTerms])

  const hasZh = Boolean(material.captionZh?.trim())
  const hasEn = Boolean(material.caption.trim())
  const effectiveLang = captionLang === "zh" && !hasZh && hasEn ? "en" : captionLang
  const idx = allMaterials.findIndex((m) => m.id === material.id)
  const prevItem = idx > 0 ? allMaterials[idx - 1] : undefined
  const nextItem = idx >= 0 && idx < allMaterials.length - 1 ? allMaterials[idx + 1] : undefined
  const tags = material.manualTags ?? []
  const taxonomy = inferMaterialTaxonomy(material)
  const metrics = material.deepExplanation?.metricDirections ?? []
  const qaInsights = material.qaInsights ?? []

  const handleLookupTerm = async (rawTerm: string, openBaidu = true) => {
    const clean = rawTerm.trim()
    if (!clean) return
    const existing = mergedTerms.find(
      (t) => t.canonicalTerm.toLowerCase() === clean.toLowerCase() || t.termKey === clean.toLowerCase()
    )
    if (existing) {
      setActiveTerm(existing)
      return
    }
    if (openBaidu && typeof window !== "undefined" && typeof window.open === "function") {
      try {
        window.open(baiduBaikeUrl(clean), "_blank", "noopener,noreferrer")
      } catch (_popupBlocked) {
        void _popupBlocked
      }
    }
    const resolved = (await onResolveGlossaryTerm?.(clean, material.id)) ?? buildFallbackGlossaryTerm(clean, material)
    setExtraTerms((prev) => [resolved, ...prev.filter((x) => x.termKey !== resolved.termKey)])
    setActiveTerm(resolved)
  }

  const handleAddTag = (raw: string) => {
    const clean = raw.trim()
    if (!clean || tags.includes(clean)) return
    onUpdateMaterial?.(material.id, { manualTags: [...tags, clean] })
    setTagDraft("")
  }

  const handleSendQuestion = async (question: string) => {
    setQaMessages((prev) => [...prev, { role: "user", content: question }])
    const reply =
      (await onAskMaterialQuestion?.(material.id, question)) ??
      `结合多模态图面与《${material.paperTitle ?? material.title}》上下文：${material.deepExplanation?.summaryZh ?? (material.captionZh ?? material.caption)}`
    pendingQaRef.current.turns.push({ question, answer: reply })
    setQaMessages((prev) => [...prev, { role: "assistant", content: reply }])
  }

  const handleDistillQa = () => {
    if (pendingQaRef.current.turns.length === 0) {
      const lastUser = [...qaMessages].reverse().find((m) => m.role === "user")
      const lastAssistant = [...qaMessages].reverse().find((m) => m.role === "assistant")
      if (!lastUser || !lastAssistant) return
      pendingQaRef.current.turns.push({ question: lastUser.content, answer: lastAssistant.content })
    }
    flushPendingDistill()
  }

  const handleReEnrich = async () => {
    if (!onReEnrichMaterial || reEnriching) return
    setReEnriching(true)
    try {
      await onReEnrichMaterial(material.id)
    } finally {
      setReEnriching(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={material.summaryTagZh ?? material.title}
      data-slot="figure-lightbox"
      data-material-id={material.id}
      className="absolute inset-0 z-20 flex flex-col bg-background/95 backdrop-blur-xs"
    >
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 whitespace-nowrap rounded-sm bg-secondary px-1.5 py-0.5 text-xs font-medium text-secondary-foreground">
            {paperTypeLabel(material.paperType)}
          </span>
          <h3 className="truncate text-sm font-semibold">{material.summaryTagZh ?? material.title}</h3>
          {material.paperTitle ? (
            <span className="hidden truncate text-xs text-muted-foreground @lg/library:inline">
              {material.paperTitle}{material.page !== undefined ? ` · P.${material.page}` : ""}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onReEnrichMaterial ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={reEnriching}
              data-slot="figure-re-enrich"
              onClick={() => void handleReEnrich()}
            >
              <RefreshCwIcon className={cn(reEnriching && "animate-spin")} aria-hidden />
              重新多模态解析
            </Button>
          ) : null}
          {onImitate ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              data-slot="figure-derive-new"
              onClick={() => {
                flushPendingDistill()
                onClose()
                onImitate(material.id)
              }}
            >
              <SparklesIcon aria-hidden />
              参考构图开新图
            </Button>
          ) : null}
          <Button
            type="button"
            variant={material.starred ? "default" : "outline"}
            size="xs"
            data-slot="figure-fav-topic"
            onClick={() => setTagModalMode("favorite")}
          >
            <BookmarkIcon aria-hidden />
            {material.starred ? "已收藏至课题" : "收藏给当前课题"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            data-slot="figure-add-ppt"
            onClick={() => setTagModalMode("ppt")}
          >
            <PresentationIcon aria-hidden />
            添加到 PPT
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="上一幅" disabled={!prevItem} onClick={() => prevItem && onSelectMaterial(prevItem)}>
            <ChevronLeftIcon aria-hidden />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="下一幅" disabled={!nextItem} onClick={() => nextItem && onSelectMaterial(nextItem)}>
            <ChevronRightIcon aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="关闭图表详情"
            data-slot="figure-lightbox-close"
            onClick={() => {
              flushPendingDistill()
              onClose()
            }}
          >
            <XIcon aria-hidden />
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto @xl/library:grid-cols-[minmax(0,1.15fr)_minmax(20rem,1fr)]">
        <div className="flex min-h-0 flex-col gap-3 border-b p-4 @xl/library:border-r @xl/library:border-b-0">
          <OcrImageStage
            material={material}
            ocrBlocks={material.ocrBlocks ?? []}
            terms={mergedTerms}
            selectedText={selectedText}
            renderFallbackPreview={renderPreview}
            onSelectionTextChange={setSelectedText}
            onSelectTerm={setActiveTerm}
            onLookupTerm={(raw) => void handleLookupTerm(raw, true)}
            onSaveTerm={(raw) => void handleLookupTerm(raw, false)}
          />
        </div>

        <div
          className="flex min-h-0 flex-col gap-3 overflow-y-auto p-4"
          onMouseUp={() => {
            if (typeof window === "undefined" || typeof window.getSelection !== "function") return
            const raw = window.getSelection()?.toString().replace(/\s+/g, " ").trim() ?? ""
            if (raw.length >= 2 && raw.length <= 96) setSelectedText(raw)
          }}
        >
          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border bg-card p-2.5 text-xs">
            <TagIcon className="size-3.5 text-muted-foreground" aria-hidden />
            <select
              aria-label="图表细分类型"
              data-slot="figure-taxonomy-select"
              value={taxonomy}
              onChange={(e) => onUpdateMaterial?.(material.id, { figureTaxonomy: e.target.value as ResearchFigureTaxonomy })}
              className="h-7 rounded-md border bg-background px-2 text-xs outline-none"
            >
              {FIGURE_TAXONOMY_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>{opt.label}</option>
              ))}
            </select>
            {tags.map((t) => (
              <span key={t} data-slot="figure-manual-tag" className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-xs">
                {t}
                <button type="button" aria-label={`移除标签 ${t}`} onClick={() => onUpdateMaterial?.(material.id, { manualTags: tags.filter((x) => x !== t) })} className="cursor-pointer">×</button>
              </span>
            ))}
            <input
              type="text"
              value={tagDraft}
              onChange={(e) => setTagDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleAddTag(tagDraft) }}
              placeholder="+ 自定义标签"
              aria-label="添加自定义标签"
              data-slot="figure-tag-input"
              className="h-7 w-24 rounded-md border bg-background px-2 text-xs outline-none"
            />
            <Button type="button" variant="ghost" size="xs" data-slot="figure-tag-add" onClick={() => handleAddTag(tagDraft)}>打标</Button>
          </div>

          {activeTerm ? (
            <div className="sticky top-0 z-10">
              <GlossaryCardPopover term={activeTerm} onClose={() => setActiveTerm(null)} />
            </div>
          ) : null}

          <section data-slot="figure-caption-section" className="flex flex-col gap-2 rounded-xl border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">01 · 图注 / 表注</span>
              <div role="group" aria-label="图注语言切换" data-slot="figure-caption-toggle" className="inline-flex items-center rounded-full border bg-muted p-0.5">
                {(["zh", "en"] as const).map((langKey) => (
                  <button
                    key={langKey}
                    type="button"
                    aria-pressed={effectiveLang === langKey}
                    data-caption-lang-btn={langKey}
                    onClick={() => setCaptionLang(langKey)}
                    className={cn(
                      "cursor-pointer rounded-full px-2.5 py-0.5 text-xs transition-colors",
                      effectiveLang === langKey ? "bg-card font-medium text-card-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {langKey === "zh" ? "中文" : "英文"}
                  </button>
                ))}
              </div>
            </div>
            <p data-slot={effectiveLang === "zh" ? "figure-caption-zh" : "figure-caption-en"} className="text-xs/relaxed text-foreground">
              <GlossaryRichText
                text={effectiveLang === "zh" ? (material.captionZh ?? material.caption) : material.caption}
                terms={mergedTerms}
                onSelectTerm={setActiveTerm}
              />
            </p>
            <div>
              <Button type="button" variant="outline" size="xs" onClick={() => onOpenOrigin(material.id)}>跳回原论文页</Button>
            </div>
          </section>

          {material.structuredTranslation ? <StructuredTranslationSection translation={material.structuredTranslation} /> : null}
          {material.tableNotes ? <TableNotesSection notes={material.tableNotes} terms={mergedTerms} onSelectTerm={setActiveTerm} /> : null}

          <section data-slot="figure-deep-explanation" className="flex flex-col gap-2 rounded-xl border bg-card p-3">
            <span className="text-xs font-semibold">02 · 多模态看图解释与指标方向</span>
            <p className="text-xs/relaxed text-foreground">
              {material.deepExplanation?.summaryZh ?? "结合图面视觉结构与原论文上下文生成的中文深度解读。"}
            </p>
            {material.deepExplanation?.keyTakeaways && material.deepExplanation.keyTakeaways.length > 0 ? (
              <ul className="flex flex-col gap-1 pl-3 text-xs text-muted-foreground">
                {material.deepExplanation.keyTakeaways.map((pt, i) => <li key={`pt-${i}`} className="list-disc">{pt}</li>)}
              </ul>
            ) : null}
            {metrics.length > 0 ? (
              <div data-slot="figure-metric-directions" className="flex flex-wrap gap-1.5">
                {metrics.map((m, i) => (
                  <span
                    key={`${m.metric}-${i}`}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                      m.direction === "higher_better" ? "bg-success/15 text-foreground" : m.direction === "lower_better" ? "bg-info/15 text-foreground" : "bg-secondary text-secondary-foreground"
                    )}
                  >
                    <span>{m.metric} {m.symbol}</span>
                    {m.noteZh ? <span className="text-muted-foreground">· {m.noteZh}</span> : null}
                  </span>
                ))}
              </div>
            ) : null}
          </section>

          <GlossaryAndQaSection
            terms={mergedTerms}
            qaInsights={qaInsights}
            qaMessages={qaMessages}
            onSelectTerm={setActiveTerm}
            onLookupTerm={(t) => void handleLookupTerm(t, true)}
            onSendQuestion={(q) => void handleSendQuestion(q)}
            onDistillQa={handleDistillQa}
          />
        </div>
      </div>

      <TagAssignModal
        open={tagModalMode !== null}
        mode={tagModalMode ?? "favorite"}
        material={material}
        {...(activeTopicTitle ? { topicTitle: activeTopicTitle } : {})}
        onClose={() => setTagModalMode(null)}
        onConfirm={(nextTags) => {
          if (tagModalMode === "favorite") {
            onUpdateMaterial?.(material.id, {
              starred: true,
              manualTags: nextTags,
              ...(activeTopicId ? { topicId: activeTopicId } : {}),
            })
          } else if (tagModalMode === "ppt") {
            onUpdateMaterial?.(material.id, { manualTags: nextTags })
            onAttachToPpt?.(material.id, nextTags)
          }
          setTagModalMode(null)
        }}
      />
    </div>
  )
}

export function ResearchFigureCompareView({
  selected,
  renderPreview,
  onRemove,
  onCompareWithAi,
}: {
  selected: readonly ResearchMaterial[]
  renderPreview: (item: ResearchMaterial) => React.ReactNode
  onRemove: (materialId: string) => void
  onCompareWithAi?: (materials: ResearchMaterial[], prompt: string) => void
}) {
  const [captionLang, setCaptionLang] = React.useState<"zh" | "en">("zh")
  return (
    <div data-slot="figure-compare-view" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2">
        <span className="text-xs font-medium">已选 {selected.length} 幅图表横向对比（支持 2–4 幅）</span>
        <div className="flex items-center gap-2">
          <div role="group" aria-label="对比图注语言" className="inline-flex rounded-full border bg-muted p-0.5">
            {(["zh", "en"] as const).map((k) => (
              <button key={k} type="button" aria-pressed={captionLang === k} data-compare-lang-btn={k} onClick={() => setCaptionLang(k)} className={cn("cursor-pointer rounded-full px-2 py-0.5 text-xs", captionLang === k ? "bg-card font-medium shadow-2xs" : "text-muted-foreground")}>
                {k === "zh" ? "中文" : "英文"}
              </button>
            ))}
          </div>
          {selected.length >= 2 && onCompareWithAi ? (
            <Button type="button" variant="default" size="xs" data-slot="figure-compare-ai" onClick={() => onCompareWithAi([...selected], buildCompareAiPrompt(selected))}>
              <SparklesIcon aria-hidden />
              对比找研究空白
            </Button>
          ) : null}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 @md/library:grid-cols-2">
        {selected.map((item) => (
          <article key={item.id} data-slot="figure-compare-card" className="flex flex-col gap-2 rounded-2xl border bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <strong className="truncate text-sm">{item.summaryTagZh ?? item.title}</strong>
              <Button type="button" variant="ghost" size="xs" onClick={() => onRemove(item.id)}>移出</Button>
            </div>
            <div className="flex h-36 items-center justify-center overflow-hidden rounded-xl bg-muted/40 p-2">{renderPreview(item)}</div>
            <p className="text-xs/relaxed text-muted-foreground">
              {captionLang === "zh" ? (item.captionZh ?? item.caption) : item.caption}
            </p>
            {item.deepExplanation?.summaryZh ? <p className="text-xs/relaxed text-foreground">{item.deepExplanation.summaryZh}</p> : null}
          </article>
        ))}
      </div>
    </div>
  )
}
