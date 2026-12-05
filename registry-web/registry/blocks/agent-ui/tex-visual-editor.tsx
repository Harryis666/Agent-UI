"use client"

import * as React from "react"

import {
  parseInlines,
  parseTexDocument,
  previewMath,
  replaceRange,
  resolveTexPath,
  type TexArg,
  type TexBlock,
  type TexDocument,
  type TexInline,
} from "@/registry/lib/tex-document"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Label } from "@/registry/ui/label"
import { MathTex } from "@/registry/ui/math-tex"

/**
 * 可视化 TeX 编辑。
 *
 * 包的是文献仓 `TexReadableEditor` 的可复用契约，不是整间论文工作室：
 * `.tex` 仍是唯一原文，纸面只是投影，保存通过字节区间写回。
 * 导言、题头、章节、公式、列表、三线表、插图路径和源码岛可以改。
 * 多文件只在调用方传入 `files` 时展开 `\input` / `\include`。
 * 不读参考文献库，不接审阅建议，也不编译 PDF。
 */

const CLASS_PRESETS = [
  "article",
  "ctexart",
  "IEEEtran",
  "acmart",
  "elsarticle",
  "revtex4-2",
  "llncs",
]

const INSERTS = [
  { id: "section", label: "章节", snippet: "\\section{新章节}\n" },
  { id: "paragraph", label: "段落", snippet: "在这里写下一段。\n" },
  { id: "equation", label: "公式", snippet: "\\begin{equation}\n  \n\\end{equation}\n" },
  { id: "list", label: "列表", snippet: "\\begin{itemize}\n  \\item \n\\end{itemize}\n" },
  {
    id: "table",
    label: "三线表",
    snippet:
      "\\begin{tabular}{ll}\n\\toprule\n项目 & 取值 \\\\\n\\midrule\n甲 & 1 \\\\\n\\bottomrule\n\\end{tabular}\n",
  },
] as const

const SYMBOLS = [
  "\\frac{}{}",
  "\\sqrt{}",
  "\\sum",
  "\\int",
  "\\partial",
  "\\alpha",
  "\\beta",
  "\\rho",
  "\\nabla",
  "\\cdot",
  "\\leq",
  "\\rightarrow",
]

const TEX_SKELETON = `\\documentclass{article}
\\usepackage{amsmath}
\\usepackage{booktabs}
\\begin{document}

\\section{引言}

\\end{document}
`

type TexVisualEditorProps = {
  source: string
  path?: string
  files?: Readonly<Record<string, string>>
  onChange?: (next: string) => void
  onChangeFile?: (file: string, next: string) => void
  onSave?: () => void
  className?: string
}

type EditState = {
  start: number
  end: number
  draft: string
  math: boolean
  display: boolean
  environment: string
  label: string
}

