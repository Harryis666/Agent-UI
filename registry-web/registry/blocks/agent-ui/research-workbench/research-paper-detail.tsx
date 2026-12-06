"use client"

import * as React from "react"
import { BookOpenTextIcon } from "lucide-react"
import { Button } from "@/registry/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/registry/ui/collapsible"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/registry/ui/empty"
import { Input } from "@/registry/ui/input"
import { cn } from "@/registry/lib/utils"
import { StageTabs } from "./research-reading"
import type { ResearchDetailTab, ResearchPaperBody, ResearchPaperStepState } from "./research-types"

const LEVELS = [
  { id: "full", label: "全文" },
  { id: "excerpt", label: "摘要摘录" },
  { id: "outline", label: "大纲" },
  { id: "window", label: "分段阅读" },
] as const

type ReadLevel = (typeof LEVELS)[number]["id"]

const WINDOW = 8

function stepClass(state: ResearchPaperStepState): string {
  switch (state) {
    case "done":
      return "bg-primary text-primary-foreground"
    case "current":
      return "bg-primary/15 text-foreground ring-1 ring-primary/40"
    case "pending":
      return "bg-muted text-muted-foreground"
    default: {
      const unreachable: never = state
      return unreachable
    }
  }
}

function PaperCard({
  tab,
  body,
  title,
  onTitle,
  onRead,
  onCopy,
  copied,
}: {
  tab: ResearchDetailTab
  body: ResearchPaperBody
  title: string
  onTitle: (value: string) => void
  onRead: () => void
  onCopy: () => void
  copied: boolean
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(title)
  const year = body.year !== undefined ? ` (${body.year})` : ""

  return (
    <div data-slot="research-paper-card" className="flex flex-col gap-4">
      <header className="flex flex-col gap-2">
        {editing ? (
          <Input
            aria-label="标题"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() => {
              const next = draft.trim()
              if (next !== "") onTitle(next)
              setEditing(false)
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur()
            }}
            autoFocus
          />
        ) : (
          <button
            type="button"
            className="text-left text-lg/snug font-semibold break-words outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            onClick={() => {
              setDraft(title)
              setEditing(true)
            }}
          >
            {title}
          </button>
        )}
        <p className="text-xs text-muted-foreground">
          {body.authors}
          {year}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={onRead}>
            <BookOpenTextIcon />
            全文阅读
          </Button>
          {tab.citation !== undefined ? (
            <Button type="button" size="sm" variant="outline" onClick={onCopy}>
              {copied ? "已复制" : "复制引用"}
            </Button>
          ) : null}
        </div>
        <ol className="flex flex-wrap gap-2" aria-label="文献处理进度">
          {body.steps.map((step) => (
            <li
              key={step.id}
              data-state={step.state}
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-xs",
                stepClass(step.state)
              )}
            >
              {step.label}
            </li>
          ))}
        </ol>
      </header>
      <div className="flex flex-col gap-2">
        {body.sections.map((section, index) => (
          <Collapsible key={section.id} defaultOpen={index === 0}>
            <CollapsibleTrigger className="flex w-full cursor-pointer items-center justify-between rounded-lg border bg-card px-3 py-2 text-left text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
              {section.title}
            </CollapsibleTrigger>
            <CollapsibleContent className="px-3 py-2 text-sm/relaxed text-foreground">
              {section.fields !== undefined && section.fields.length > 0 ? (
                <dl className="flex flex-col gap-1.5">
                  {section.fields.map((field) => (
                    <div key={field.label} className="grid grid-cols-[5rem_1fr] gap-2">
                      <dt className="text-muted-foreground">{field.label}</dt>
                      <dd className="break-words">{field.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {section.text !== undefined ? <p className="break-words">{section.text}</p> : null}
              {section.text === undefined &&
              (section.fields === undefined || section.fields.length === 0) ? (
                <p className="text-muted-foreground">{section.emptyText ?? "这一栏还没有内容。"}</p>
              ) : null}
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>
    </div>
  )
}

function Reader({
  body,
  focusLine,
  onBack,
}: {
  body: ResearchPaperBody
  focusLine: number | undefined
  onBack: () => void
}) {
  const [level, setLevel] = React.useState<ReadLevel>("full")
  const [windowStart, setWindowStart] = React.useState(0)
  const [localLine, setLocalLine] = React.useState(focusLine)
  const [notice, setNotice] = React.useState("")
  const focusRef = React.useRef<HTMLParagraphElement | null>(null)
  const lines = body.lines ?? []
  const missing = lines.length === 0

  React.useEffect(() => {
    setLevel("full")
    setWindowStart(0)
    setLocalLine(focusLine)
  }, [focusLine])

  React.useEffect(() => {
    focusRef.current?.scrollIntoView({ block: "center" })
  }, [localLine, level, windowStart])

  const windowLines = lines.slice(windowStart, windowStart + WINDOW)

  return (
    <div data-slot="research-paper-reader" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onBack}>
          返回资料卡
        </Button>
        <StageTabs
          label="阅读层级"
          value={level}
          options={LEVELS}
          onChange={setLevel}
        />
      </div>
      {missing ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>这篇论文还没有全文</EmptyTitle>
            <EmptyDescription>
              题录已经登记，解析稿里还没有可定位的行。
              {focusLine !== undefined ? ` 定位不到第 ${focusLine} 行。` : ""}
            </EmptyDescription>
          </EmptyHeader>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => setNotice("演示数据，获取全文尚未接通。")}
            >
              获取全文
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setNotice("演示数据，关联本地 PDF 尚未接通。")}
            >
              关联本地 PDF
            </Button>
          </div>
          {notice !== "" ? (
            <p role="status" className="text-xs text-muted-foreground">
              {notice}
            </p>
          ) : null}
        </Empty>
      ) : (
        <>
          {level === "excerpt" ? (
            <p className="text-xs text-muted-foreground">以下为原文摘录，未经模型总结。</p>
          ) : null}
          {level === "outline" ? (
            <ul className="flex flex-col gap-1">
              {(body.outline ?? []).map((item) => (
                <li key={item.title}>
                  <button
                    type="button"
                    className="w-full cursor-pointer rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      setLocalLine(item.line)
                      setLevel("full")
                    }}
                  >
                    {item.title}
                    <span className="ml-2 font-mono text-xs text-muted-foreground tabular-nums">
                      L{item.line}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div aria-label="论文正文" className="flex flex-col gap-1 font-mono text-xs/relaxed">
              {(level === "window" ? windowLines : level === "excerpt" ? body.excerpt ?? lines.slice(0, 4) : lines).map(
                (line, index) => {
                  const number =
                    level === "window"
                      ? windowStart + index + 1
                      : level === "excerpt"
                        ? index + 1
                        : index + 1
                  const active = level === "full" && number === localLine
                  return (
                    <p
                      key={number}
                      ref={active ? focusRef : undefined}
                      data-line={number}
                      data-active={active ? "true" : undefined}
                      className={cn(
                        "grid grid-cols-[2.5rem_1fr] gap-2 rounded-sm px-1 py-0.5",
                        active && "bg-primary/15"
                      )}
                    >
                      <span className="text-right text-muted-foreground tabular-nums">{number}</span>
                      <span className="break-words whitespace-pre-wrap">{line}</span>
                    </p>
                  )
                }
              )}
            </div>
          )}
          {level === "window" ? (
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={windowStart === 0}
                onClick={() => setWindowStart((value) => Math.max(0, value - WINDOW))}
              >
                上一段
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={windowStart + WINDOW >= lines.length}
                onClick={() => setWindowStart((value) => value + WINDOW)}
              >
                下一段
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  )
}

export function PaperDetail({ tab }: { tab: ResearchDetailTab }) {
  const body = tab.paper
  const [title, setTitle] = React.useState(tab.title)
  const [view, setView] = React.useState<"card" | "reader">(
    body?.initialView === "reader" ? "reader" : "card"
  )
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (body?.initialView === "reader") setView("reader")
    else if (body?.initialView === "card") setView("card")
  }, [body?.initialView, body?.focusLine])

  if (body === undefined) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>这篇论文还没有资料卡</EmptyTitle>
          <EmptyDescription>文献服务还没有把题录交给这个页签。</EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  const copy = () => {
    const text = tab.citation
    if (text === undefined || navigator.clipboard === undefined) return
    void navigator.clipboard.writeText(text).then(
      () => setCopied(true),
      () => setCopied(false)
    )
  }

  return (
    <article className="flex flex-col gap-4 p-4" data-slot="research-paper-detail">
      {view === "reader" ? (
        <Reader body={body} focusLine={body.focusLine} onBack={() => setView("card")} />
      ) : (
        <PaperCard
          tab={tab}
          body={body}
          title={title}
          onTitle={setTitle}
          onRead={() => setView("reader")}
          onCopy={copy}
          copied={copied}
        />
      )}
    </article>
  )
}
