"use client"

import * as React from "react"
import {
  AlignLeft,
  ArrowDownToLine,
  BookOpen,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Info,
  Link2,
  ListOrdered,
  Paperclip,
  Plus,
  Route,
  Share2,
  StickyNote,
  Tags,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react"

import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import { Checkbox } from "@/registry/ui/checkbox"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"
import { Input } from "@/registry/ui/input"
import { Textarea } from "@/registry/ui/textarea"
import { cn } from "@/registry/lib/utils"
import {
  buildCitationLine,
  noteTitle,
  paperPipelineSteps,
  splitTags,
  type PaperActionResult,
  type PaperAttachment,
  type PaperCitationEdge,
  type PaperCommit,
  type PaperDetailData,
  type PaperDetailPaneId,
  type PaperNote,
} from "./paper-detail-model"

function paneIcon(id: PaperDetailPaneId): LucideIcon {
  switch (id) {
    case "journal":
      return BookOpen
    case "info":
      return Info
    case "abstract":
      return AlignLeft
    case "references":
      return ListOrdered
    case "citedby":
      return ArrowDownToLine
    case "graph":
      return Share2
    case "paths":
      return Route
    case "notes":
      return StickyNote
    case "attachments":
      return Paperclip
    case "related":
      return Link2
    case "tags":
      return Tags
    default: {
      const exhaustive: never = id
      throw new Error(`未知栏目 ${String(exhaustive)}`)
    }
  }
}

function attachmentIcon(kind: PaperAttachment["kind"]): LucideIcon {
  switch (kind) {
    case "pdf":
      return FileText
    case "file":
      return Paperclip
    default: {
      const exhaustive: never = kind
      throw new Error(`未知附件类型 ${String(exhaustive)}`)
    }
  }
}

function dash(value: string): string {
  return value.trim() === "" ? "—" : value
}

function doiHref(identifier: string): string | null {
  if (!identifier.startsWith("10.")) return null
  return `https://doi.org/${identifier}`
}

function downloadText(filename: string, data: string): void {
  const blob = new Blob([data], { type: "text/plain;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

export function EditableText({
  value,
  onSave,
  label,
  multiline = false,
  mono = false,
  variant = "inline",
  placeholder = "（空，点击填写）",
}: {
  value: string
  onSave: (next: string) => void
  label: string
  multiline?: boolean
  mono?: boolean
  variant?: "title" | "body" | "inline"
  placeholder?: string
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(value)

  React.useEffect(() => {
    if (!editing) setDraft(value)
  }, [value, editing])

  const commit = () => {
    setEditing(false)
    const next = draft.trim()
    if (next !== value.trim()) onSave(next)
  }

  if (!editing) {
    return (
      <button
        type="button"
        className={cn(
          "max-w-full rounded-sm text-left break-words outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
          variant === "title" && "font-serif text-base font-semibold leading-snug tracking-tight",
          variant === "body" && "text-sm leading-7 whitespace-pre-wrap text-muted-foreground",
          variant === "inline" && "text-xs",
          mono && "font-mono",
          value.trim() === "" && "text-muted-foreground",
        )}
        title="点击编辑"
        onClick={() => setEditing(true)}
      >
        {value.trim() === "" ? placeholder : value}
      </button>
    )
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      setDraft(value)
      setEditing(false)
      return
    }
    if (event.key === "Enter" && !multiline) {
      event.preventDefault()
      commit()
    }
  }

  if (multiline) {
    return (
      <Textarea
        aria-label={label}
        autoFocus
        rows={4}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={onKeyDown}
      />
    )
  }

  return (
    <Input
      aria-label={label}
      autoFocus
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={onKeyDown}
    />
  )
}

function EmptyLine({ children }: { children: string }) {
  return <p className="text-xs leading-relaxed text-muted-foreground">{children}</p>
}

function DetailSection({
  id,
  title,
  summary,
  actions,
  open,
  onOpenChange,
  children,
}: {
  id: PaperDetailPaneId
  title: string
  summary?: string
  actions?: React.ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}) {
  const Icon = paneIcon(id)
  const iconClass =
    id === "references"
      ? "size-4 shrink-0 text-primary"
      : id === "citedby"
        ? "size-4 shrink-0 text-success"
        : "size-4 shrink-0 text-muted-foreground"

  return (
    <Collapsible open={open} onOpenChange={onOpenChange}>
      <div data-slot="paper-detail-section" data-pane={id} className="border-b">
        <div className="flex flex-wrap items-center gap-1 px-2 py-1">
          <CollapsibleTrigger
            type="button"
            className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left"
          >
            <Icon className={iconClass} aria-hidden />
            <span className="shrink-0 text-xs font-semibold tabular-nums">{title}</span>
            {summary !== undefined && summary !== "" ? (
              <span className="truncate text-xs text-muted-foreground">{summary}</span>
            ) : null}
          </CollapsibleTrigger>
          {actions !== undefined ? (
            <div className="flex flex-wrap items-center gap-1">{actions}</div>
          ) : null}
          <CollapsibleTrigger
            type="button"
            aria-label={open ? `收起${title}` : `展开${title}`}
            className="inline-flex size-6 items-center justify-center text-muted-foreground"
          >
            <ChevronRight className={cn("size-3.5 transition-transform", open && "rotate-90")} />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="px-3.5 pt-1 pb-3">{children}</CollapsibleContent>
      </div>
    </Collapsible>
  )
}

function JournalSection({
  paper,
  open,
  onOpenChange,
}: {
  paper: PaperDetailData
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const journal = paper.journal
  const [broken, setBroken] = React.useState(false)
  React.useEffect(() => {
    setBroken(false)
  }, [journal.coverUrl])
  const blank =
    journal.name === "" &&
    journal.issn === "" &&
    journal.citedBy === null &&
    journal.sjr === "" &&
    journal.impactFactor === ""
  const showCover = journal.coverUrl !== "" || journal.name !== ""

  return (
    <DetailSection
      id="journal"
      title="期刊与指标"
      summary={journal.name}
      open={open}
      onOpenChange={onOpenChange}
    >
      {blank ? (
        <EmptyLine>暂无期刊信息</EmptyLine>
      ) : (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-start gap-3">
            {showCover ? (
              <div className="flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
                {journal.coverUrl !== "" && !broken ? (
                  <img
                    src={journal.coverUrl}
                    alt={journal.name || "期刊封面"}
                    className="size-full object-cover"
                    onError={() => setBroken(true)}
                  />
                ) : (
                  <span className="font-serif text-2xl text-muted-foreground">
                    {journal.name.trim().charAt(0) || "刊"}
                  </span>
                )}
              </div>
            ) : null}
            <div className="min-w-0 flex-1">
              {(
                [
                  ["期刊", journal.name],
                  ["缩写", journal.abbrev],
                  ["ISSN", journal.issn],
                ] as const
              ).map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-baseline justify-between gap-2 border-b border-dashed py-0.5 last:border-b-0"
                >
                  <span className="shrink-0 text-xs font-semibold text-muted-foreground">{label}</span>
                  <span className="min-w-0 truncate text-right text-xs">{dash(value)}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex overflow-hidden rounded-lg border bg-card">
            {(
              [
                ["被引", journal.citedBy === null ? "—" : String(journal.citedBy), journal.citedBy !== null],
                ["SJR", dash(journal.sjr), journal.sjr !== ""],
                ["影响因子", dash(journal.impactFactor), journal.impactFactor !== ""],
              ] as const
            ).map(([label, value, known]) => (
              <div key={label} className="flex min-w-0 flex-1 flex-col gap-0.5 border-l px-2 py-1.5 first:border-l-0">
                <span className="text-xs font-semibold text-muted-foreground">{label}</span>
                <span className={cn("text-sm font-semibold tabular-nums", !known && "font-medium text-muted-foreground")}>
                  {value}
                </span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2.5 gap-y-1">
            {(
              [
                ["中科院", journal.cas],
                ["JCR", journal.jcr],
                ["中文分级", journal.chineseGrade],
                ["国家", journal.country],
              ] as const
            ).map(([label, value]) => (
              <React.Fragment key={label}>
                <div className="text-xs font-semibold text-muted-foreground">{label}</div>
                <div className="min-w-0 text-xs break-words">{dash(value)}</div>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </DetailSection>
  )
}

function InfoSection({
  paper,
  open,
  onOpenChange,
  commit,
  onFieldChange,
  onCreatorsChange,
}: {
  paper: PaperDetailData
  open: boolean
  onOpenChange: (open: boolean) => void
  commit: PaperCommit
  onFieldChange?: (key: string, value: string) => PaperActionResult
  onCreatorsChange?: (names: string[]) => PaperActionResult
}) {
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(paper.creators.join("\n"))
  const itemType = paper.fields.find((field) => field.key === "item_type")?.value ?? ""
  const infoSummary =
    itemType !== ""
      ? itemType
      : paper.creators.length > 0
        ? paper.creators.join("；")
        : `${paper.fields.length} 项`

  React.useEffect(() => {
    if (!editing) setDraft(paper.creators.join("\n"))
  }, [paper.creators, editing])

  const saveCreators = () => {
    const names = draft
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line !== "")
    void commit(
      (current) => ({ ...current, creators: names }),
      onCreatorsChange ? () => onCreatorsChange(names) : undefined,
    )
    setEditing(false)
  }

  return (
    <DetailSection
      id="info"
      title="信息"
      summary={infoSummary}
      open={open}
      onOpenChange={onOpenChange}
    >
      {paper.fields.length === 0 && paper.creators.length === 0 ? (
        <EmptyLine>暂无字段信息</EmptyLine>
      ) : (
        <div className="grid grid-cols-[max-content_minmax(0,1fr)] gap-x-2.5 gap-y-1">
          <div className="pt-0.5 text-xs font-semibold text-muted-foreground">作者</div>
          <div className="min-w-0 text-xs">
            {editing ? (
              <div className="flex flex-col gap-2">
                <Textarea
                  aria-label="作者（一行一位）"
                  rows={4}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" size="xs" variant="secondary" onClick={saveCreators}>
                    保存作者
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    onClick={() => {
                      setDraft(paper.creators.join("\n"))
                      setEditing(false)
                    }}
                  >
                    取消
                  </Button>
                  <span className="text-xs text-muted-foreground">一行一位作者。</span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="rounded-sm text-left break-words outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                title="点击编辑作者列表"
                onClick={() => setEditing(true)}
              >
                {paper.creators.length > 0 ? paper.creators.join("；") : "（空，点击填写）"}
              </button>
            )}
          </div>
          {paper.fields.map((field) => (
            <React.Fragment key={field.key}>
              <div className="pt-0.5 text-xs font-semibold text-muted-foreground">{field.label}</div>
              <div className={cn("min-w-0 text-xs break-words", field.mono && "font-mono")}>
                <span className="inline-flex min-w-0 items-center gap-1">
                  {field.editable ? (
                    <EditableText
                      label={field.label}
                      mono={field.mono}
                      value={field.value}
                      onSave={(next) => {
                        void commit(
                          (current) => ({
                            ...current,
                            fields: current.fields.map((item) =>
                              item.key === field.key ? { ...item, value: next } : item,
                            ),
                            journal:
                              field.key === "publication"
                                ? { ...current.journal, name: next }
                                : current.journal,
                          }),
                          onFieldChange ? () => onFieldChange(field.key, next) : undefined,
                        )
                      }}
                    />
                  ) : (
                    <span>{field.value}</span>
                  )}
                  {field.href !== undefined && field.href !== "" ? (
                    <a
                      href={field.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="在外部打开"
                      className="inline-flex shrink-0 text-primary"
                    >
                      <ExternalLink className="size-3" />
                    </a>
                  ) : null}
                </span>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </DetailSection>
  )
}

function AbstractSection({
  paper,
  open,
  onOpenChange,
  commit,
  onAbstractChange,
}: {
  paper: PaperDetailData
  open: boolean
  onOpenChange: (open: boolean) => void
  commit: PaperCommit
  onAbstractChange?: (value: string) => PaperActionResult
}) {
  const summary = paper.abstract.trim().replace(/\s+/g, " ")
  return (
    <DetailSection
      id="abstract"
      title="摘要"
      summary={summary === "" ? undefined : summary.length > 28 ? `${summary.slice(0, 28)}…` : summary}
      open={open}
      onOpenChange={onOpenChange}
    >
      <div className="max-h-64 overflow-y-auto">
        <EditableText
          label="摘要"
          variant="body"
          multiline
          placeholder="（无摘要，点击填写）"
          value={paper.abstract}
          onSave={(next) => {
            void commit(
              (current) => ({ ...current, abstract: next }),
              onAbstractChange ? () => onAbstractChange(next) : undefined,
            )
          }}
        />
      </div>
    </DetailSection>
  )
}

function CitationSection({
  pane,
  label,
  edges,
  emptyText,
  listKey,
  open,
  onOpenChange,
  onOpenPaper,
  onImport,
}: {
  pane: "references" | "citedby"
  label: string
  edges: PaperCitationEdge[]
  emptyText: string
  listKey: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenPaper?: (paperId: string) => void
  onImport?: (items: PaperCitationEdge[]) => PaperActionResult
}) {
  const [selected, setSelected] = React.useState<string[]>([])
  const [peek, setPeek] = React.useState<string | null>(null)
  const [notice, setNotice] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const allSelected = edges.length > 0 && edges.every((edge) => selected.includes(edge.id))

  React.useEffect(() => {
    setSelected([])
    setPeek(null)
    setNotice("")
  }, [listKey])

  const runImport = async (items: PaperCitationEdge[]) => {
    const importable = items.filter((edge) => edge.identifier.trim() !== "")
    if (importable.length === 0) {
      setNotice("所选条目没有可导入的标识符（DOI/arXiv/PMID）")
      return
    }
    setBusy(true)
    setNotice("")
    try {
      const value = await onImport?.(importable)
      const message = typeof value === "string" ? value : ""
      setNotice(message !== "" ? message : `已提交 ${importable.length} 条`)
      setSelected([])
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "导入失败")
    } finally {
      setBusy(false)
    }
  }

  return (
    <DetailSection
      id={pane}
      title={`${label} ${edges.length}`}
      open={open}
      onOpenChange={onOpenChange}
      actions={
        <>
          {edges.length > 0 ? (
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() => setSelected(allSelected ? [] : edges.map((edge) => edge.id))}
            >
              {allSelected ? "取消全选" : "全选"}
            </Button>
          ) : null}
          {selected.length > 0 ? (
            <Button
              type="button"
              size="xs"
              variant="secondary"
              disabled={busy}
              onClick={() => void runImport(edges.filter((edge) => selected.includes(edge.id)))}
            >
              加入论文库（{selected.length}）
            </Button>
          ) : null}
        </>
      }
    >
      {edges.length === 0 ? <EmptyLine>{emptyText}</EmptyLine> : null}
      {notice !== "" ? (
        <p role="status" className="pb-1 text-xs text-muted-foreground">
          {notice}
        </p>
      ) : null}
      <div className="flex flex-col" aria-label={label}>
        {edges.map((edge) => {
          const meta = [edge.authors, edge.venue].filter((part) => part !== "").join(" · ")
          const href = doiHref(edge.identifier)
          return (
            <div key={edge.id} className="py-1">
              <div className="flex items-start gap-2">
                <span className="pt-0.5">
                  <Checkbox
                    checked={selected.includes(edge.id)}
                    onCheckedChange={(value) => {
                      setSelected((current) =>
                        value === true
                          ? current.includes(edge.id)
                            ? current
                            : [...current, edge.id]
                          : current.filter((id) => id !== edge.id),
                      )
                    }}
                    aria-label={`选择 ${edge.title}`}
                  />
                </span>
                <button
                  type="button"
                  className="min-w-0 flex-1 rounded-md px-1 py-0.5 text-left hover:bg-muted"
                  onClick={() => {
                    if (edge.paperId !== "" && onOpenPaper !== undefined) onOpenPaper(edge.paperId)
                    else setPeek((current) => (current === edge.id ? null : edge.id))
                  }}
                >
                  <span className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 text-xs break-words">{edge.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{edge.year}</span>
                  </span>
                  {meta !== "" || edge.citedCount > 0 || edge.paperId === "" ? (
                    <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      {meta !== "" ? <span className="break-words">{meta}</span> : null}
                      {edge.citedCount > 0 ? <Badge variant="secondary">被引 {edge.citedCount}</Badge> : null}
                      {edge.paperId === "" ? <Badge variant="outline">库外</Badge> : null}
                    </span>
                  ) : null}
                </button>
              </div>
              {peek === edge.id && edge.paperId === "" ? (
                <div className="flex flex-wrap items-center gap-2 pt-1 pl-6">
                  {href !== null ? (
                    <a href={href} target="_blank" rel="noreferrer" className="font-mono text-xs text-primary">
                      DOI: {edge.identifier}
                    </a>
                  ) : (
                    <span className="text-xs text-muted-foreground">无可导入标识符（缺 DOI/arXiv/PMID）</span>
                  )}
                  {edge.identifier !== "" ? (
                    <Button
                      type="button"
                      size="xs"
                      variant="secondary"
                      disabled={busy}
                      onClick={() => void runImport([edge])}
                    >
                      加入论文库
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </DetailSection>
  )
}

function Neighborhood({
  paper,
  onOpenPaper,
}: {
  paper: PaperDetailData
  onOpenPaper?: (paperId: string) => void
}) {
  if (paper.references.length === 0 && paper.citedBy.length === 0) {
    return <EmptyLine>暂无引用数据</EmptyLine>
  }
  const columns = [
    ["引用", paper.references],
    ["施引", paper.citedBy],
  ] as const
  return (
    <div className="flex flex-col gap-3">
      {columns.map(([label, items]) => (
        <div key={label} className="flex flex-col gap-1">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          {items.length === 0 ? (
            <EmptyLine>暂无</EmptyLine>
          ) : (
            <ul className="flex flex-col">
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="w-full rounded-md px-1 py-1 text-left text-xs break-words hover:bg-muted disabled:hover:bg-transparent"
                    disabled={item.paperId === ""}
                    onClick={() => {
                      if (item.paperId !== "") onOpenPaper?.(item.paperId)
                    }}
                  >
                    {item.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}

function NotesSection({
  paper,
  open,
  onOpenChange,
  commit,
  onSaveNote,
  onDeleteNote,
}: {
  paper: PaperDetailData
  open: boolean
  onOpenChange: (open: boolean) => void
  commit: PaperCommit
  onSaveNote?: (note: PaperNote) => PaperActionResult
  onDeleteNote?: (id: string) => PaperActionResult
}) {
  const [draft, setDraft] = React.useState<{ id?: string; title: string; content: string } | null>(null)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState("")
  const [confirmId, setConfirmId] = React.useState<string | null>(null)

  const save = async () => {
    if (draft === null || draft.content.trim() === "" || busy) return
    const note: PaperNote = {
      id: draft.id ?? `note-${crypto.randomUUID()}`,
      title: draft.title.trim() || noteTitle(draft.content),
      content: draft.content.trim(),
    }
    setBusy(true)
    setError("")
    const failure = await commit(
      (current) => ({
        ...current,
        notes:
          draft.id === undefined
            ? [note, ...current.notes.filter((item) => item.id !== note.id)]
            : current.notes.map((item) => (item.id === note.id ? note : item)),
      }),
      onSaveNote ? () => onSaveNote(note) : undefined,
    )
    setBusy(false)
    if (failure === "") setDraft(null)
    else setError(`保存失败：${failure}（草稿已保留，可重试）`)
  }

  const remove = async (id: string) => {
    setBusy(true)
    setError("")
    const failure = await commit(
      (current) => ({ ...current, notes: current.notes.filter((item) => item.id !== id) }),
      onDeleteNote ? () => onDeleteNote(id) : undefined,
    )
    setBusy(false)
    setConfirmId(null)
    if (failure !== "") setError(`删除失败：${failure}`)
  }

  return (
    <DetailSection
      id="notes"
      title="笔记"
      summary={`${paper.notes.length} 条`}
      open={open}
      onOpenChange={onOpenChange}
      actions={
        draft === null ? (
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => setDraft({ title: "", content: "" })}
          >
            <Plus />
            新建
          </Button>
        ) : null
      }
    >
      {draft !== null ? (
        <div className="mb-2 flex flex-col gap-2 rounded-lg border bg-card p-2.5">
          <Input
            aria-label="笔记标题"
            placeholder="笔记标题（留空自动取正文首行）"
            value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}
          />
          <Textarea
            aria-label="笔记内容"
            rows={5}
            placeholder="笔记内容（Markdown 纯文本）…"
            value={draft.content}
            onChange={(event) => setDraft({ ...draft, content: event.target.value })}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="xs" disabled={busy || draft.content.trim() === ""} onClick={() => void save()}>
              保存
            </Button>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              onClick={() => {
                setDraft(null)
                setError("")
              }}
            >
              取消
            </Button>
          </div>
        </div>
      ) : null}
      {error !== "" ? (
        <p role="alert" className="pb-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {paper.notes.length === 0 && draft === null ? (
        <EmptyLine>暂无笔记。可新建阅读笔记。</EmptyLine>
      ) : (
        <div className="flex flex-col gap-2">
          {paper.notes.map((note) => (
            <div key={note.id} className="rounded-lg border bg-card p-2.5">
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-xs font-semibold">{note.title || "阅读笔记"}</span>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  aria-label="编辑笔记"
                  onClick={() => setDraft({ id: note.id, title: note.title, content: note.content })}
                >
                  编辑
                </Button>
                {confirmId === note.id ? (
                  <>
                    <span className="text-xs text-muted-foreground">删除后无法恢复，确认？</span>
                    <Button
                      type="button"
                      size="xs"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => void remove(note.id)}
                    >
                      确认删除
                    </Button>
                    <Button type="button" size="xs" variant="ghost" disabled={busy} onClick={() => setConfirmId(null)}>
                      取消
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    size="icon-xs"
                    variant="ghost"
                    aria-label="删除笔记"
                    onClick={() => {
                      setError("")
                      setConfirmId(note.id)
                    }}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">{note.content.length} 字</p>
              <p className="mt-1 text-xs leading-relaxed whitespace-pre-wrap break-words text-muted-foreground">
                {note.content}
              </p>
            </div>
          ))}
        </div>
      )}
    </DetailSection>
  )
}

function AttachmentsSection({
  paper,
  open,
  onOpenChange,
  commit,
  onOpenAttachment,
  onAttachLocal,
}: {
  paper: PaperDetailData
  open: boolean
  onOpenChange: (open: boolean) => void
  commit: PaperCommit
  onOpenAttachment?: (attachment: PaperAttachment) => void
  onAttachLocal?: (path: string) => PaperActionResult
}) {
  const [path, setPath] = React.useState("")
  const [error, setError] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const sorted = [...paper.attachments].sort((a, b) => Number(b.kind === "pdf") - Number(a.kind === "pdf"))

  const attach = async () => {
    const trimmed = path.trim()
    if (trimmed === "") {
      setError("请填写本地 PDF 的完整路径")
      return
    }
    if (busy) return
    const name = trimmed.split(/[\\/]/).pop() || trimmed
    const attachment: PaperAttachment = {
      id: `file-${crypto.randomUUID()}`,
      name,
      mime: "application/pdf",
      sizeLabel: "",
      kind: "pdf",
      openable: true,
      reason: "",
    }
    setBusy(true)
    setError("")
    const failure = await commit(
      (current) => ({
        ...current,
        hasPdf: true,
        attachments: [attachment, ...current.attachments],
      }),
      onAttachLocal ? () => onAttachLocal(trimmed) : undefined,
    )
    setBusy(false)
    if (failure === "") setPath("")
    else setError(failure)
  }

  return (
    <DetailSection
      id="attachments"
      title="附件"
      summary={`${paper.attachments.length} 个`}
      open={open}
      onOpenChange={onOpenChange}
    >
      {sorted.length === 0 ? <EmptyLine>暂无附件</EmptyLine> : null}
      <div className="flex flex-col">
        {sorted.map((attachment) => {
          const Icon = attachmentIcon(attachment.kind)
          const meta = [attachment.mime, attachment.sizeLabel, attachment.reason].filter((part) => part !== "").join(" · ")
          return (
            <button
              key={attachment.id}
              type="button"
              className="flex items-baseline gap-2 rounded-md px-1 py-1.5 text-left hover:bg-muted disabled:opacity-60"
              disabled={!attachment.openable}
              onClick={() => onOpenAttachment?.(attachment)}
            >
              <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-xs">{attachment.name}</span>
              {meta !== "" ? <span className="shrink-0 text-xs text-muted-foreground">{meta}</span> : null}
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1 basis-48">
          <Input
            aria-label="本地 PDF 路径"
            placeholder="例如 D:\papers\article.pdf"
            value={path}
            onChange={(event) => setPath(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                void attach()
              }
            }}
          />
        </div>
        <Button type="button" size="xs" disabled={busy} onClick={() => void attach()}>
          {busy ? "关联中…" : "关联本地 PDF"}
        </Button>
        {error !== "" ? (
          <p role="alert" className="basis-full text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    </DetailSection>
  )
}

function RelatedSection({
  paper,
  open,
  onOpenChange,
  commit,
  onOpenPaper,
  onAddRelated,
  onRemoveRelated,
}: {
  paper: PaperDetailData
  open: boolean
  onOpenChange: (open: boolean) => void
  commit: PaperCommit
  onOpenPaper?: (paperId: string) => void
  onAddRelated?: (id: string) => PaperActionResult
  onRemoveRelated?: (id: string) => PaperActionResult
}) {
  const [target, setTarget] = React.useState("")
  const [error, setError] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const trimmed = target.trim()

  const add = async () => {
    if (trimmed === "" || trimmed === paper.id || busy) return
    setBusy(true)
    setError("")
    const failure = await commit(
      (current) =>
        current.related.some((item) => item.id === trimmed)
          ? current
          : {
              ...current,
              related: [...current.related, { id: trimmed, title: trimmed, year: "" }],
            },
      onAddRelated ? () => onAddRelated(trimmed) : undefined,
    )
    setBusy(false)
    if (failure === "") setTarget("")
    else setError(failure)
  }

  return (
    <DetailSection
      id="related"
      title="相关"
      summary={`${paper.related.length} 条`}
      open={open}
      onOpenChange={onOpenChange}
      actions={
        <>
          <div className="w-36">
            <Input
              aria-label="相关条目的条目 ID"
              placeholder={`条目 ID（≠${paper.id}）`}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  void add()
                }
              }}
            />
          </div>
          <Button
            type="button"
            size="xs"
            variant="secondary"
            disabled={busy || trimmed === "" || trimmed === paper.id}
            onClick={() => void add()}
          >
            <Plus />
            相关
          </Button>
        </>
      }
    >
      {error !== "" ? (
        <p role="alert" className="pb-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {paper.related.length === 0 ? <EmptyLine>暂无相关条目。可按条目 ID 手动关联。</EmptyLine> : null}
      <div className="flex flex-col">
        {paper.related.map((item) => (
          <div key={item.id} className="flex items-center gap-2 py-1">
            <button
              type="button"
              className="min-w-0 flex-1 rounded-md px-1 py-1 text-left text-xs break-words hover:bg-muted"
              onClick={() => onOpenPaper?.(item.id)}
            >
              {item.title}
            </button>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{item.year}</span>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="移除相关"
              onClick={() => {
                void commit(
                  (current) => ({ ...current, related: current.related.filter((related) => related.id !== item.id) }),
                  onRemoveRelated ? () => onRemoveRelated(item.id) : undefined,
                )
              }}
            >
              <X />
            </Button>
          </div>
        ))}
      </div>
    </DetailSection>
  )
}

function TagsSection({
  paper,
  open,
  onOpenChange,
  commit,
  onAddTag,
  onRemoveTag,
}: {
  paper: PaperDetailData
  open: boolean
  onOpenChange: (open: boolean) => void
  commit: PaperCommit
  onAddTag?: (labels: string[]) => PaperActionResult
  onRemoveTag?: (id: string) => PaperActionResult
}) {
  const [draft, setDraft] = React.useState("")
  const [error, setError] = React.useState("")

  const addLabels = async (labels: string[]) => {
    const fresh = labels.filter((label) => !paper.tags.some((tag) => tag.id === label))
    if (fresh.length === 0) {
      setError(labels.length > 0 ? "标签已存在" : "")
      return
    }
    const failure = await commit(
      (current) => ({
        ...current,
        tags: [
          ...current.tags,
          ...fresh
            .filter((label) => !current.tags.some((tag) => tag.id === label))
            .map((label) => ({ id: label, label })),
        ],
      }),
      onAddTag ? () => onAddTag(fresh) : undefined,
    )
    if (failure === "") {
      setDraft("")
      setError("")
    } else setError(failure)
  }

  return (
    <DetailSection
      id="tags"
      title="标签"
      summary={`${paper.tags.length} 个`}
      open={open}
      onOpenChange={onOpenChange}
      actions={
        <>
          <div className="w-36">
            <Input
              aria-label="添加标签"
              placeholder="添加标签…（可粘贴多个）"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault()
                  void addLabels(splitTags(draft))
                }
              }}
              onPaste={(event) => {
                const parts = splitTags(event.clipboardData.getData("text"))
                if (parts.length > 1) {
                  event.preventDefault()
                  void addLabels(parts)
                }
              }}
            />
          </div>
          <Button
            type="button"
            size="xs"
            variant="secondary"
            disabled={draft.trim() === ""}
            aria-label="确认添加标签"
            onClick={() => void addLabels(splitTags(draft))}
          >
            <Plus />
            标签
          </Button>
        </>
      }
    >
      {error !== "" ? (
        <p role="alert" className="pb-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {paper.tags.length === 0 ? <EmptyLine>暂无标签。添加标签后可快速筛选与归类。</EmptyLine> : null}
      <div className="flex flex-wrap gap-1.5" aria-label="论文标签">
        {paper.tags.map((tag) => (
          <span key={tag.id} className="inline-flex items-center gap-0.5">
            <Badge variant="secondary">{tag.label}</Badge>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={`移除标签 ${tag.label}`}
              onClick={() => {
                void commit(
                  (current) => ({ ...current, tags: current.tags.filter((item) => item.id !== tag.id) }),
                  onRemoveTag ? () => onRemoveTag(tag.id) : undefined,
                )
              }}
            >
              <X />
            </Button>
          </span>
        ))}
      </div>
    </DetailSection>
  )
}

function CitationDialog({
  paper,
  onClose,
  onExport,
}: {
  paper: PaperDetailData
  onClose: () => void
  onExport?: (format: "bibtex" | "ris") => PaperActionResult
}) {
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const [notice, setNotice] = React.useState("")
  const line = buildCitationLine(paper)

  React.useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      event.stopPropagation()
      onClose()
    }
    document.addEventListener("keydown", onKey, true)
    return () => document.removeEventListener("keydown", onKey, true)
  }, [onClose])

  const exportFile = (format: "bibtex" | "ris") => {
    void onExport?.(format)
    const data = format === "bibtex" ? paper.bibtex : paper.ris
    if (data.trim() === "") {
      setNotice("导出结果为空")
      return
    }
    downloadText(`paper-${paper.id}.${format === "ris" ? "ris" : "bib"}`, data)
    setNotice(format === "bibtex" ? "已下载 BibTeX" : "已下载 RIS")
  }

  const copy = () => {
    if (line === "") {
      setNotice("（元数据不足，无法生成题录）")
      return
    }
    if (navigator.clipboard === undefined) {
      setNotice("当前环境不支持剪贴板写入")
      return
    }
    void navigator.clipboard.writeText(line).then(
      () => setNotice("题录已复制到剪贴板"),
      () => setNotice("复制失败"),
    )
  }

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-background/80 p-3">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="引文"
        tabIndex={-1}
        className="flex w-full max-w-md flex-col gap-3 rounded-xl border bg-card p-4 shadow-lg outline-none"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">引文</h3>
          <Button type="button" size="icon-xs" variant="ghost" aria-label="关闭引文" onClick={onClose}>
            <X />
          </Button>
        </div>
        <p className="text-sm break-words">{line === "" ? "（元数据不足，无法生成题录）" : line}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          题录按字段拼成简式。BibTeX 与 RIS 使用这条目准备好的导出文本。
        </p>
        {notice !== "" ? (
          <p role="status" className="text-xs text-muted-foreground">
            {notice}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="xs" variant="secondary" disabled={line === ""} onClick={copy}>
            <Copy />
            复制题录
          </Button>
          <Button type="button" size="xs" variant="secondary" onClick={() => exportFile("bibtex")}>
            <Download />
            BibTeX
          </Button>
          <Button type="button" size="xs" variant="secondary" onClick={() => exportFile("ris")}>
            <Download />
            RIS
          </Button>
        </div>
      </div>
    </div>
  )
}

export function PaperDetailBody({
  paper,
  pending = false,
  notice = "",
  commit,
  onRead,
  onOpenPaper,
  onImportCitations,
  onSaveNote,
  onDeleteNote,
  onOpenAttachment,
  onAttachLocal,
  onAddRelated,
  onRemoveRelated,
  onAddTag,
  onRemoveTag,
  onTitleChange,
  onFieldChange,
  onCreatorsChange,
  onAbstractChange,
  onExport,
  graph,
  paths,
}: {
  paper: PaperDetailData
  pending?: boolean
  notice?: string
  commit: PaperCommit
  onRead?: () => void
  onOpenPaper?: (paperId: string) => void
  onImportCitations?: (items: PaperCitationEdge[]) => PaperActionResult
  onSaveNote?: (note: PaperNote) => PaperActionResult
  onDeleteNote?: (id: string) => PaperActionResult
  onOpenAttachment?: (attachment: PaperAttachment) => void
  onAttachLocal?: (path: string) => PaperActionResult
  onAddRelated?: (id: string) => PaperActionResult
  onRemoveRelated?: (id: string) => PaperActionResult
  onAddTag?: (labels: string[]) => PaperActionResult
  onRemoveTag?: (id: string) => PaperActionResult
  onTitleChange?: (title: string) => PaperActionResult
  onFieldChange?: (key: string, value: string) => PaperActionResult
  onCreatorsChange?: (names: string[]) => PaperActionResult
  onAbstractChange?: (value: string) => PaperActionResult
  onExport?: (format: "bibtex" | "ris") => PaperActionResult
  graph?: React.ReactNode
  paths?: React.ReactNode
}) {
  const [citationOpen, setCitationOpen] = React.useState(false)
  const [expanded, setExpanded] = React.useState<PaperDetailPaneId[]>(["journal", "info", "abstract"])
  const [banner, setBanner] = React.useState("")
  const steps = paperPipelineSteps(paper.stage, paper.hasPdf, paper.hasWiki)
  const creatorLine = `${paper.creators.join("；")}${paper.year === "" ? "" : ` (${paper.year})`}`

  React.useEffect(() => {
    setCitationOpen(false)
    setBanner("")
  }, [paper.id])

  const setPane = (id: PaperDetailPaneId, next: boolean) => {
    setExpanded((current) =>
      next ? (current.includes(id) ? current : [...current, id]) : current.filter((item) => item !== id),
    )
  }

  const saveTitle = (next: string) => {
    void commit(
      (current) => ({ ...current, title: next }),
      onTitleChange ? () => onTitleChange(next) : undefined,
    ).then((error) => setBanner(error))
  }

  return (
    <div data-slot="paper-detail-body" className="relative flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b px-3.5 pt-2.5 pb-3">
        <EditableText label="标题" variant="title" value={paper.title} onSave={saveTitle} />
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <p className="min-w-0 flex-1 text-xs break-words text-muted-foreground tabular-nums">{creatorLine}</p>
          <Button type="button" size="xs" variant="outline" onClick={onRead}>
            <BookOpen />
            全文阅读
          </Button>
          <Button type="button" size="xs" variant="outline" onClick={() => setCitationOpen(true)}>
            <ListOrdered />
            引文
          </Button>
        </div>
        <ol aria-label="处理进度" className="relative mt-3.5 flex list-none">
          <span aria-hidden className="absolute top-1.5 right-3 left-3 h-px bg-border" />
          {steps.map((step) => (
            <li
              key={step.id}
              data-done={step.done ? "true" : "false"}
              data-current={step.current ? "true" : "false"}
              className="relative z-10 flex min-w-0 flex-1 flex-col items-center gap-1.5"
            >
              <span
                className={cn(
                  "size-3.5 rounded-full border",
                  step.done || step.current ? "border-primary bg-primary" : "border-border bg-background",
                  step.current && "ring-2 ring-primary/30",
                )}
              />
              <span
                className={cn(
                  "max-w-full truncate px-0.5 text-center text-xs",
                  step.done || step.current ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                {step.label}
              </span>
            </li>
          ))}
        </ol>
        {pending ? (
          <p role="status" className="pt-2 text-xs text-muted-foreground">
            正在刷新…
          </p>
        ) : null}
        {notice !== "" ? (
          <p role="status" className="pt-2 text-xs text-warning">
            {notice}
          </p>
        ) : null}
        {banner !== "" ? (
          <p role="alert" className="pt-2 text-xs text-destructive">
            {banner}
          </p>
        ) : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <JournalSection paper={paper} open={expanded.includes("journal")} onOpenChange={(next) => setPane("journal", next)} />
        <InfoSection
          paper={paper}
          open={expanded.includes("info")}
          onOpenChange={(next) => setPane("info", next)}
          commit={commit}
          onFieldChange={onFieldChange}
          onCreatorsChange={onCreatorsChange}
        />
        <AbstractSection
          paper={paper}
          open={expanded.includes("abstract")}
          onOpenChange={(next) => setPane("abstract", next)}
          commit={commit}
          onAbstractChange={onAbstractChange}
        />
        <CitationSection
          pane="references"
          label="引用"
          edges={paper.references}
          emptyText="当前缓存暂无引用记录。"
          listKey={paper.id}
          open={expanded.includes("references")}
          onOpenChange={(next) => setPane("references", next)}
          onOpenPaper={onOpenPaper}
          onImport={onImportCitations}
        />
        <CitationSection
          pane="citedby"
          label="施引"
          edges={paper.citedBy}
          emptyText="当前缓存暂无施引记录。"
          listKey={`${paper.id}:cited`}
          open={expanded.includes("citedby")}
          onOpenChange={(next) => setPane("citedby", next)}
          onOpenPaper={onOpenPaper}
          onImport={onImportCitations}
        />
        <DetailSection
          id="graph"
          title="引用图"
          open={expanded.includes("graph")}
          onOpenChange={(next) => setPane("graph", next)}
        >
          {graph ?? <Neighborhood paper={paper} onOpenPaper={onOpenPaper} />}
        </DetailSection>
        <DetailSection
          id="paths"
          title="路径"
          summary={`${paper.paths.length} 条`}
          open={expanded.includes("paths")}
          onOpenChange={(next) => setPane("paths", next)}
        >
          {paths ??
            (paper.paths.length === 0 ? (
              <EmptyLine>暂无路径数据</EmptyLine>
            ) : (
              <ol className="flex flex-col gap-1.5">
                {paper.paths.map((path, index) => (
                  <li key={`${index}-${path}`} className="flex gap-2 text-xs">
                    <span className="text-muted-foreground tabular-nums">{index + 1}</span>
                    <span className="min-w-0 break-words">{path}</span>
                  </li>
                ))}
              </ol>
            ))}
        </DetailSection>
        <NotesSection
          paper={paper}
          open={expanded.includes("notes")}
          onOpenChange={(next) => setPane("notes", next)}
          commit={commit}
          onSaveNote={onSaveNote}
          onDeleteNote={onDeleteNote}
        />
        <AttachmentsSection
          paper={paper}
          open={expanded.includes("attachments")}
          onOpenChange={(next) => setPane("attachments", next)}
          commit={commit}
          onOpenAttachment={onOpenAttachment}
          onAttachLocal={onAttachLocal}
        />
        <RelatedSection
          paper={paper}
          open={expanded.includes("related")}
          onOpenChange={(next) => setPane("related", next)}
          commit={commit}
          onOpenPaper={onOpenPaper}
          onAddRelated={onAddRelated}
          onRemoveRelated={onRemoveRelated}
        />
        <TagsSection
          paper={paper}
          open={expanded.includes("tags")}
          onOpenChange={(next) => setPane("tags", next)}
          commit={commit}
          onAddTag={onAddTag}
          onRemoveTag={onRemoveTag}
        />
      </div>
      {citationOpen ? (
        <CitationDialog paper={paper} onClose={() => setCitationOpen(false)} onExport={onExport} />
      ) : null}
    </div>
  )
}
