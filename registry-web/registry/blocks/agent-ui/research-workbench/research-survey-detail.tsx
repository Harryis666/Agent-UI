"use client"

import * as React from "react"
import { cn } from "@/registry/lib/utils"
import { ProseBlock, StageTabs } from "./research-reading"
import type { ResearchDetailTab, ResearchSurveyReference } from "./research-types"

const TABS = [
  { id: "report", label: "报告" },
  { id: "references", label: "文献列表" },
] as const

function referenceLabel(state: ResearchSurveyReference["state"]): string {
  switch (state) {
    case "in-library":
      return "在库"
    case "missing":
      return "题录缺失"
    case "unresolved":
      return "暂时对不上"
    default: {
      const unreachable: never = state
      return unreachable
    }
  }
}

export function SurveyDetail({
  tab,
  onOpen,
}: {
  tab: ResearchDetailTab
  onOpen: (address: string) => void
}) {
  const body = tab.survey
  const [view, setView] = React.useState<(typeof TABS)[number]["id"]>("report")

  if (body === undefined) {
    return <p className="p-4 text-sm text-muted-foreground">还没有调研正文。</p>
  }

  return (
    <article data-slot="research-survey-detail" className="@container/report flex flex-col gap-3 p-4">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold break-words">{tab.title}</h2>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {body.statusLabel}
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StageTabs label="调研详情视图" value={view} options={TABS} onChange={setView} />
          <p className="text-xs text-muted-foreground tabular-nums">
            {body.references.length} 篇文献
            {body.updatedLabel !== undefined ? ` · 更新于 ${body.updatedLabel}` : ""}
          </p>
        </div>
      </header>
      {view === "report" ? (
        body.sections.length === 0 ? (
          <p className="text-sm text-muted-foreground">还没有正文。</p>
        ) : (
          <div className="flex flex-col gap-4 @min-[560px]/report:grid @min-[560px]/report:grid-cols-[9rem_1fr]">
            <nav aria-label="大纲" className="flex flex-col gap-1">
              {body.sections.map((section) => (
                <button
                  key={section.id}
                  type="button"
                  onClick={() =>
                    document.getElementById(`survey-${section.id}`)?.scrollIntoView({ block: "start" })
                  }
                  className={cn(
                    "truncate rounded-md px-2 py-1 text-left text-xs text-muted-foreground hover:bg-accent hover:text-foreground",
                    section.level === 2 && "pl-4"
                  )}
                >
                  {section.title}
                </button>
              ))}
            </nav>
            <div className="flex min-w-0 flex-col gap-5">
              {body.sections.map((section) => (
                <section key={section.id} id={`survey-${section.id}`} className="flex flex-col gap-2">
                  <h3 className={cn("font-semibold", section.level === 1 ? "text-sm" : "text-sm font-medium")}>
                    {section.title}
                  </h3>
                  <ProseBlock paragraphs={section.paragraphs} cites={body.cites} onOpen={onOpen} />
                </section>
              ))}
            </div>
          </div>
        )
      ) : (
        <ul className="flex flex-col gap-2">
          {body.references.map((item, index) => (
            <li key={item.id}>
              <button
                type="button"
                disabled={item.address === undefined}
                onClick={() => {
                  if (item.address !== undefined) onOpen(item.address)
                }}
                data-ref-state={item.state}
                className="flex w-full cursor-pointer flex-col gap-1 rounded-xl border bg-card px-3 py-2.5 text-left outline-none hover:bg-accent disabled:cursor-default"
              >
                <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="font-mono tabular-nums">[{index + 1}]</span>
                  <span className="rounded-full bg-muted px-2 py-0.5">{referenceLabel(item.state)}</span>
                </span>
                <span className="text-sm font-medium break-words">{item.title}</span>
                {item.meta !== undefined ? (
                  <span className="text-xs text-muted-foreground">{item.meta}</span>
                ) : null}
                {item.note !== undefined ? (
                  <span className="text-xs text-muted-foreground">{item.note}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
