"use client"

import * as React from "react"
import { lexer, type Token, type Tokens } from "marked"

import {
  displayMathOnly,
  mathAtomIndexOf,
  protectMath,
  protectTableCitationPipes,
  restoreMath,
  type MathAtoms,
} from "@/registry/lib/markdown-source"
import { cn } from "@/registry/lib/utils"
import { MathTex } from "@/registry/ui/math-tex"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"

/**
 * 只读 Markdown 渲染。
 *
 * 移植文献仓 `src/ui/vendor/zhunxing/markdown/renderer.tsx` 与预览壳 `MarkdownView`：
 * GFM 词法树变成 React 节点，不注入 HTML，远程图片默认关闭，公式走 KaTeX。
 * ArcMD（https://github.com/Ciao1019/ArcMD）是纯 Go / MyGo 原生编辑器，没有
 * HTML、JS 或 WebView，不能当作本组件的运行时。这里包的是文献仓已经在用的 Web 渲染核。
 */

const CITATION = /\[\[paper:([^\]|]+)\|([^\]]*)\]\]/gu

type MarkdownViewProps = {
  source: string
  /** 为 true 时才加载 http(s) 图片。默认只显示替代文本。 */
  allowRemoteImages?: boolean
  /**
   * 标题视觉层级偏移。0 表示 `#` 仍是 h1。
   * 文献仓右栏预览用 3，让窄栏里的一级标题从 h4 起排。
   */
  headingOffset?: number
  /** 显示「预览 / 源码」切换。源码只读，不改写原文。 */
  sourceToggle?: boolean
  className?: string
}

function safeHref(href: string | undefined): string | undefined {
  return typeof href === "string" && /^https?:\/\//i.test(href) ? href : undefined
}

function headingLevel(depth: number, offset: number): 1 | 2 | 3 | 4 | 5 | 6 {
  const base = Math.min(Math.max(depth, 1), 6)
  const shifted = Math.min(Math.max(base + offset, 1), 6)
  if (
    shifted === 1 ||
    shifted === 2 ||
    shifted === 3 ||
    shifted === 4 ||
    shifted === 5 ||
    shifted === 6
  ) {
    return shifted
  }
  return 6
}

function renderCitationText(value: string, keyPrefix: string): React.ReactNode {
  const parts: React.ReactNode[] = []
  const source = value
  const expression = new RegExp(CITATION.source, "gu")
  let last = 0
  let match: RegExpExecArray | null
  while ((match = expression.exec(source)) !== null) {
    if (match.index > last) parts.push(source.slice(last, match.index))
    const id = match[1] ?? ""
    const label = match[2] ?? ""
    parts.push(
      <span
        key={`${keyPrefix}:cite:${match.index}`}
        data-slot="markdown-citation"
        title={id}
        className="mx-0.5 inline-flex rounded-md bg-secondary px-1.5 py-0.5 align-baseline text-xs text-secondary-foreground"
      >
        {label || id}
      </span>
    )
    last = match.index + match[0].length
  }
  if (parts.length === 0) return source
  if (last < source.length) parts.push(source.slice(last))
  return parts
}

function renderMathText(
  value: string,
  atoms: MathAtoms,
  keyPrefix: string
): React.ReactNode {
  const parts = String(value ?? "").split(new RegExp(`(${atoms.tokenSource})`, "gu"))
  return parts.map((part, index) => {
    const atomIndex = mathAtomIndexOf(part, atoms)
    if (atomIndex !== null) {
      const atom = atoms[atomIndex]
      if (atom !== undefined) {
        return (
          <MathTex
            key={`${keyPrefix}:math:${index}`}
            tex={atom.tex}
            display={atom.display}
          />
        )
      }
    }
    if (part === "") return null
    const restored = restoreMath(part, atoms)
    return (
      <React.Fragment key={`${keyPrefix}:text:${index}`}>
        {renderCitationText(restored, `${keyPrefix}:${index}`)}
      </React.Fragment>
    )
  })
}

const HEADING_TAG = {
  1: "h1",
  2: "h2",
  3: "h3",
  4: "h4",
  5: "h5",
  6: "h6",
} as const

