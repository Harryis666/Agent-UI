"use client"

import * as React from "react"
import {
  ChevronDownIcon,
  FileCode2Icon,
  FileTextIcon,
  GlobeIcon,
  MessageCircleQuestionIcon,
  SearchIcon,
  TerminalIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/registry/ui/code-block"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/registry/ui/collapsible"

export type ToolCallStatus =
  | "running"
  | "approval-requested"
  | "completed"
  | "denied"
  | "error"

export type ToolCallDecision = "allow-once" | "allow-session" | "deny"

export interface ToolCallDiffLine {
  text: string
  variant?: "default" | "added" | "removed" | "highlighted"
}

export type ToolCallPresentation =
  | "generic"
  | "read"
  | "search"
  | "web"
  | "command"
  | "edit"
  | "question"

/** 线上工具名到行种类。未登记的名字走通用卡。 */
const TOOL_NAME_PRESENTATION: Record<string, ToolCallPresentation> = {
  read: "read",
  grep: "search",
  glob: "search",
  bash: "command",
  edit: "edit",
  write: "edit",
  apply_patch: "edit",
  web_search: "web",
  web_fetch: "web",
  ask_user_question: "question",
}

export function resolveToolPresentation(toolName: string): ToolCallPresentation {
  return TOOL_NAME_PRESENTATION[toolName] ?? "generic"
}

export interface ToolCallSearchHit {
  path: string
  line?: number
  snippet: string
}

export interface ToolCallWebResult {
  title: string
  url: string
  snippet?: string
}

export interface ToolCallQuestion {
  prompt: string
  options?: string[]
  answer?: string
}

export interface ToolCallCardProps
  extends Omit<React.ComponentProps<"div">, "title"> {
  /** 工具机器名，如 edit_file / run_command / query_db */
  toolName: string
  /** 人类可读主标题，如 "修改 session.ts 连接池超时配置" */
  title?: string
  status: ToolCallStatus
  /** 执行耗时文案，如 "420ms" */
  duration?: string
  /**
   * 展示种类。缺省时按 toolName 分发：read、grep、bash、edit、web_search、ask_user_question。
   * 未登记的名字走 generic。
   */
  presentation?: ToolCallPresentation
  /** 目标文件路径（用于 Diff 与读取视图） */
  filePath?: string
  startLine?: number
  readEndLine?: number
  readExcerpt?: string
  searchQuery?: string
  searchHits?: ToolCallSearchHit[]
  webQuery?: string
  webResults?: ToolCallWebResult[]
  questions?: ToolCallQuestion[]
  diffLines?: ToolCallDiffLine[]
  /** 终端命令与输出（用于命令执行与审批视图） */
  command?: string
  terminalOutput?: string
  exitCode?: number
  /** 通用结构化入参 / 出参（用于 API / MCP 工具调用） */
  input?: unknown
  output?: unknown
  errorMessage?: string
  /** 默认是否展开详情面板（审批态与报错态默认展开） */
  defaultOpen?: boolean
  /** 审批闸门回调：拒绝 / 允许一次 / 本会话始终允许 */
  onDecision?: (decision: ToolCallDecision) => void
}

function formatJsonValue(value: unknown): string {
  if (typeof value === "string") return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

function presentationIcon(presentation: ToolCallPresentation): LucideIcon {
  switch (presentation) {
    case "read":
      return FileTextIcon
    case "search":
      return SearchIcon
    case "web":
      return GlobeIcon
    case "command":
      return TerminalIcon
    case "edit":
      return FileCode2Icon
    case "question":
      return MessageCircleQuestionIcon
    case "generic":
      return WrenchIcon
    default: {
      const unhandled: never = presentation
      return unhandled
    }
  }
}

function DiffPreview({
  filePath,
  toolName,
  startLine,
  diffLines,
}: {
  filePath?: string
  toolName: string
  startLine: number
  diffLines: ToolCallDiffLine[]
}) {
  return (
    <CodeBlock size="sm">
      <CodeBlockHeader>
        <CodeBlockTitle>
          <FileCode2Icon />
          <span>{filePath ?? toolName}</span>
        </CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={diffLines.map((line) => line.text).join("\n")} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers startLine={startLine}>
        {diffLines.map((line, idx) => (
          <CodeBlockLine key={idx} variant={line.variant}>
            {line.text}
          </CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  )
}

function CommandPreview({
  command,
  terminalOutput,
  exitCode,
}: {
  command?: string
  terminalOutput?: string
  exitCode?: number
}) {
  if (!command && !terminalOutput) return null
  return (
    <div
      data-theme="mono"
      className="flex flex-col gap-1.5 rounded-xl border bg-muted/45 p-3 font-mono text-xs"
    >
      {command ? (
        <div className="flex items-center justify-between gap-2 text-foreground">
          <span className="truncate">$ {command}</span>
          {typeof exitCode === "number" ? (
            <span
              className={cn(
                "shrink-0 tabular-nums",
                exitCode === 0 ? "text-success" : "text-destructive"
              )}
            >
              exit {exitCode}
            </span>
          ) : null}
        </div>
      ) : null}
      {terminalOutput ? (
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-muted-foreground">
          {terminalOutput}
        </pre>
      ) : null}
    </div>
  )
}

function PresentationBody({
  presentation,
  toolName,
  filePath,
  startLine,
  readEndLine,
  readExcerpt,
  searchQuery,
  searchHits,
  webQuery,
  webResults,
  questions,
  diffLines,
  command,
  terminalOutput,
  exitCode,
  input,
  output,
}: {
  presentation: ToolCallPresentation
  toolName: string
  filePath?: string
  startLine: number
  readEndLine?: number
  readExcerpt?: string
  searchQuery?: string
  searchHits?: ToolCallSearchHit[]
  webQuery?: string
  webResults?: ToolCallWebResult[]
  questions?: ToolCallQuestion[]
  diffLines?: ToolCallDiffLine[]
  command?: string
  terminalOutput?: string
  exitCode?: number
  input?: unknown
  output?: unknown
}) {
  const view = (() => {
  switch (presentation) {
    case "read":
      return (
        <div className="flex flex-col gap-2">
          {filePath ? (
            <p className="truncate font-mono text-xs text-foreground">
              {filePath}
              {readEndLine !== undefined ? (
                <span className="text-muted-foreground tabular-nums">
                  {" "}
                  :{startLine}–{readEndLine}
                </span>
              ) : null}
            </p>
          ) : null}
          {readExcerpt ? (
            <pre className="max-h-40 overflow-auto rounded-xl border bg-muted/35 p-2.5 font-mono text-xs whitespace-pre-wrap text-foreground">
              {readExcerpt}
            </pre>
          ) : null}
        </div>
      )
    case "search":
      return (
        <div className="flex flex-col gap-2">
          {searchQuery ? (
            <p className="text-xs text-muted-foreground">
              查询 <span className="font-mono text-foreground">{searchQuery}</span>
            </p>
          ) : null}
          <ul className="flex flex-col gap-1.5">
            {(searchHits ?? []).map((hit, index) => (
              <li key={`${hit.path}-${index}`} className="min-w-0 rounded-lg border bg-muted/30 px-2.5 py-1.5">
                <p className="truncate font-mono text-xs text-foreground">
                  {hit.path}
                  {hit.line !== undefined ? (
                    <span className="text-muted-foreground tabular-nums">:{hit.line}</span>
                  ) : null}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{hit.snippet}</p>
              </li>
            ))}
          </ul>
        </div>
      )
    case "web":
      return (
        <div className="flex flex-col gap-2">
          {webQuery ? (
            <p className="truncate text-xs text-muted-foreground">
              检索 <span className="text-foreground">{webQuery}</span>
            </p>
          ) : null}
          <ul className="flex flex-col gap-1.5">
            {(webResults ?? []).map((result) => (
              <li key={result.url} className="min-w-0">
                <a
                  href={result.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-xs font-medium text-info underline-offset-2 hover:underline"
                >
                  {result.title}
                </a>
                <p className="truncate font-mono text-xs text-muted-foreground">{result.url}</p>
                {result.snippet ? (
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{result.snippet}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      )
    case "question":
      return (
        <ul className="flex flex-col gap-2">
          {(questions ?? []).map((question, index) => (
            <li key={`${question.prompt}-${index}`} className="min-w-0 rounded-lg border bg-muted/30 px-2.5 py-2">
              <p className="text-xs font-medium break-words">{question.prompt}</p>
              {question.options && question.options.length > 0 ? (
                <p className="mt-1 text-xs break-words text-muted-foreground">
                  {question.options.join(" · ")}
                </p>
              ) : null}
              {question.answer ? (
                <p className="mt-1 text-xs text-foreground">已选 {question.answer}</p>
              ) : (
                <p className="mt-1 text-xs text-warning">等待回答</p>
              )}
            </li>
          ))}
        </ul>
      )
    case "command":
      return (
        <CommandPreview
          {...(command === undefined ? {} : { command })}
          {...(terminalOutput === undefined ? {} : { terminalOutput })}
          {...(exitCode === undefined ? {} : { exitCode })}
        />
      )
    case "edit":
      return diffLines && diffLines.length > 0 ? (
        <DiffPreview
          toolName={toolName}
          startLine={startLine}
          diffLines={diffLines}
          {...(filePath === undefined ? {} : { filePath })}
        />
      ) : null
    case "generic":
      return (
        <>
          {diffLines && diffLines.length > 0 ? (
            <DiffPreview
              toolName={toolName}
              startLine={startLine}
              diffLines={diffLines}
              {...(filePath === undefined ? {} : { filePath })}
            />
          ) : null}
          <CommandPreview
            {...(command === undefined ? {} : { command })}
            {...(terminalOutput === undefined ? {} : { terminalOutput })}
            {...(exitCode === undefined ? {} : { exitCode })}
          />
        </>
      )
    default: {
      const unhandled: never = presentation
      return unhandled
    }
  }
  })()
  return (
    <>
      {view}
      <IoPanels input={input} output={output} />
    </>
  )
}

function humanizeToolName(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

const MOBIUS_PATH =
  "M28 14C33 5 47 5 47 14C47 23 33 23 28 14C23 5 9 5 9 14C9 23 23 23 28 14Z"

export function MobiusMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 56 28"
      aria-hidden
      className={cn("h-3.5 w-7 shrink-0", className)}
      fill="none"
    >
      <path d={MOBIUS_PATH} stroke="currentColor" strokeWidth="2.75" opacity="0.18" />
      <path
        d={MOBIUS_PATH}
        pathLength={100}
        stroke="currentColor"
        strokeWidth="2.75"
        strokeLinecap="round"
        strokeDasharray="14 86"
        className="fx-thinking-comet motion-reduce:animate-none"
        style={{ animationDuration: "1.25s" }}
      />
    </svg>
  )
}

function IoPanels({ input, output }: { input?: unknown; output?: unknown }) {
  if (input === undefined && output === undefined) return null
  return (
    <div className="grid grid-cols-1 gap-2.5">
      {input !== undefined ? (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">入参 (Input)</span>
          <pre className="max-h-36 overflow-auto rounded-xl border bg-muted/35 p-2.5 font-mono text-xs leading-relaxed text-foreground">
            {formatJsonValue(input)}
          </pre>
        </div>
      ) : null}
      {output !== undefined ? (
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">返回结果 (Output)</span>
          <pre className="max-h-36 overflow-auto rounded-xl border bg-muted/35 p-2.5 font-mono text-xs leading-relaxed text-foreground">
            {formatJsonValue(output)}
          </pre>
        </div>
      ) : null}
    </div>
  )
}

const ROW_LABEL: Record<ToolCallPresentation, string> = {
  read: "Read",
  search: "Grep",
  web: "Web",
  command: "Bash",
  edit: "Edit",
  question: "Ask",
  generic: "Tool",
}

export function ToolCallCard({
  toolName,
  title,
  status,
  duration,
  presentation,
  filePath,
  startLine = 1,
  readEndLine,
  readExcerpt,
  searchQuery,
  searchHits,
  webQuery,
  webResults,
  questions,
  diffLines,
  command,
  terminalOutput,
  exitCode,
  input,
  output,
  errorMessage,
  defaultOpen,
  onDecision,
  className,
  ...props
}: ToolCallCardProps) {
  const resolved = presentation ?? resolveToolPresentation(toolName)
  const isApproval = status === "approval-requested"
  const isError = status === "error"
  const isRunning = status === "running"
  const hasBody =
    isApproval ||
    Boolean(diffLines?.length) ||
    Boolean(command) ||
    Boolean(terminalOutput) ||
    Boolean(readExcerpt) ||
    Boolean(searchQuery) ||
    Boolean(searchHits?.length) ||
    Boolean(webQuery) ||
    Boolean(webResults?.length) ||
    Boolean(questions?.length) ||
    input !== undefined ||
    output !== undefined ||
    Boolean(errorMessage)

  const [open, setOpen] = React.useState<boolean>(
    defaultOpen ?? (isApproval || isError)
  )

  // 当状态流转到待审批或报错时自动展开，方便用户第一时间决策
  React.useEffect(() => {
    if (isApproval || isError) setOpen(true)
  }, [isApproval, isError])

  const diffStats = React.useMemo(() => {
    if (!diffLines?.length) return null
    let added = 0
    let removed = 0
    for (const line of diffLines) {
      if (line.variant === "added") added += 1
      else if (line.variant === "removed") removed += 1
    }
    return { added, removed }
  }, [diffLines])

  const LeadingIcon =
    resolved === "generic"
      ? diffLines?.length
        ? FileCode2Icon
        : command
          ? TerminalIcon
          : WrenchIcon
      : presentationIcon(resolved)

  const rowLabel = resolved === "generic" ? humanizeToolName(toolName) : ROW_LABEL[resolved]
  const summary =
    filePath ||
    searchQuery ||
    webQuery ||
    command ||
    questions?.[0]?.prompt ||
    title ||
    (typeof output === "string" ? output : "")
  const summaryIsPath = Boolean(filePath) && summary === filePath

  return (
    <div
      data-slot="tool-call-card"
      data-status={status}
      data-tool={toolName}
      {...(duration ? { "data-duration": duration } : {})}
      className={cn(
        "w-full max-w-full min-w-0 text-xs text-muted-foreground",
        isError && "text-destructive",
        isApproval && "text-warning",
        className
      )}
      {...props}
    >
      <Collapsible open={open} onOpenChange={setOpen} className="group/tool">
        <CollapsibleTrigger
          disabled={!hasBody}
          className={cn(
            "flex h-6 w-full min-w-0 items-center gap-1.5 rounded-md text-left text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring",
            hasBody && "cursor-pointer"
          )}
        >
          <span className={cn("relative flex h-4 shrink-0 items-center", isRunning ? "w-7" : "w-4")}>
            {isRunning ? (
              <MobiusMark
                className={cn(
                  "text-info",
                  hasBody && "transition-opacity group-hover/tool:opacity-0 group-focus-visible/tool:opacity-0"
                )}
              />
            ) : (
              <LeadingIcon
                aria-hidden
                className={cn(
                  "size-4",
                  hasBody &&
                    (open
                      ? "opacity-0"
                      : "opacity-100 transition-opacity group-hover/tool:opacity-0 group-focus-visible/tool:opacity-0")
                )}
              />
            )}
            {hasBody ? (
              <ChevronDownIcon
                aria-hidden
                className={cn(
                  "absolute inset-0 size-4 transition-opacity",
                  open
                    ? "rotate-180 opacity-100"
                    : "opacity-0 group-hover/tool:opacity-100 group-focus-visible/tool:opacity-100"
                )}
              />
            ) : null}
          </span>
          <span
            className={cn(
              "shrink-0 text-foreground",
              isRunning && "fx-thinking-shimmer motion-reduce:animate-none"
            )}
          >
            {rowLabel}
          </span>
          {summary ? (
            <>
              <span aria-hidden className="size-0.5 shrink-0 rounded-full bg-current" />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate",
                  summaryIsPath && "underline decoration-dotted underline-offset-4",
                  isRunning && "fx-thinking-shimmer motion-reduce:animate-none"
                )}
              >
                {summary}
              </span>
            </>
          ) : (
            <span
              className={cn(
                "min-w-0 flex-1 truncate font-mono",
                isRunning && "fx-thinking-shimmer motion-reduce:animate-none"
              )}
            >
              {toolName}
            </span>
          )}
          {diffStats && (diffStats.added > 0 || diffStats.removed > 0) ? (
            <span className="flex shrink-0 items-center gap-1 font-mono text-xs tabular-nums text-muted-foreground">
              {diffStats.added > 0 ? (
                <span className="group-hover/tool:text-success group-data-[state=open]/tool:text-success">
                  +{diffStats.added}
                </span>
              ) : null}
              {diffStats.removed > 0 ? (
                <span className="group-hover/tool:text-destructive group-data-[state=open]/tool:text-destructive">
                  -{diffStats.removed}
                </span>
              ) : null}
            </span>
          ) : null}
        </CollapsibleTrigger>

        {hasBody && (
          <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
            <div className="mt-1 flex flex-col gap-2 rounded-2xl border bg-muted/30 px-3 py-2">
              <PresentationBody
                presentation={resolved}
                {...(questions === undefined ? {} : { questions })}
                toolName={toolName}
                startLine={startLine}
                {...(filePath === undefined ? {} : { filePath })}
                {...(readEndLine === undefined ? {} : { readEndLine })}
                {...(readExcerpt === undefined ? {} : { readExcerpt })}
                {...(searchQuery === undefined ? {} : { searchQuery })}
                {...(searchHits === undefined ? {} : { searchHits })}
                {...(webQuery === undefined ? {} : { webQuery })}
                {...(webResults === undefined ? {} : { webResults })}
                {...(diffLines === undefined ? {} : { diffLines })}
                {...(command === undefined ? {} : { command })}
                {...(terminalOutput === undefined ? {} : { terminalOutput })}
                {...(exitCode === undefined ? {} : { exitCode })}
                input={input}
                output={output}
              />

              {/* 错误信息告警块 */}
              {errorMessage && (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
                  {errorMessage}
                </div>
              )}

              {/* 5. 高危工具调用内联三态审批闸门 */}
              {isApproval && onDecision && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning/30 bg-background px-3 py-2">
                  <span className="text-xs text-muted-foreground">
                    该操作将写入本地环境或执行外部命令，请确认权限：
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => onDecision("deny")}
                    >
                      拒绝
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="xs"
                      onClick={() => onDecision("allow-session")}
                    >
                      本会话始终允许
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      onClick={() => onDecision("allow-once")}
                    >
                      允许执行
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </CollapsibleContent>
        )}
      </Collapsible>
    </div>
  )
}