function TexVisualEditor({
  source,
  path = "main.tex",
  files,
  onChange,
  onChangeFile,
  onSave,
  className,
}: TexVisualEditorProps) {
  const sourceId = React.useId()
  const [viewPath, setViewPath] = React.useState(path)
  const fileNames = [path, ...Object.keys(files ?? {}).filter((name) => name !== path)]
  const activeFile = fileNames.includes(viewPath) ? viewPath : path
  const activeSource = activeFile === path ? source : (files?.[activeFile] ?? "")
  const lineCount = source.split(/\r?\n/u).length

  const commitFile = (file: string, next: string) => {
    if (file === path) onChange?.(next)
    else onChangeFile?.(file, next)
  }

  return (
    <div
      data-slot="block-tex-visual"
      className={cn(
        "@container/tex flex h-[560px] w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-background",
        className
      )}
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key === "s") {
          event.preventDefault()
          onSave?.()
        }
      }}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">可视化 TeX</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{path}</p>
        </div>
        <span className="tabular-nums text-xs text-muted-foreground">
          {lineCount.toLocaleString("zh-CN")} 行
        </span>
      </div>
      <div className="flex min-h-0 flex-1 flex-col @3xl/tex:flex-row">
        <div className="min-h-0 flex-1 overflow-auto">
          <TexSurface
            source={source}
            path={path}
            files={files}
            onChange={onChange}
            onChangeFile={onChangeFile}
            stack={[]}
            variant="entry"
          />
        </div>
        <aside className="flex h-40 w-full shrink-0 flex-col gap-2 overflow-auto border-t p-3 @3xl/tex:h-auto @3xl/tex:w-72 @3xl/tex:border-s @3xl/tex:border-t-0">
          <Label htmlFor={sourceId}>源码</Label>
          {fileNames.length > 1 ? (
            <select
              aria-label="源码文件"
              value={activeFile}
              onChange={(event) => setViewPath(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
            >
              {fileNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          ) : null}
          <p className="text-xs text-muted-foreground">
            纸面和这里改的是同一份字符串。
          </p>
          <TexArea
            id={sourceId}
            rows={12}
            value={activeSource}
            readOnly={activeFile === path ? !onChange : !onChangeFile}
            spellCheck={false}
            aria-label={`${activeFile} 源码`}
            onChange={(event) => commitFile(activeFile, event.target.value)}
          />
        </aside>
      </div>
    </div>
  )
}

function TexSurface({
  source,
  path,
  files,
  onChange,
  onChangeFile,
  stack,
  variant,
}: {
  source: string
  path: string
  files?: Readonly<Record<string, string>>
  onChange?: (next: string) => void
  onChangeFile?: (file: string, next: string) => void
  stack: string[]
  variant: "entry" | "include"
}) {
  const doc = React.useMemo(() => parseTexDocument(source), [source])
  const [editing, setEditing] = React.useState<EditState | null>(null)
  const numbers = React.useMemo(() => headingNumbers(doc.blocks), [doc.blocks])

  React.useEffect(() => {
    setEditing(null)
  }, [source])

  const editable = onChange !== undefined
  const openText = (start: number, end: number, label: string) => {
    setEditing({
      start,
      end,
      draft: source.slice(start, end),
      math: false,
      display: false,
      environment: "inline",
      label,
    })
  }
  const openMath = (
    start: number,
    end: number,
    display: boolean,
    environment: string
  ) => {
    setEditing({
      start,
      end,
      draft: source.slice(start, end),
      math: true,
      display,
      environment,
      label: "公式",
    })
  }
  const saveEdit = (draft: string) => {
    if (!editing || !onChange) return
    onChange(replaceRange(source, editing.start, editing.end, draft))
  }

  if (variant === "entry" && source.trim() === "") {
    return (
      <div className="flex flex-col items-start gap-3 p-4">
        <p className="m-0 text-sm text-muted-foreground">
          还没有 TeX。纸面按源码投影，写回的仍是这一份字符串。
        </p>
        {editable ? (
          <Button type="button" onClick={() => onChange(TEX_SKELETON)}>
            从论文骨架开始
          </Button>
        ) : null}
      </div>
    )
  }

  const editor =
    editing === null ? null : editing.math ? (
      <FormulaEditor
        initial={editing.draft}
        display={editing.display || editing.environment !== "inline"}
        environment={editing.environment}
        onSave={saveEdit}
        onCancel={() => setEditing(null)}
      />
    ) : (
      <DraftEditor
        label={editing.label}
        initial={editing.draft}
        onSave={saveEdit}
        onCancel={() => setEditing(null)}
      />
    )

  const showing = (start: number, end: number) =>
    editing !== null && editing.start === start && editing.end === end

  return (
    <div
      data-slot={variant === "include" ? "tex-included-file" : "tex-paper"}
      data-tex-path={path}
      className="mx-auto flex w-full max-w-prose flex-col gap-5 p-4"
    >
      {variant === "include" ? (
        <p className="m-0 truncate font-mono text-xs text-muted-foreground">{path}</p>
      ) : (
        <PreambleCard source={source} doc={doc} onChange={onChange} />
      )}
      {variant === "entry" ||
      doc.frontmatter.title ||
      doc.frontmatter.author ||
      doc.frontmatter.date ? (
      <header className="group flex flex-col items-center gap-2 text-center">
        <FrontField
          label="题名"
          missingLabel="添加题名"
          command="title"
          arg={doc.frontmatter.title}
          source={source}
          doc={doc}
          onChange={onChange}
          active={showing}
          editor={editor}
          onEdit={() => {
            const arg = doc.frontmatter.title
            if (arg) openText(arg.contentStart, arg.contentEnd, "题名")
          }}
          prominent
          allowInsert={variant === "entry"}
        />
        <div className="flex flex-wrap items-center justify-center gap-3">
          <FrontField
            label="作者"
            missingLabel="添加作者"
            command="author"
            arg={doc.frontmatter.author}
            source={source}
            doc={doc}
            onChange={onChange}
            active={showing}
            editor={editor}
            onEdit={() => {
              const arg = doc.frontmatter.author
              if (arg) openText(arg.contentStart, arg.contentEnd, "作者")
            }}
            allowInsert={variant === "entry"}
          />
          <FrontField
            label="日期"
            missingLabel="添加日期"
            command="date"
            arg={doc.frontmatter.date}
            source={source}
            doc={doc}
            onChange={onChange}
            active={showing}
            editor={editor}
            onEdit={() => {
              const arg = doc.frontmatter.date
              if (arg) openText(arg.contentStart, arg.contentEnd, "日期")
            }}
            allowInsert={variant === "entry"}
          />
        </div>
      </header>
      ) : null}
      <div className="flex flex-col gap-4">
        {doc.blocks.map((block, index) => (
          <BlockView
            key={`${block.kind}-${block.start}`}
            block={block}
            source={source}
            path={path}
            files={files}
            onChangeFile={onChangeFile}
            stack={stack}
            editable={editable}
            number={numbers.get(index) ?? ""}
            showing={showing}
            editor={editor}
            editInside={(start, end) =>
              editing !== null && editing.start >= start && editing.end <= end
            }
            onEditText={openText}
            onEditMath={openMath}
          />
        ))}
      </div>
      {variant === "entry" && editable ? (
        <div className="flex flex-wrap gap-2">
          {INSERTS.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onChange(insertSnippet(source, doc, item.snippet))}
            >
              {item.label}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function BlockView({
  block,
  source,
  path,
  files,
  onChangeFile,
  stack,
  editable,
  number,
  showing,
  editor,
  editInside,
  onEditText,
  onEditMath,
}: {
  block: TexBlock
  source: string
  path: string
  files?: Readonly<Record<string, string>>
  onChangeFile?: (file: string, next: string) => void
  stack: string[]
  editable: boolean
  number: string
  showing: (start: number, end: number) => boolean
  editor: React.ReactNode
  editInside: (start: number, end: number) => boolean
  onEditText: (start: number, end: number, label: string) => void
  onEditMath: (start: number, end: number, display: boolean, environment: string) => void
}) {
  const inlines = (nodes: TexInline[]) => (
    <InlineView nodes={nodes} editable={editable} onEditMath={onEditMath} />
  )
  const node = renderBlockBody()
  return (
    <div className="group flex flex-col gap-1">
      {node}
      {editInside(block.start, block.end) ? editor : null}
    </div>
  )

  function renderBlockBody(): React.ReactNode {
  switch (block.kind) {
    case "heading": {
      const Tag = headingTag(block.level)
      return (
        <div data-tex-block="heading" className="flex flex-col gap-1">
          <Tag className={headingClass(block.level)}>
            {number === "" ? null : (
              <span className="me-2 tabular-nums text-muted-foreground">{number}</span>
            )}
            {inlines(block.inlines)}
          </Tag>
          {editable ? (
            <EditButton
              label="编辑章节"
              onClick={() => onEditText(block.titleStart, block.titleEnd, "章节标题")}
            />
          ) : null}
        </div>
      )
    }
    case "paragraph":
      return (
        <div data-tex-block="paragraph" className="flex flex-col gap-1">
          <p className="m-0 text-sm leading-relaxed">{inlines(block.inlines)}</p>
          {editable ? (
            <EditButton
              label="编辑段落"
              onClick={() => onEditText(block.start, block.end, "段落源码")}
            />
          ) : null}
        </div>
      )
    case "math":
      return (
        <div data-tex-block="math" className="flex flex-col gap-1">
          {showing(block.texStart, block.texEnd) ? null : (
            <MathTex tex={previewMath(block.tex, block.environment)} display />
          )}
          {editable ? (
            <EditButton
              label="改公式"
              onClick={() => onEditMath(block.texStart, block.texEnd, true, block.environment)}
            />
          ) : null}
        </div>
      )
    case "list": {
      const Tag = block.ordered ? "ol" : "ul"
      return (
        <Tag
          data-tex-block="list"
          className={block.ordered ? "m-0 list-decimal ps-5" : "m-0 list-disc ps-5"}
        >
          {block.items.map((item) => (
            <li key={item.start} className="text-sm">
              {inlines(item.inlines)}
              {editable ? (
                <EditButton
                  label="编辑条目"
                  onClick={() => onEditText(item.contentStart, item.contentEnd, "列表条目")}
                />
              ) : null}
            </li>
          ))}
        </Tag>
      )
    }
    case "abstract":
      return (
        <section data-tex-block="abstract" className="flex flex-col gap-1">
          <p className="m-0 text-xs text-muted-foreground">摘要</p>
          <p className="m-0 text-sm leading-relaxed">{inlines(block.inlines)}</p>
          {editable ? (
            <EditButton
              label="编辑摘要"
              onClick={() => onEditText(block.contentStart, block.contentEnd, "摘要")}
            />
          ) : null}
        </section>
      )
    case "quote":
      return (
        <div data-tex-block="quote" className="flex flex-col gap-1">
          <blockquote className="m-0 border-s-2 border-border ps-3 text-sm text-muted-foreground">
            {inlines(block.inlines)}
          </blockquote>
          {editable ? (
            <EditButton
              label="编辑引文"
              onClick={() => onEditText(block.contentStart, block.contentEnd, "引文")}
            />
          ) : null}
        </div>
      )
    case "table":
      return (
        <div data-tex-block="table" className="flex flex-col gap-2">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border-y border-foreground/30 text-sm">
              {block.headerRows > 0 ? (
                <thead>
                  <tr>
                    {block.rows[0]?.cells.map((cell, index) => (
                      <th
                        key={`${cell.start}:${index}`}
                        className={cn(
                          "border-b border-border font-medium",
                          alignClass(block.aligns[index])
                        )}
                      >
                        <CellBody
                          cell={cell}
                          editable={editable}
                          showing={showing(cell.start, cell.end)}
                          onEdit={() => onEditText(cell.start, cell.end, "单元格")}
                          inlines={inlines(cell.inlines)}
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
              ) : null}
              <tbody>
                {block.rows.slice(block.headerRows > 0 ? 1 : 0).map((row) => (
                  <tr key={row.start}>
                    {row.cells.map((cell, index) => (
                      <td
                        key={`${cell.start}:${index}`}
                        className={cn("border-b border-border/60", alignClass(block.aligns[index]))}
                      >
                        <CellBody
                          cell={cell}
                          editable={editable}
                          showing={showing(cell.start, cell.end)}
                          onEdit={() => onEditText(cell.start, cell.end, "单元格")}
                          inlines={inlines(cell.inlines)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption ? (
            <div className="flex flex-col gap-1 text-center text-xs text-muted-foreground">
              <p className="m-0">
                {inlines(parseInlines(source, block.caption.contentStart, block.caption.contentEnd))}
              </p>
              {editable ? (
                <EditButton
                  label="编辑题注"
                  onClick={() =>
                    onEditText(
                      block.caption?.contentStart ?? 0,
                      block.caption?.contentEnd ?? 0,
                      "题注"
                    )
                  }
                />
              ) : null}
            </div>
          ) : null}
        </div>
      )
    case "figure":
      return (
        <figure data-tex-block="figure" className="flex flex-col gap-2">
          <div className="flex min-h-24 items-center justify-center rounded-lg border border-dashed bg-muted/40 px-3 py-6 text-center font-mono text-xs text-muted-foreground">
            {block.asset || "未填写图片路径"}
          </div>
          {editable ? (
            <EditButton
              label="改图片路径"
              onClick={() => onEditText(block.assetStart, block.assetEnd, "图片路径")}
            />
          ) : null}
          {block.caption ? (
            <figcaption className="text-center text-xs text-muted-foreground">
              {inlines(parseInlines(source, block.caption.contentStart, block.caption.contentEnd))}
              {editable ? (
                <EditButton
                  label="编辑题注"
                  onClick={() =>
                    onEditText(block.caption?.contentStart ?? 0, block.caption?.contentEnd ?? 0, "题注")
                  }
                />
              ) : null}
            </figcaption>
          ) : null}
        </figure>
      )
    case "input": {
      const resolved = resolveTexPath(path, block.file)
      const child = resolved ? lookupFile(files, resolved, block.file) : undefined
      if (resolved && child !== undefined && !stack.includes(resolved)) {
        return (
          <TexSurface
            source={child}
            path={resolved}
            files={files}
            onChange={onChangeFile ? (next) => onChangeFile(resolved, next) : undefined}
            onChangeFile={onChangeFile}
            stack={[...stack, path]}
            variant="include"
          />
        )
      }
      return (
        <div data-tex-block="input" className="rounded-lg border border-dashed p-3 text-sm">
          <p className="m-0">未展开的子文件</p>
          <p className="m-0 mt-1 truncate font-mono text-xs text-muted-foreground">
            {block.file}
          </p>
          <p className="m-0 mt-1 text-xs text-muted-foreground">
            把对应 `.tex` 放进 files 后会嵌进纸面。不接受绝对路径、协议和 `..`。
          </p>
        </div>
      )
    }
    case "source":
      return (
        <div data-tex-block="source" className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-3">
          <p className="m-0 text-xs text-muted-foreground">
            {block.label} · {block.reason}
          </p>
          {showing(block.start, block.end) ? null : (
            <pre className="m-0 max-h-40 overflow-auto whitespace-pre-wrap font-mono text-xs text-foreground">
              {source.slice(block.start, block.end)}
            </pre>
          )}
          {editable ? (
            <EditButton
              label="编辑源码岛"
              onClick={() => onEditText(block.start, block.end, "源码岛")}
            />
          ) : null}
        </div>
      )
    default:
      return assertNever(block)
  }
  }
}

function CellBody({
  editable,
  showing,
  onEdit,
  inlines,
}: {
  cell: { start: number; end: number }
  editable: boolean
  showing: boolean
  onEdit: () => void
  inlines: React.ReactNode
}) {
  if (showing) return <span className="text-xs text-muted-foreground">正在编辑</span>
  if (!editable) return <span className="block px-2 py-1.5">{inlines}</span>
  return (
    <button
      type="button"
      className="w-full rounded-md px-2 py-1.5 text-left hover:bg-muted"
      onClick={onEdit}
    >
      {inlines}
    </button>
  )
}

function InlineView({
  nodes,
  editable,
  onEditMath,
}: {
  nodes: TexInline[]
  editable: boolean
  onEditMath: (start: number, end: number, display: boolean, environment: string) => void
}) {
  return nodes.map((node) => {
    switch (node.kind) {
      case "text":
        return <React.Fragment key={`${node.kind}-${node.start}`}>{node.text}</React.Fragment>
      case "break":
        return <br key={`${node.kind}-${node.start}`} />
      case "math": {
        const formula = <MathTex tex={node.tex} display={node.display} />
        if (!editable) {
          return <React.Fragment key={`${node.kind}-${node.start}`}>{formula}</React.Fragment>
        }
        return (
          <button
            key={`${node.kind}-${node.start}`}
            type="button"
            className="inline rounded-md px-0.5 text-left hover:bg-muted"
            aria-label={`编辑公式 ${node.tex}`}
            onClick={() =>
              onEditMath(node.texStart, node.texEnd, node.display, node.display ? "display" : "inline")
            }
          >
            {formula}
          </button>
        )
      }
      case "style":
        return (
          <StyleText key={`${node.kind}-${node.start}`} command={node.command}>
            <InlineView nodes={node.children} editable={editable} onEditMath={onEditMath} />
          </StyleText>
        )
      case "cite":
      case "ref":
        return (
          <span
            key={`${node.kind}-${node.start}`}
            className="mx-0.5 inline-flex rounded-md bg-secondary px-1.5 py-0.5 align-baseline text-xs text-secondary-foreground"
          >
            {node.key}
          </span>
        )
      case "raw":
        return (
          <code
            key={`${node.kind}-${node.start}`}
            className="font-mono text-xs text-muted-foreground"
          >
            {node.text}
          </code>
        )
      default:
        return assertNever(node)
    }
  })
}

function StyleText({
  command,
  children,
}: {
  command: Extract<TexInline, { kind: "style" }>["command"]
  children: React.ReactNode
}) {
  switch (command) {
    case "textbf":
      return <strong>{children}</strong>
    case "emph":
    case "textit":
      return <em>{children}</em>
    case "underline":
      return <span className="underline">{children}</span>
    case "texttt":
      return (
        <code className="rounded-md bg-muted px-1 font-mono text-xs">{children}</code>
      )
    default:
      return assertNever(command)
  }
}

function FrontField({
  label,
  missingLabel,
  command,
  arg,
  source,
  doc,
  onChange,
  active,
  editor,
  onEdit,
  prominent = false,
  allowInsert = true,
}: {
  label: string
  missingLabel: string
  command: "title" | "author" | "date"
  arg: TexArg | null
  source: string
  doc: TexDocument
  onChange?: (next: string) => void
  active: (start: number, end: number) => boolean
  editor: React.ReactNode
  onEdit: () => void
  prominent?: boolean
  allowInsert?: boolean
}) {
  if (arg === null) {
    if (!onChange || !allowInsert) return null
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange(insertFrontmatter(source, doc, command))}
      >
        {missingLabel}
      </Button>
    )
  }
  const nodes = parseInlines(source, arg.contentStart, arg.contentEnd)
  const empty = arg.content.trim() === ""
  return (
    <div className="flex flex-col items-center gap-1">
      {prominent ? (
        <h1 className="m-0 text-xl">
          {empty ? label : <InlineView nodes={nodes} editable={false} onEditMath={() => undefined} />}
        </h1>
      ) : (
        <p className={cn("m-0 text-sm", empty ? "text-muted-foreground" : "text-foreground")}>
          {empty ? label : <InlineView nodes={nodes} editable={false} onEditMath={() => undefined} />}
        </p>
      )}
      {active(arg.contentStart, arg.contentEnd) ? editor : null}
      {onChange ? <EditButton label={`编辑${label}`} onClick={onEdit} /> : null}
    </div>
  )
}

function PreambleCard({
  source,
  doc,
  onChange,
}: {
  source: string
  doc: TexDocument
  onChange?: (next: string) => void
}) {
  const [name, setName] = React.useState("")
  const fieldId = React.useId()
  const current = doc.documentClass?.content ?? ""
  const options = current !== "" && !CLASS_PRESETS.includes(current)
    ? [current, ...CLASS_PRESETS]
    : CLASS_PRESETS

  return (
      <details className="rounded-lg border bg-card p-3">
      <summary className="cursor-pointer text-sm font-medium">导言区</summary>
      <div className="mt-3 flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${fieldId}-class`}>文档类</Label>
          <select
            id={`${fieldId}-class`}
            value={current}
            disabled={!onChange}
            onChange={(event) => {
              const next = event.target.value
              if (!onChange || !isTexName(next)) return
              if (!doc.documentClass) {
                onChange(replaceRange(source, 0, 0, `\\documentclass{${next}}\n`))
                return
              }
              onChange(
                replaceRange(
                  source,
                  doc.documentClass.contentStart,
                  doc.documentClass.contentEnd,
                  next
                )
              )
            }}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
          >
            {current === "" ? <option value="">未声明</option> : null}
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-wrap gap-2">
          {doc.packages.map((pkg) => (
            <span
              key={pkg.start}
              className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs text-secondary-foreground"
            >
              {pkg.content}
              {onChange ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onChange(removeCommand(source, pkg))}
                >
                  移除
                </Button>
              ) : null}
            </span>
          ))}
        </div>
        {onChange ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              const next = name.trim()
              if (!isTexName(next)) return
              if (doc.packages.some((pkg) => pkg.content.split(",").map((item) => item.trim()).includes(next))) {
                setName("")
                return
              }
              onChange(insertPackage(source, doc, next))
              setName("")
            }}
          >
            <Label htmlFor={`${fieldId}-pkg`}>宏包</Label>
            <TexInput
              id={`${fieldId}-pkg`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="booktabs"
              spellCheck={false}
            />
            <Button type="submit" variant="outline" size="sm">
              添加宏包
            </Button>
          </form>
        ) : null}
      </div>
    </details>
  )
}

function DraftEditor({
  label,
  initial,
  onSave,
  onCancel,
}: {
  label: string
  initial: string
  onSave: (value: string) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = React.useState(initial)
  const fieldId = React.useId()
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">
      <Label htmlFor={fieldId}>{label}</Label>
      <TexArea
        id={fieldId}
        rows={4}
        value={draft}
        autoFocus
        spellCheck={false}
        onChange={(event) => setDraft(event.target.value)}
      />
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={() => onSave(draft)}>
          保存
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          取消
        </Button>
      </div>
    </div>
  )
}

function FormulaEditor({
  initial,
  display,
  environment,
  onSave,
  onCancel,
}: {
  initial: string
  display: boolean
  environment: string
  onSave: (value: string) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = React.useState(initial)
  const fieldId = React.useId()
  const areaRef = React.useRef<HTMLTextAreaElement>(null)
  const insertSymbol = (symbol: string) => {
    const area = areaRef.current
    if (area === null) {
      setDraft((value) => value + symbol)
      return
    }
    const start = area.selectionStart
    const end = area.selectionEnd
    const next = `${area.value.slice(0, start)}${symbol}${area.value.slice(end)}`
    setDraft(next)
    const caret = start + symbol.length
    window.setTimeout(() => {
      area.focus()
      area.setSelectionRange(caret, caret)
    }, 0)
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">
      <Label htmlFor={fieldId}>公式源码</Label>
      <div className="flex flex-wrap gap-1" role="toolbar" aria-label="常用数学符号">
        {SYMBOLS.map((symbol) => (
          <button
            key={symbol}
            type="button"
            className="rounded-md border border-border px-2 py-1 font-mono text-xs text-foreground"
            aria-label={`插入 ${symbol}`}
            onClick={() => insertSymbol(symbol)}
          >
            {symbol}
          </button>
        ))}
      </div>
      <TexArea
        ref={areaRef}
        id={fieldId}
        rows={4}
        value={draft}
        autoFocus
        spellCheck={false}
        onChange={(event) => setDraft(event.target.value)}
      />
      <div className="overflow-x-auto rounded-lg bg-muted/40 px-2 py-1">
        <MathTex tex={previewMath(draft, environment)} display={display} />
      </div>
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={() => onSave(draft)}>
          保存公式
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          取消
        </Button>
      </div>
    </div>
  )
}

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
      <Button type="button" variant="ghost" size="xs" onClick={onClick}>
        {label}
      </Button>
    </div>
  )
}

function TexArea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
          "w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-2 font-mono text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50 read-only:bg-muted/40",
        className
      )}
      {...props}
    />
  )
}

function TexInput({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 font-mono text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50",
        className
      )}
      {...props}
    />
  )
}

function headingTag(level: 1 | 2 | 3 | 4): "h1" | "h2" | "h3" | "h4" {
  if (level === 1) return "h1"
  if (level === 2) return "h2"
  if (level === 3) return "h3"
  return "h4"
}

function headingClass(level: 1 | 2 | 3 | 4): string {
  if (level === 1) return "m-0 text-xl"
  if (level === 2) return "m-0 text-lg"
  if (level === 3) return "m-0 text-base"
  return "m-0 text-sm"
}

function alignClass(align: "left" | "center" | "right" | undefined): string {
  if (align === "center") return "text-center"
  if (align === "right") return "text-right"
  return "text-left"
}

function headingNumbers(blocks: TexBlock[]): Map<number, string> {
  const headings = blocks.flatMap((block, index) =>
    block.kind === "heading" && !block.starred ? [{ index, level: block.level }] : []
  )
  const minimum = headings.reduce((min, item) => Math.min(min, item.level), 4)
  const counts = [0, 0, 0, 0]
  const numbers = new Map<number, string>()
  for (const item of headings) {
    const depth = item.level - minimum
    const slot = counts[depth]
    if (slot === undefined) continue
    counts[depth] = slot + 1
    for (let cursor = depth + 1; cursor < counts.length; cursor += 1) counts[cursor] = 0
    numbers.set(item.index, counts.slice(0, depth + 1).join("."))
  }
  return numbers
}

function lookupFile(
  files: Readonly<Record<string, string>> | undefined,
  resolved: string,
  raw: string
): string | undefined {
  if (files === undefined) return undefined
  if (resolved in files) return files[resolved]
  if (raw in files) return files[raw]
  const withExt = raw.endsWith(".tex") ? raw : `${raw}.tex`
  return files[withExt]
}

function insertFrontmatter(source: string, doc: TexDocument, command: string): string {
  const at = doc.beginDocument?.end ?? 0
  const needsBreak = at > 0 && source[at - 1] !== "\n"
  return replaceRange(source, at, at, `${needsBreak ? "\n" : ""}\\${command}{}\n`)
}

function insertSnippet(source: string, doc: TexDocument, snippet: string): string {
  const at = doc.endDocument?.start ?? source.length
  const needsBreak = at > 0 && source[at - 1] !== "\n"
  return replaceRange(source, at, at, `${needsBreak ? "\n" : ""}${snippet}`)
}

function insertPackage(source: string, doc: TexDocument, name: string): string {
  const at = doc.beginDocument?.start ?? source.length
  return replaceRange(source, at, at, `\\usepackage{${name}}\n`)
}

function removeCommand(source: string, arg: TexArg): string {
  let end = arg.end
  if (source[end] === "\r") end += 1
  if (source[end] === "\n") end += 1
  return replaceRange(source, arg.start, end, "")
}

function isTexName(value: string): boolean {
  return /^[A-Za-z][A-Za-z0-9-]*$/u.test(value)
}

function assertNever(value: never): never {
  throw new Error(`未处理的 TeX 节点：${JSON.stringify(value)}`)
}

export type { TexVisualEditorProps }
export { TexVisualEditor }
