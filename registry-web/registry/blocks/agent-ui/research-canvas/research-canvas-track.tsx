"use client"

import * as React from "react"
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  GitBranchIcon,
  LayersIcon,
  MessageSquarePlusIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { CanvasVersionPill } from "@/registry/ui/canvas-version-pill"

import type {
  ResearchArtifactNodeData,
  ResearchQuestionNodeData,
} from "./research-canvas-types"

interface TrackConnector {
  id: string
  path: string
  dashed: boolean
}

export interface ResearchCanvasTrackProps {
  /** 当前下钻查看演进轨道的科学问题 */
  question: ResearchQuestionNodeData
  /** 全量科学问题（用于定位上下游问题） */
  allQuestions: ResearchQuestionNodeData[]
  /** 全量独立协作支撑/产物节点（用于证据依据与右翼关联产出） */
  allArtifacts: ResearchArtifactNodeData[]
  onBackToMacro: () => void
  onSelectQuestion: (questionId: string) => void
  onOpenArtifact: (artifact: ResearchArtifactNodeData) => void
  onStartEphemeralChat: (nodeIds: string[]) => void
  className?: string
}

function artifactKindLabel(kind: ResearchArtifactNodeData["kind"]): string {
  switch (kind) {
    case "survey":
      return "文献调研"
    case "experiment":
      return "实验结论"
    case "hypothesis":
      return "灵感假设"
    case "deliverable":
      return "产出"
    default: {
      const unreachable: never = kind
      return unreachable
    }
  }
}

/**
 * 科学问题纵向版本演进轨道（ResearchCanvasTrack）。
 * 三栏结构（窄容器自动垂直堆叠）：
 * - 左翼 (~21%)：上游问题与由来；
 * - 中央主轨道 (~57%，≥50% 视口宽度)：自上而下的版本演进（历史版本为虚线可展开胶囊，当前版本为实心卡片）；
 * - 右翼 (~22%)：从不同版本派生出的下游问题与关联产出 Object；
 * 实时计算跨栏 SVG 贝塞尔连线，直连上游 → v1 及各版本 → 对应下游分支。
 */
