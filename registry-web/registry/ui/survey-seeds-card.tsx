"use client"

import * as React from "react"
import { CheckIcon, SearchIcon, XIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/registry/ui/input-group"

export interface SurveyPaper {
  id: string
  title: string
  year: string
}

export const SURVEY_PAPERS: SurveyPaper[] = [
  { id: "karpukhin-2020", title: "Dense Passage Retrieval", year: "2020" },
  { id: "izacard-2021", title: "Leveraging Passage Retrieval", year: "2021" },
  { id: "gao-2023", title: "Precise Zero-Shot Dense Retrieval", year: "2023" },
  { id: "wang-2024", title: "Improving Text Embeddings with LLMs", year: "2024" },
]

export function paperLabel(papers: SurveyPaper[], id: string) {
  return papers.find((paper) => paper.id === id)?.title ?? id
}

export function SurveySeedsCard({
  papers = SURVEY_PAPERS,
  value,
  onChange,
  className,
}: {
  papers?: SurveyPaper[]
  value?: string[]
  onChange?: (ids: string[]) => void
  className?: string
}) {
  const [internal, setInternal] = React.useState<string[]>([])
  const [query, setQuery] = React.useState("")
  const selected = value ?? internal
  const needle = query.trim().toLowerCase()
  const visible = papers.filter((paper) => {
    if (!needle) return true
    return paper.title.toLowerCase().includes(needle) || paper.id.toLowerCase().includes(needle)
  })

  function commit(next: string[]) {
    if (value === undefined) setInternal(next)
    onChange?.(next)
  }

  function toggle(id: string) {
    commit(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id])
  }

  return (
    <div data-slot="survey-seeds-card" className={cn("flex flex-col gap-3", className)}>
      <div>
        <h3 className="text-lg font-medium">这次调研从哪些论文出发？</h3>
        <p className="mt-1 text-sm text-muted-foreground">选外部文献。可以先不选。</p>
      </div>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((id) => (
            <Badge key={id} variant="secondary">
              <span className="max-w-52 truncate">{paperLabel(papers, id)}</span>
              <button type="button" aria-label={`移除 ${paperLabel(papers, id)}`} onClick={() => toggle(id)}>
                <XIcon />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          value={query}
          aria-label="搜索论文"
          placeholder="搜索标题"
          onChange={(event) => setQuery(event.target.value)}
        />
      </InputGroup>
      <ul className="flex max-h-48 flex-col gap-2 overflow-auto">
        {visible.length === 0 && <li className="text-sm text-muted-foreground">没有匹配的论文。</li>}
        {visible.map((paper) => {
          const on = selected.includes(paper.id)
          return (
            <li key={paper.id}>
              <button
                type="button"
                aria-pressed={on}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left",
                  on && "border-primary bg-primary/5"
                )}
                onClick={() => toggle(paper.id)}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-sm border",
                    on && "border-primary bg-primary text-primary-foreground"
                  )}
                >
                  {on && <CheckIcon className="size-3" />}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{paper.title}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{paper.year}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
