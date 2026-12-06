"use client"

import * as React from "react"
import { Button } from "@/registry/ui/button"
import { Input } from "@/registry/ui/input"
import { cn } from "@/registry/lib/utils"
import { ProseBlock, RichText, StageTabs } from "./research-reading"
import type { ResearchDetailTab, ResearchVenueCandidate } from "./research-types"

const STAGES = [
  { id: "storyline", label: "故事线" },
  { id: "journal", label: "选刊" },
  { id: "writer", label: "写作" },
] as const

type StageId = (typeof STAGES)[number]["id"]

function condition(label: string, value: string | undefined): string {
  return `${label}：${value ?? "待核实"}`
}

function VenueCard({
  candidate,
  selected,
  onPick,
}: {
  candidate: ResearchVenueCandidate
  selected: boolean
  onPick: () => void
}) {
  return (
    <article
      data-selected={selected ? "true" : "false"}
      className={cn(
        "flex flex-col gap-2 rounded-xl border bg-card p-3",
        selected && "ring-1 ring-primary/50"
      )}
    >
      <button type="button" className="flex items-start gap-3 text-left" onClick={onPick}>
        <span className="flex size-14 shrink-0 items-center justify-center rounded-md bg-muted px-1 text-center text-xs text-muted-foreground">
          封面待补充
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium break-words">{candidate.name}</span>
          <span className="text-xs text-muted-foreground">
            {selected ? "已选择" : "候选期刊"}
            {candidate.matchScore !== undefined ? ` · 匹配 ${candidate.matchScore}` : ""}
          </span>
        </span>
      </button>
      {candidate.publisher !== undefined || candidate.issn !== undefined ? (
        <p className="text-xs text-muted-foreground">
          {[candidate.issn, candidate.publisher].filter((item) => item !== undefined).join(" · ")}
        </p>
      ) : null}
      {candidate.reasons.length > 0 ? (
        <ul className="flex flex-col gap-1 text-xs">
          {candidate.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : null}
      <p className="text-xs text-muted-foreground">
        {condition("费用", candidate.fee)} · {condition("审稿周期", candidate.reviewCycle)} ·{" "}
        {condition("分区", candidate.partition)}
      </p>
    </article>
  )
}

export function ManuscriptDetail({
  tab,
  onOpen,
}: {
  tab: ResearchDetailTab
  onOpen: (address: string) => void
}) {
  const body = tab.manuscript
  const [stage, setStage] = React.useState<StageId>("storyline")
  const [query, setQuery] = React.useState("")
  const [picked, setPicked] = React.useState(body?.venueName ?? "")

  if (body === undefined) {
    return <p className="p-4 text-sm text-muted-foreground">还没有稿件。</p>
  }

  const needle = query.trim().toLowerCase()
  const candidates =
    needle === ""
      ? body.candidates
      : body.candidates.filter((item) =>
          `${item.name} ${item.publisher ?? ""} ${item.issn ?? ""}`.toLowerCase().includes(needle)
        )

  return (
    <article data-slot="research-manuscript-detail" className="flex h-full min-h-0 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <StageTabs label="稿件工作阶段" value={stage} options={STAGES} onChange={setStage} />
        {stage === "journal" ? (
          <Button type="button" size="sm" variant="outline" onClick={() => setStage("writer")}>
            下一步：写作
          </Button>
        ) : null}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {stage === "storyline" ? (
          body.storyline.trim() === "" ? (
            <p className="text-sm text-muted-foreground">还没有故事线。</p>
          ) : (
            <div className="mx-auto flex max-w-2xl flex-col gap-3 text-sm/relaxed">
              <h2 className="text-base font-semibold">故事线</h2>
              <p className="break-words">
                <RichText text={body.storyline} cites={body.cites} onOpen={onOpen} />
              </p>
            </div>
          )
        ) : null}
        {stage === "journal" ? (
          <section className="flex flex-col gap-3" aria-label="选择目标期刊">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-base font-semibold">
                选择目标期刊
                <span className="ml-2 text-xs font-normal text-muted-foreground">可跳过</span>
              </h2>
              <Button type="button" size="sm" variant="ghost" onClick={() => setStage("writer")}>
                跳过选刊
              </Button>
            </div>
            <Input
              type="search"
              aria-label="搜索期刊名称"
              placeholder="搜索期刊名称、出版方或 ISSN"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {body.candidates.length} 本候选
              {picked !== "" ? ` · 当前目标刊 ${picked}` : " · 目标刊尚未选定"}
            </p>
            {body.candidates.length === 0 ? (
              <p className="text-sm text-muted-foreground">还没有候选刊。</p>
            ) : candidates.length === 0 ? (
              <p className="text-sm text-muted-foreground">没有匹配的候选刊。</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {candidates.map((candidate) => (
                  <VenueCard
                    key={candidate.id}
                    candidate={candidate}
                    selected={picked === candidate.name}
                    onPick={() => setPicked(candidate.name)}
                  />
                ))}
              </div>
            )}
          </section>
        ) : null}
        {stage === "writer" ? (
          <div className="flex flex-col gap-4 md:flex-row">
            <nav aria-label="章节" className="flex shrink-0 flex-col gap-1 md:w-44">
              {body.sections.length === 0 ? (
                <p className="text-sm text-muted-foreground">还没有章节。</p>
              ) : (
                body.sections.map((section) => (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() =>
                      document.getElementById(`ms-${section.id}`)?.scrollIntoView({ block: "start" })
                    }
                    className={cn(
                      "truncate rounded-md px-2 py-1 text-left text-sm text-muted-foreground hover:bg-accent hover:text-foreground",
                      section.level === 2 && "pl-4 text-xs"
                    )}
                  >
                    {section.title}
                  </button>
                ))
              )}
            </nav>
            <div className="flex min-w-0 flex-col gap-6">
              {body.sections.length === 0 ? (
                <p className="text-sm text-muted-foreground">还没有正文。</p>
              ) : (
                body.sections.map((section) => (
                  <section key={section.id} id={`ms-${section.id}`} className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold">{section.title}</h3>
                    <ProseBlock paragraphs={section.paragraphs} cites={body.cites} onOpen={onOpen} />
                  </section>
                ))
              )}
            </div>
          </div>
        ) : null}
      </div>
    </article>
  )
}
