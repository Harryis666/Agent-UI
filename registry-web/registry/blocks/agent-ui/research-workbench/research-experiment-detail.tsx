"use client"

import * as React from "react"
import { RichText, StageTabs } from "./research-reading"
import type { ResearchDetailTab } from "./research-types"

const TABS = [
  { id: "plan", label: "方案" },
  { id: "process", label: "过程" },
  { id: "result", label: "结果" },
] as const

export function ExperimentDetail({
  tab,
  onOpen,
}: {
  tab: ResearchDetailTab
  onOpen: (address: string) => void
}) {
  const body = tab.experiment
  const [view, setView] = React.useState<(typeof TABS)[number]["id"]>("plan")
  if (body === undefined) {
    return <p className="p-4 text-sm text-muted-foreground">还没有实验。</p>
  }
  return (
    <article data-slot="research-experiment-detail" className="flex flex-col gap-4 p-4">
      <header className="flex flex-col gap-2">
        <h2 className="text-base font-semibold break-words">{tab.title}</h2>
        <StageTabs label="实验阶段" value={view} options={TABS} onChange={setView} />
      </header>
      {view === "plan" ? (
        <p className="text-sm/relaxed break-words">
          <RichText text={body.plan} cites={body.cites} onOpen={onOpen} />
        </p>
      ) : null}
      {view === "process" ? (
        body.records.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {body.processNote ?? "还没有过程记录。"}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {body.processNote !== undefined ? (
              <p className="text-xs text-muted-foreground">{body.processNote}</p>
            ) : null}
            <ol className="flex flex-col gap-2">
              {body.records.map((record) => (
                <li key={record.id} className="rounded-lg border bg-card px-3 py-2">
                  <p className="text-xs text-muted-foreground tabular-nums">{record.time}</p>
                  <p className="text-sm font-medium">{record.title}</p>
                  <p className="text-sm text-muted-foreground">{record.detail}</p>
                </li>
              ))}
            </ol>
          </div>
        )
      ) : null}
      {view === "result" ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm/relaxed break-words">
            <RichText text={body.result} cites={body.cites} onOpen={onOpen} />
          </p>
          <section className="flex flex-col gap-2" aria-label="关联的图表和数据集">
            <h3 className="text-sm font-medium">关联的图表和数据集</h3>
            {body.links.length === 0 ? (
              <p className="text-sm text-muted-foreground">还没有关联图表或数据集。</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {body.links.map((link) => (
                  <li key={link.id}>
                    <button
                      type="button"
                      onClick={() => onOpen(link.address)}
                      className="flex w-full cursor-pointer flex-col items-start gap-0.5 rounded-lg border bg-card px-3 py-2 text-left hover:bg-accent"
                    >
                      <span className="text-xs text-muted-foreground">
                        {link.kind === "chart" ? "图表" : "数据集"}
                      </span>
                      <span className="truncate text-sm">{link.title}</span>
                      {link.note !== undefined ? (
                        <span className="text-xs text-muted-foreground">{link.note}</span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </article>
  )
}