function ResearchCanvasTrack({
  question,
  allQuestions,
  allArtifacts,
  onBackToMacro,
  onSelectQuestion,
  onOpenArtifact,
  onStartEphemeralChat,
  className,
}: ResearchCanvasTrackProps) {
  const containerRef = React.useRef<HTMLDivElement>(null)
  const [connectors, setConnectors] = React.useState<TrackConnector[]>([])
  const [expandedVersions, setExpandedVersions] = React.useState<
    Record<string, boolean>
  >({})

  const artifactById = React.useMemo(
    () => new Map(allArtifacts.map((item) => [item.id, item])),
    [allArtifacts]
  )
  const questionById = React.useMemo(
    () => new Map(allQuestions.map((item) => [item.id, item])),
    [allQuestions]
  )

  const upstreamQuestions = React.useMemo(
    () =>
      question.upstreamQuestionIds
        .map((id) => questionById.get(id))
        .filter((item): item is ResearchQuestionNodeData => item !== undefined),
    [question.upstreamQuestionIds, questionById]
  )

  const downstreamQuestions = React.useMemo(
    () =>
      allQuestions.filter((item) =>
        item.upstreamQuestionIds.includes(question.id)
      ),
    [allQuestions, question.id]
  )

  const linkedDeliverables = React.useMemo(
    () =>
      allArtifacts.filter(
        (item) =>
          item.kind === "deliverable" && item.questionIds.includes(question.id)
      ),
    [allArtifacts, question.id]
  )

  const recomputeConnectors = React.useCallback(() => {
    const root = containerRef.current
    if (!root) return
    const rootRect = root.getBoundingClientRect()
    // 窄容器堆叠态不画跨栏横线
    if (rootRect.width < 760) {
      setConnectors([])
      return
    }

    const nextLines: TrackConnector[] = []
    const getBox = (selector: string) => {
      const el = root.querySelector<HTMLElement>(selector)
      if (!el) return null
      const rect = el.getBoundingClientRect()
      return {
        left: rect.left - rootRect.left,
        right: rect.right - rootRect.left,
        midY: rect.top - rootRect.top + rect.height / 2,
      }
    }

    const firstVersion = question.versions[0]
    if (firstVersion) {
      const v1Box = getBox(`[data-track-version="${firstVersion.id}"]`)
      if (v1Box) {
        for (const up of upstreamQuestions) {
          const upBox = getBox(`[data-track-upstream="${up.id}"]`)
          if (!upBox) continue
          const cX = (upBox.right + v1Box.left) / 2
          nextLines.push({
            id: `up-${up.id}-${firstVersion.id}`,
            path: `M ${upBox.right} ${upBox.midY} C ${cX} ${upBox.midY}, ${cX} ${v1Box.midY}, ${v1Box.left} ${v1Box.midY}`,
            dashed: false,
          })
        }
      }
    }

    for (const version of question.versions) {
      const vBox = getBox(`[data-track-version="${version.id}"]`)
      if (!vBox) continue
      for (const spawnedId of version.spawnedIds) {
        const rightBox = getBox(`[data-track-right="${spawnedId}"]`)
        if (!rightBox) continue
        const cX = (vBox.right + rightBox.left) / 2
        const isDeliverable = artifactById.get(spawnedId)?.kind === "deliverable"
        nextLines.push({
          id: `down-${version.id}-${spawnedId}`,
          path: `M ${vBox.right} ${vBox.midY} C ${cX} ${vBox.midY}, ${cX} ${rightBox.midY}, ${rightBox.left} ${rightBox.midY}`,
          dashed: isDeliverable,
        })
      }
    }

    setConnectors(nextLines)
  }, [question.versions, upstreamQuestions, artifactById])

  React.useLayoutEffect(() => {
    recomputeConnectors()
  }, [recomputeConnectors, expandedVersions, question.id])

  React.useEffect(() => {
    const root = containerRef.current
    if (!root) return
    const observer = new ResizeObserver(() => recomputeConnectors())
    observer.observe(root)
    return () => observer.disconnect()
  }, [recomputeConnectors])

  return (
    <div
      data-slot="research-canvas-track"
      className={cn(
        "@container/track relative flex size-full min-h-0 flex-col bg-background text-foreground",
        className
      )}
    >
      {/* 轨道顶条：返回宏观画布 + 当前问题与操作 */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-card/70 px-4 py-2.5 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={onBackToMacro}
          >
            <ArrowLeftIcon aria-hidden="true" />
            返回全局画布
          </Button>
          <span aria-hidden="true" className="text-border">
            /
          </span>
          <span className="inline-flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded-md bg-secondary px-1.5 py-0.5 font-mono text-xs font-medium text-secondary-foreground tabular-nums">
              演进轨道 · {question.versions.length} 版
            </span>
            <h2 className="min-w-0 truncate text-sm font-semibold text-foreground">
              {question.title}
            </h2>
          </span>
        </div>

        <Button
          type="button"
          variant="default"
          size="xs"
          onClick={() => onStartEphemeralChat([question.id])}
        >
          <MessageSquarePlusIcon aria-hidden="true" />
          围绕此问题迭代新版本
        </Button>
      </header>

      {/* 三栏滚动轨道区 */}
      <div
        ref={containerRef}
        onScroll={recomputeConnectors}
        className="relative min-h-0 flex-1 overflow-y-auto p-5"
      >
        {/* 跨栏 SVG 贝塞尔连线层 */}
        {connectors.length > 0 ? (
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full overflow-visible"
          >
            {connectors.map((line) => (
              <path
                key={line.id}
                d={line.path}
                fill="none"
                strokeWidth={1.5}
                strokeDasharray={line.dashed ? "5 4" : undefined}
                className="stroke-muted-foreground/55"
              />
            ))}
          </svg>
        ) : null}

        <div className="relative z-10 grid grid-cols-1 items-start gap-6 @3xl/track:grid-cols-[minmax(0,21fr)_minmax(0,57fr)_minmax(0,22fr)]">
          {/* 左翼：上游问题与由来 */}
          <section
            aria-label="上游问题与由来"
            className="flex min-w-0 flex-col gap-3"
          >
            <h3 className="text-xs font-semibold text-muted-foreground">
              上游问题与由来
            </h3>
            {upstreamQuestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/25 p-3 text-xs leading-relaxed text-muted-foreground">
                该问题为当前课题的源头问题，直接由冷启动对话建立。
              </div>
            ) : (
              upstreamQuestions.map((up) => {
                const latest = up.versions[up.versions.length - 1]
                return (
                  <button
                    key={up.id}
                    type="button"
                    data-track-upstream={up.id}
                    onClick={() => onSelectQuestion(up.id)}
                    className="group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-border bg-card p-3 text-left shadow-2xs outline-none transition-colors hover:border-ring/60 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                  >
                    <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono font-medium text-secondary-foreground tabular-nums">
                        {latest?.version ?? "v1"}
                      </span>
                      <ArrowUpRightIcon
                        aria-hidden="true"
                        className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                      />
                    </span>
                    <span className="line-clamp-3 text-xs leading-snug font-semibold text-foreground">
                      {up.title}
                    </span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">
                      {up.progressSummary}
                    </span>
                  </button>
                )
              })
            )}
          </section>

          {/* 中央主轨道（≥55% 宽度）：自上而下树状版本演进 */}
          <section
            aria-label="问题版本演进轨道"
            data-slot="research-canvas-track-center"
            className="flex min-w-0 flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-muted-foreground">
                认知演进主轨道（自上而下 · 历史版本默认虚线折叠）
              </h3>
              <span className="text-xs text-muted-foreground tabular-nums">
                共 {question.versions.length} 个版本
              </span>
            </div>

            <div className="relative flex flex-col gap-3 pl-5">
              {/* 纵向主轨道引导线 */}
              <span
                aria-hidden="true"
                className="absolute top-3 bottom-3 left-2 w-px bg-border"
              />

              {question.versions.map((version, index) => {
                const isLatest = index === question.versions.length - 1
                const isExpanded = expandedVersions[version.id] ?? isLatest
                const evidences = version.evidenceIds
                  .map((id) => artifactById.get(id))
                  .filter(
                    (item): item is ResearchArtifactNodeData =>
                      item !== undefined
                  )
                  .map((item) => ({
                    id: item.id,
                    title: item.title,
                    kindLabel: artifactKindLabel(item.kind),
                  }))

                const branches = version.spawnedIds
                  .map((id) => {
                    const q = questionById.get(id)
                    if (q) return { id: q.id, label: `下游：${q.title.slice(0, 14)}…` }
                    const art = artifactById.get(id)
                    if (art) return { id: art.id, label: `产出：${art.title.slice(0, 14)}…` }
                    return undefined
                  })
                  .filter(
                    (item): item is { id: string; label: string } =>
                      item !== undefined
                  )

                return (
                  <div
                    key={version.id}
                    data-track-version={version.id}
                    className="relative"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-4 -left-4 size-2.5 rounded-full border-2 border-background",
                        isLatest ? "bg-primary" : "bg-muted-foreground/60"
                      )}
                    />
                    <CanvasVersionPill
                      version={version.version}
                      timestampLabel={version.timestampLabel}
                      statement={version.statement}
                      evolutionReason={version.evolutionReason}
                      current={isLatest}
                      expanded={isExpanded}
                      onExpandedChange={(next) =>
                        setExpandedVersions((prev) => ({
                          ...prev,
                          [version.id]: next,
                        }))
                      }
                      what={version.what}
                      why={version.why}
                      howToVerify={version.howToVerify}
                      evidences={evidences}
                      branches={branches}
                      onSelectBranch={(targetId) => {
                        if (questionById.has(targetId)) {
                          onSelectQuestion(targetId)
                          return
                        }
                        const art = artifactById.get(targetId)
                        if (art) onOpenArtifact(art)
                      }}
                      onSelectEvidence={(evidenceId) => {
                        const art = artifactById.get(evidenceId)
                        if (art) onOpenArtifact(art)
                      }}
                    />
                  </div>
                )
              })}
            </div>
          </section>

          {/* 右翼：下游问题与关联产出 Object */}
          <section
            aria-label="下游问题与关联产出"
            className="flex min-w-0 flex-col gap-3"
          >
            <h3 className="text-xs font-semibold text-muted-foreground">
              下游问题与关联产出
            </h3>

            {downstreamQuestions.length === 0 &&
            linkedDeliverables.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/25 p-3 text-xs leading-relaxed text-muted-foreground">
                暂无下游派生问题或产出 Object，可在临时对话中基于当前理解生成。
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {downstreamQuestions.map((down) => {
                  const latest = down.versions[down.versions.length - 1]
                  return (
                    <button
                      key={down.id}
                      type="button"
                      data-track-right={down.id}
                      onClick={() => onSelectQuestion(down.id)}
                      className="group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-border bg-card p-3 text-left shadow-2xs outline-none transition-colors hover:border-ring/60 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                    >
                      <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1 font-medium text-chart-2">
                          <GitBranchIcon aria-hidden="true" className="size-3" />
                          下游 · {latest?.version ?? "v1"}
                        </span>
                        <ArrowUpRightIcon
                          aria-hidden="true"
                          className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                        />
                      </span>
                      <span className="line-clamp-3 text-xs leading-snug font-semibold text-foreground">
                        {down.title}
                      </span>
                      <span className="line-clamp-2 text-xs text-muted-foreground">
                        {down.progressSummary}
                      </span>
                    </button>
                  )
                })}

                {linkedDeliverables.map((deliv) => (
                  <button
                    key={deliv.id}
                    type="button"
                    data-track-right={deliv.id}
                    onClick={() => onOpenArtifact(deliv)}
                    className="group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl border border-dashed border-border bg-card/80 p-3 text-left outline-none transition-colors hover:border-ring/60 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring/50 motion-reduce:transition-none"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-chart-4">
                      <LayersIcon aria-hidden="true" className="size-3.5" />
                      产出 Object
                    </span>
                    <span className="line-clamp-2 text-xs leading-snug font-semibold text-foreground">
                      {deliv.title}
                    </span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">
                      {deliv.summary}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

export { ResearchCanvasTrack }
