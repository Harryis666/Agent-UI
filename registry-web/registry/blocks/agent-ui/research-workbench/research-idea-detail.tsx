"use client"

import * as React from "react"
import { RichText, StageTabs } from "./research-reading"
import type { ResearchDetailTab, ResearchIdeaDimension } from "./research-types"

const TABS = [
  { id: "score", label: "打分" },
  { id: "content", label: "内容" },
] as const

function formatScore(value: number | null, digits = 1): string {
  return value === null || !Number.isFinite(value) ? "未评分" : value.toFixed(digits)
}

function ScoreRow({ dimension }: { dimension: ResearchIdeaDimension }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b py-2" data-score={dimension.key}>
      <div className="min-w-0">
        <p className="text-sm font-medium">{dimension.label}</p>
        <p className="text-xs text-muted-foreground">{dimension.hint}</p>
      </div>
      <p className="shrink-0 font-mono text-sm tabular-nums">{formatScore(dimension.value)}</p>
    </div>
  )
}

export function IdeaDetail({
  tab,
  onOpen,
}: {
  tab: ResearchDetailTab
  onOpen: (address: string) => void
}) {
  const body = tab.idea
  const [view, setView] = React.useState<(typeof TABS)[number]["id"]>("score")
  if (body === undefined) {
    return <p className="p-4 text-sm text-muted-foreground">还没有 Idea。</p>
  }
  return (
    <article data-slot="research-idea-detail" className="flex flex-col gap-4 p-4">
      <header className="flex flex-col gap-2">
        <h2 className="text-base font-semibold break-words">{tab.title}</h2>
        <StageTabs label="Idea 详情" value={view} options={TABS} onChange={setView} />
      </header>
      {view === "score" ? (
        <section className="flex flex-col gap-3" aria-label="打分">
          <p className="font-mono text-2xl tabular-nums">
            {formatScore(body.overall, 2)}
            <span className="ml-1 text-sm text-muted-foreground">/ 10</span>
          </p>
          <div>
            {body.scores.map((dimension) => (
              <ScoreRow key={dimension.key} dimension={dimension} />
            ))}
          </div>
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-medium">评分原因</h3>
            {body.reason !== undefined && body.reason.trim() !== "" ? (
              <p className="text-sm/relaxed break-words">{body.reason}</p>
            ) : (
              <p className="text-sm text-muted-foreground">还没有评分原因。</p>
            )}
          </div>
        </section>
      ) : (
        <div className="text-sm/relaxed">
          {body.content.trim() === "" ? (
            <p className="text-muted-foreground">还没有内容。</p>
          ) : (
            <p className="break-words">
              <RichText text={body.content} cites={body.cites} onOpen={onOpen} />
            </p>
          )}
        </div>
      )}
    </article>
  )
}