function renderToken(
  token: Token,
  key: string,
  atoms: MathAtoms,
  options: { allowRemoteImages: boolean; headingOffset: number }
): React.ReactNode {
  switch (token.type) {
    case "space":
    case "def":
      return null
    case "heading": {
      const depth = Math.min(Math.max(token.depth, 1), 6)
      const level = headingLevel(token.depth, options.headingOffset)
      const Tag = HEADING_TAG[level]
      return (
        <Tag
          key={key}
          data-md-depth={options.headingOffset === 0 ? undefined : depth}
          className="m-0 font-medium"
        >
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </Tag>
      )
    }
    case "paragraph": {
      const only = displayMathOnly(token.text, atoms)
      if (only !== null) {
        return (
          <div key={key} data-slot="markdown-math-paragraph">
            <MathTex tex={only.tex} display />
          </div>
        )
      }
      return (
        <p key={key} className="m-0">
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </p>
      )
    }
    case "text":
      return token.tokens ? (
        <React.Fragment key={key}>
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </React.Fragment>
      ) : (
        <React.Fragment key={key}>
          {renderMathText(token.text, atoms, key)}
        </React.Fragment>
      )
    case "escape":
      return (
        <React.Fragment key={key}>{restoreMath(token.text, atoms)}</React.Fragment>
      )
    case "strong":
      return <strong key={key}>{renderTokens(token.tokens ?? [], key, atoms, options)}</strong>
    case "em":
      return <em key={key}>{renderTokens(token.tokens ?? [], key, atoms, options)}</em>
    case "del":
      return <del key={key}>{renderTokens(token.tokens ?? [], key, atoms, options)}</del>
    case "codespan":
      return (
        <code
          key={key}
          className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-foreground"
        >
          {restoreMath(token.text, atoms)}
        </code>
      )
    case "br":
      return <br key={key} />
    case "hr":
      return <hr key={key} className="border-border" />
    case "code":
      return (
        <pre
          key={key}
          data-slot="markdown-code"
          data-lang={token.lang || undefined}
          className="m-0 overflow-x-auto rounded-lg bg-muted/70 p-3 font-mono text-xs text-foreground"
        >
          <code>{restoreMath(token.text, atoms)}</code>
        </pre>
      )
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="m-0 border-s-2 border-border ps-3 text-muted-foreground"
        >
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </blockquote>
      )
    case "link": {
      const href = safeHref(token.href)
      const children = renderTokens(token.tokens ?? [], key, atoms, options)
      return href ? (
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noreferrer noopener"
          className="underline underline-offset-4"
        >
          {children}
        </a>
      ) : (
        <span key={key} title={token.href}>
          {children}
        </span>
      )
    }
    case "image": {
      const href = safeHref(token.href)
      const alt = restoreMath(token.text, atoms) || "图片"
      if (options.allowRemoteImages && href !== undefined) {
        return (
          // 远程图只有调用方显式打开才请求，并带 no-referrer。
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={key}
            src={href}
            alt={alt}
            title={token.href}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-auto max-w-full rounded-lg"
          />
        )
      }
      return (
        <span key={key} data-slot="markdown-image" title={token.href} className="text-muted-foreground">
          {alt}
        </span>
      )
    }
    case "list": {
      const items = token.items.map((item: Tokens.ListItem, index: number) => (
        <li
          key={`${key}:${index}`}
          className={item.task ? "list-none" : undefined}
        >
          {renderTokens(item.tokens ?? [], `${key}:${index}`, atoms, options)}
        </li>
      ))
      if (token.ordered) {
        const start =
          typeof token.start === "number" && token.start !== 1 ? token.start : undefined
        return (
          <ol key={key} start={start} className="m-0 list-decimal ps-5">
            {items}
          </ol>
        )
      }
      return (
        <ul key={key} className="m-0 list-disc ps-5">
          {items}
        </ul>
      )
    }
    case "list_item":
      return (
        <React.Fragment key={key}>
          {renderTokens(token.tokens ?? [], key, atoms, options)}
        </React.Fragment>
      )
    case "table":
      return (
        <div key={key} data-slot="markdown-table" className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                {token.header.map((cell: Tokens.TableCell, index: number) => (
                  <th
                    key={`${key}:h:${index}`}
                    className={alignClass(cell.align ?? token.align[index] ?? null)}
                  >
                    {renderTokens(cell.tokens, `${key}:h:${index}`, atoms, options)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {token.rows.map((row: Tokens.TableCell[], rowIndex: number) => (
                <tr key={`${key}:${rowIndex}`}>
                  {row.map((cell: Tokens.TableCell, index: number) => (
                    <td
                      key={`${key}:${rowIndex}:${index}`}
                      className={alignClass(cell.align ?? token.align[index] ?? null)}
                    >
                      {renderTokens(
                        cell.tokens,
                        `${key}:${rowIndex}:${index}`,
                        atoms,
                        options
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case "checkbox":
      return (
        <input
          key={key}
          type="checkbox"
          checked={token.checked}
          disabled
          readOnly
          aria-label={token.checked ? "已完成" : "未完成"}
          className="me-2 align-middle"
        />
      )
    case "html":
      return (
        <span key={key}>{restoreMath(token.text || token.raw, atoms)}</span>
      )
    default:
      return (
        <span key={key}>{restoreMath(rawOf(token), atoms)}</span>
      )
  }
}

function rawOf(token: Token): string {
  if ("raw" in token && typeof token.raw === "string") return token.raw
  if ("text" in token && typeof token.text === "string") return token.text
  return ""
}

function alignClass(align: "left" | "center" | "right" | null): string {
  const position =
    align === "center" ? "text-center" : align === "right" ? "text-right" : "text-left"
  return cn(
    "border-b border-border px-2 py-1.5 align-top font-normal",
    position
  )
}

function renderTokens(
  tokens: Token[],
  prefix: string,
  atoms: MathAtoms,
  options: { allowRemoteImages: boolean; headingOffset: number }
): React.ReactNode[] {
  let offset = 0
  const nodes: React.ReactNode[] = []
  for (const token of tokens) {
    const key = `${prefix}:${offset}:${token.type}`
    offset += "raw" in token && typeof token.raw === "string" ? token.raw.length : 0
    const node = renderToken(token, key, atoms, options)
    if (node !== null && node !== undefined) nodes.push(node)
  }
  return nodes
}

function renderMarkdown(
  source: string,
  options: { allowRemoteImages: boolean; headingOffset: number }
): React.ReactNode {
  const { text, atoms } = protectMath(protectTableCitationPipes(source))
  const tokens = lexer(text, { gfm: true }) as Token[]
  return renderTokens(tokens, "md", atoms, options)
}

function guardLocalLinks(event: React.MouseEvent<HTMLElement>) {
  const target = event.target
  if (!(target instanceof Element)) return
  const anchor = target.closest("a")
  if (!anchor) return
  const href = anchor.getAttribute("href") ?? ""
  if (href === "" || href.startsWith("#")) event.preventDefault()
}

function MarkdownView({
  source,
  allowRemoteImages = false,
  headingOffset = 0,
  sourceToggle = false,
  className,
}: MarkdownViewProps) {
  const [mode, setMode] = React.useState<"preview" | "source">("preview")
  const offset = Number.isFinite(headingOffset) ? Math.trunc(headingOffset) : 0
  const body = React.useMemo(
    () =>
      renderMarkdown(source, {
        allowRemoteImages,
        headingOffset: offset,
      }),
    [allowRemoteImages, offset, source]
  )
  const lineCount = source.split(/\r?\n/u).length
  const empty = source.trim() === ""

  return (
    <div data-slot="markdown-view" className={cn("flex min-w-0 flex-col gap-3", className)}>
      {sourceToggle ? (
        <div className="flex items-center justify-between gap-3">
          <span className="tabular-nums text-xs text-muted-foreground">
            {lineCount.toLocaleString("zh-CN")} 行
          </span>
          <div className="w-36">
            <SegmentedControl
              aria-label="Markdown 显示方式"
              selectedKeys={new Set([mode])}
              onSelectionChange={(keys) => {
                const next = keys.values().next().value
                if (next === "preview" || next === "source") setMode(next)
              }}
            >
              <SegmentedControlItem id="preview">预览</SegmentedControlItem>
              <SegmentedControlItem id="source">源码</SegmentedControlItem>
            </SegmentedControl>
          </div>
        </div>
      ) : null}
      {empty ? (
        <p className="m-0 text-sm text-muted-foreground">没有可渲染的 Markdown。</p>
      ) : mode === "source" && sourceToggle ? (
        <pre
          data-slot="markdown-source"
          className="m-0 overflow-x-auto whitespace-pre-wrap rounded-lg bg-muted/70 p-3 font-mono text-xs text-foreground"
        >
          {source}
        </pre>
      ) : (
        <article
          data-slot="markdown-view-body"
          className="prose-cjk flex min-w-0 flex-col gap-3 text-sm text-foreground"
          onClick={guardLocalLinks}
        >
          {body}
        </article>
      )}
    </div>
  )
}

export type { MarkdownViewProps }
export { MarkdownView }
