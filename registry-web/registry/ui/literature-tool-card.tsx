"use client"

import * as React from "react"
import {
  AlertTriangleIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  FileScanIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"
import { Button } from "@/registry/ui/button"
import type { ToolCallDecision } from "@/registry/ui/tool-call-card"
import { Spinner } from "@/registry/ui/spinner"

export type LiteratureToolVariant = "search" | "parse" | "read" | "audit"

export type LiteratureToolStatus = "waiting_approval" | "running" | "completed" | "error"

export interface LiteratureSearchHitPreview {
  paperId?: string
  sourceId?: string
  title: string
  year?: number
  venue?: string
  hasPdf?: boolean
  citationCount?: number
}

export interface LiteratureAuditIssue {
  line: number
  reason: string
  excerpt: string
}

export interface LiteratureToolMeta {
  variant: LiteratureToolVariant
  toolName: string
  title: string
  approvalId?: string
  status: LiteratureToolStatus
  duration?: string
  degraded?: boolean
  degradedReason?: string
  errorMessage?: string
  /** search 变体元数据 */
  query?: string
  totalHits?: number
  sourcesChecked?: string[]
  hits?: LiteratureSearchHitPreview[]
  /** parse / read 变体元数据 */
  paperTitle?: string
  parseEngine?: "mineru" | "pdfjs" | "abstract"
  pageRange?: string
  anchorCount?: number
  passagePreview?: string
  /** audit 变体元数据 */
  checkedClaims?: number
  passedClaims?: number
  issues?: LiteratureAuditIssue[]
}

export interface LiteratureToolCardProps {
  meta: LiteratureToolMeta
  defaultOpen?: boolean
  onDecision?: (approvalId: string, decision: ToolCallDecision) => void
  onOpenSource?: (sourceId: string) => void
  onSelectPaper?: (paperId: string) => void
  className?: string
}

const VARIANT_ICON = {
  search: SearchIcon,
  parse: FileScanIcon,
  read: BookOpenIcon,
  audit: ShieldCheckIcon,
} as const

const ENGINE_BADGE = {
  mineru: { label: "MinerU 版面精排", cls: "bg-success/12 text-success" },
  pdfjs: { label: "PDF.js 页级提取", cls: "bg-info/12 text-info" },
  abstract: { label: "仅题录摘要", cls: "bg-warning/15 text-warning" },
} as const

function summaryPill(meta: LiteratureToolMeta): string | null {
  if (meta.status === "waiting_approval") return "等待审批"
  if (meta.status === "running") return "执行中"
  if (meta.status === "error") return "调用失败"
  switch (meta.variant) {
    case "search":
      return meta.totalHits !== undefined ? `命中 ${meta.totalHits} 篇` : null
    case "parse":
    case "read":
      return meta.anchorCount !== undefined
        ? `${meta.anchorCount} 个证据块`
        : meta.pageRange ?? null
    case "audit":
      return meta.checkedClaims !== undefined && meta.passedClaims !== undefined
        ? `核验 ${meta.passedClaims}/${meta.checkedClaims}`
        : null
  }
}

function LiteratureToolCard({
  meta,
  defaultOpen,
  onSelectPaper,
  onOpenSource,
  onDecision,
  className,
}: LiteratureToolCardProps) {
  const [open, setOpen] = React.useState(
    defaultOpen ?? (meta.status === "error" || (meta.issues?.length ?? 0) > 0)
  )
  const approvalId = meta.status === "waiting_approval" && meta.approvalId?.trim() ? meta.approvalId : null
  const Icon = VARIANT_ICON[meta.variant]
  const pill = summaryPill(meta)
  const passRatio =
    meta.checkedClaims && meta.checkedClaims > 0 && meta.passedClaims !== undefined
      ? Math.round((meta.passedClaims / meta.checkedClaims) * 100)
      : null

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      data-slot="literature-tool-card"
      data-variant={meta.variant}
      data-status={meta.status}
      className={cn(
        "@container/litcard w-full min-w-0 overflow-hidden rounded-xl border bg-card text-card-foreground shadow-2xs transition-colors",
        meta.status === "error"
          ? "border-destructive/45"
          : meta.degraded
            ? "border-warning/40"
            : "border-border/80",
        className
      )}
    >
      <CollapsibleTrigger className="flex w-full min-w-0 cursor-pointer flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left outline-none transition-colors hover:bg-muted/45 focus-visible:ring-2 focus-visible:ring-ring/50">
        <span className="flex min-w-36 flex-1 items-center gap-2">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            {meta.status === "running" ? (
              <Spinner className="size-3.5 text-info" />
            ) : (
              <Icon aria-hidden className="size-3.5" />
            )}
          </span>
          <span className="truncate text-xs font-medium text-card-foreground">
            {meta.title}
          </span>
          {meta.query ? (
            <code className="hidden max-w-44 truncate rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground @lg/litcard:inline">
              {meta.query}
            </code>
          ) : null}
        </span>

        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {meta.parseEngine ? (
            <span
              className={cn(
                "hidden rounded-full px-2 py-0.5 text-xs font-medium @md/litcard:inline-flex",
                ENGINE_BADGE[meta.parseEngine].cls
              )}
            >
              {ENGINE_BADGE[meta.parseEngine].label}
            </span>
          ) : null}

          {meta.degraded ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">
              <AlertTriangleIcon aria-hidden className="size-3" />
              降级
            </span>
          ) : null}

          {pill ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
                meta.status === "error"
                  ? "bg-destructive/15 text-destructive"
                  : meta.status === "waiting_approval"
                    ? "bg-warning/15 text-warning"
                    : meta.status === "running"
                    ? "bg-info/15 text-info"
                    : "bg-success/12 text-success"
              )}
            >
              {meta.status === "completed" ? (
                <CheckCircle2Icon aria-hidden className="size-3" />
              ) : null}
              {pill}
            </span>
          ) : null}

          {meta.duration ? (
            <span className="hidden font-mono text-xs tabular-nums text-muted-foreground md:inline">
              {meta.duration}
            </span>
          ) : null}

          <ChevronDownIcon
            aria-hidden
            className={cn(
              "size-3.5 text-muted-foreground transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </span>
      </CollapsibleTrigger>

      {approvalId && onDecision && (
        <div data-slot="literature-approval" className="flex flex-wrap justify-end gap-2 border-t border-border px-3 py-2">
          <Button type="button" size="xs" variant="outline" onClick={() => onDecision(approvalId, "deny")}>拒绝</Button>
          <Button type="button" size="xs" onClick={() => onDecision(approvalId, "allow-once")}>允许一次</Button>
        </div>
      )}
      <CollapsibleContent className="border-t border-border/60 bg-muted/25 px-3.5 py-3">
        <div className="flex flex-col gap-2.5 text-xs">
          {meta.degraded && meta.degradedReason ? (
            <p
              role="status"
              className="flex items-start gap-2 rounded-lg border border-warning/35 bg-warning/10 px-2.5 py-2 text-xs/relaxed text-foreground"
            >
              <AlertTriangleIcon
                aria-hidden
                className="mt-0.5 size-3.5 shrink-0 text-warning"
              />
              <span>{meta.degradedReason}</span>
            </p>
          ) : null}

          {meta.errorMessage ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/35 bg-destructive/10 px-2.5 py-2 text-xs/relaxed text-destructive"
            >
              {meta.errorMessage}
            </p>
          ) : null}

          {meta.variant === "search" && meta.hits && meta.hits.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {meta.hits.map((hit, index) => {
                const { paperId, sourceId } = hit
                const activate = paperId && onSelectPaper ? () => onSelectPaper(paperId)
                  : !paperId && sourceId && onOpenSource ? () => onOpenSource(sourceId) : null
                return (
                <li key={paperId ? `paper-${paperId}` : sourceId ? `source-${sourceId}` : index} className="list-none">
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-card px-2.5 py-2">
                    <div className="min-w-0 flex-1">
                      {activate ? (
                        <button
                          type="button"
                          onClick={activate}
                          className="block w-full cursor-pointer truncate text-left font-medium text-card-foreground hover:text-primary"
                        >
                          {hit.title}
                        </button>
                      ) : (
                        <p className="truncate font-medium text-card-foreground">
                          {hit.title}
                        </p>
                      )}
                      <p className="truncate text-muted-foreground">
                        {[hit.year, hit.venue, hit.citationCount !== undefined ? `被引 ${hit.citationCount}` : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-md px-1.5 py-0.5 font-mono text-xs",
                        hit.hasPdf
                          ? "bg-success/12 text-success"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {hit.hasPdf ? "OA PDF" : "仅题录"}
                    </span>
                  </div>
                </li>
                )
              })}
            </ul>
          ) : null}

          {(meta.variant === "parse" || meta.variant === "read") &&
          (meta.paperTitle || meta.passagePreview) ? (
            <div className="flex flex-col gap-1.5 rounded-lg border border-border/60 bg-card p-2.5">
              {meta.paperTitle ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-card-foreground">
                    {meta.paperTitle}
                  </span>
                  {meta.pageRange ? (
                    <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
                      {meta.pageRange}
                    </span>
                  ) : null}
                </div>
              ) : null}
              {meta.passagePreview ? (
                <p className="line-clamp-3 text-xs/relaxed text-muted-foreground">
                  {meta.passagePreview}
                </p>
              ) : null}
            </div>
          ) : null}

          {meta.variant === "audit" && passRatio !== null ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between tabular-nums">
                <span className="text-muted-foreground">证据锚点核验通过率</span>
                <span className="font-semibold text-card-foreground">
                  {passRatio}%（{meta.passedClaims}/{meta.checkedClaims}）
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <span
                  style={{ width: `${passRatio}%` }}
                  className={cn(
                    "block h-full rounded-full",
                    passRatio === 100 ? "bg-success" : "bg-warning"
                  )}
                />
              </div>
              {meta.issues && meta.issues.length > 0 ? (
                <ul className="flex flex-col gap-1 pt-0.5">
                  {meta.issues.map((issue, idx) => (
                    <li
                      key={`${issue.line}-${idx}`}
                      className="list-none rounded-md border border-warning/35 bg-card px-2.5 py-1.5 text-foreground"
                    >
                      <span className="font-mono text-warning tabular-nums">
                        第 {issue.line} 行 · {issue.reason}：
                      </span>
                      <span className="text-muted-foreground">{issue.excerpt}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
            <span>{meta.toolName}</span>
            {meta.sourcesChecked && meta.sourcesChecked.length > 0 ? (
              <span>数据源：{meta.sourcesChecked.join(" / ")}</span>
            ) : null}
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

export { LiteratureToolCard }
