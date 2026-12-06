"use client"

import * as React from "react"
import { CitationBadge, type CitationAnchorItem } from "@/registry/ui/citation-badge"
import { cn } from "@/registry/lib/utils"
import type { ResearchAnchorVerificationState, ResearchCite } from "./research-types"

const CITE_PATTERN = /\[\[cite:([A-Za-z0-9_-]+)\]\]/g

function citeAddress(cite: ResearchCite): string {
  return cite.line !== undefined ? `${cite.address}#L${cite.line}` : cite.address
}

export function toCitationAnchor(cite: ResearchCite): CitationAnchorItem {
  const precision =
    cite.line !== undefined ? "block" : cite.page !== undefined ? "page" : "text-only"
  const state: ResearchAnchorVerificationState = cite.state ?? "unverified"
  return {
    id: cite.id,
    index: 1,
    paperTitle: cite.shortName,
    shortName: cite.shortName,
    state,
    precision,
    address: citeAddress(cite),
    ...(cite.line !== undefined ? { line: cite.line } : {}),
    ...(cite.lineEnd !== undefined ? { lineEnd: cite.lineEnd } : {}),
    ...(cite.page !== undefined ? { page: cite.page } : {}),
    ...(cite.quote !== undefined ? { quote: cite.quote } : {}),
  }
}

/** 把 `[[cite:id]]` 渲染成行级胶囊。点一下把地址交给外层。 */
export function RichText({
  text,
  cites,
  onOpen,
}: {
  text: string
  cites: Record<string, ResearchCite>
  onOpen: (address: string) => void
}) {
  const nodes: React.ReactNode[] = []
  let cursor = 0
  for (const match of text.matchAll(CITE_PATTERN)) {
    const start = match.index ?? 0
    const id = match[1]
    if (start > cursor) nodes.push(text.slice(cursor, start))
    const cite = id !== undefined ? cites[id] : undefined
    if (cite !== undefined) {
      nodes.push(
        <CitationBadge
          key={`${id}-${start}`}
          citation={toCitationAnchor(cite)}
          onOpenDetail={(item) => {
            if (item.address !== undefined) onOpen(item.address)
          }}
        />
      )
    } else if (match[0] !== undefined) {
      nodes.push(match[0])
    }
    cursor = start + match[0].length
  }
  if (cursor < text.length) nodes.push(text.slice(cursor))
  return <>{nodes}</>
}

export function StageTabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly { id: T; label: string }[]
  onChange: (id: T) => void
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      data-slot="research-stage-tabs"
      className="flex w-fit max-w-full flex-wrap items-center gap-1 rounded-full bg-muted p-0.5"
    >
      {options.map((option) => {
        const selected = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={selected}
            data-state={selected ? "active" : "inactive"}
            onClick={() => onChange(option.id)}
            className={cn(
              "inline-flex h-7 cursor-pointer items-center rounded-full px-3 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50",
              selected
                ? "bg-card text-card-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function ProseBlock({
  paragraphs,
  cites,
  onOpen,
}: {
  paragraphs: string[]
  cites: Record<string, ResearchCite>
  onOpen: (address: string) => void
}) {
  if (paragraphs.length === 0) {
    return <p className="text-sm text-muted-foreground">还没有正文。</p>
  }
  return (
    <div className="flex flex-col gap-3 text-sm/relaxed break-words">
      {paragraphs.map((paragraph, index) => (
        <p key={index}>
          <RichText text={paragraph} cites={cites} onOpen={onOpen} />
        </p>
      ))}
    </div>
  )
}
