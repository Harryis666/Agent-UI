"use client"

import * as React from "react"
import { CheckIcon, SearchIcon, XIcon } from "lucide-react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"
import { Badge } from "@/registry/ui/badge"
import { Button } from "@/registry/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/registry/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/registry/ui/input-group"
import { Input } from "@/registry/ui/input"
import { Kbd } from "@/registry/ui/kbd"
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui/segmented-control"
import { Textarea } from "@/registry/ui/textarea"

type SchemeId = "deck" | "questionnaire" | "form"
type SurveyMode = "" | "map" | "focus"
type DeckStep = "type" | "question" | "seeds" | "review"

interface CanvasSource {
  kind: string
  title: string
}

interface Paper {
  id: string
  title: string
  year: string
}

interface SurveyDraft {
  mode: SurveyMode
  question: string
  title: string
  papers: string[]
}

interface IdeaDraft {
  title: string
  body: string
  score: string
}

const CANVAS_SOURCES: CanvasSource[] = [
  { kind: "Idea", title: "稀疏检索在小语料上还够用吗" },
]

const SURVEY_TYPES: Array<{
  id: Exclude<SurveyMode, "">
  name: string
  en: string
  description: string
  requirement: string
}> = [
  {
    id: "map",
    name: "领域地图",
    en: "Survey map",
    description: "把一个领域的来龙去脉铺开，主干和分支都在图上。",
    requirement: "时间跨度与分支都要覆盖全",
  },
  {
    id: "focus",
    name: "小方向",
    en: "Narrow focus",
    description: "扎进一个具体问题，把最近这一小段的进展尽量收全。",
    requirement: "近期进展几乎不落下",
  },
]

const PAPERS: Paper[] = [
  { id: "karpukhin-2020", title: "Dense Passage Retrieval", year: "2020" },
  { id: "izacard-2021", title: "Leveraging Passage Retrieval", year: "2021" },
  { id: "gao-2023", title: "Precise Zero-Shot Dense Retrieval", year: "2023" },
  { id: "wang-2024", title: "Improving Text Embeddings with LLMs", year: "2024" },
]

const DECK_STEPS: Array<{ id: DeckStep; name: string }> = [
  { id: "type", name: "调研类型" },
  { id: "question", name: "研究问题" },
  { id: "seeds", name: "种子论文" },
  { id: "review", name: "复核" },
]

const ASK_STEPS = DECK_STEPS.filter((step) => step.id !== "review")

function schemeBlurb(id: SchemeId): string {
  switch (id) {
    case "deck":
      return "Literature 调研向导的壳：顶上步骤条，一屏一问。关联对象页已去掉。"
    case "questionnaire":
      return "BoardUI 问卷的交互：数字键单选会自动下一题，多选打勾，步骤胶囊可跳。"
    case "form":
      return "字段少的对象一页交完。用本库 Field，版式接近 Accordee 的窄窗。"
    default: {
      const unreachable: never = id
      return unreachable
    }
  }
}

function paperTitle(id: string): string {
  return PAPERS.find((paper) => paper.id === id)?.title ?? id
}

function surveyType(mode: SurveyMode) {
  return SURVEY_TYPES.find((type) => type.id === mode) ?? null
}

function derivedTitle(question: string): string {
  const line = question
    .split("\n")
    .map((part) => part.trim())
    .find(Boolean)
  if (!line) return ""
  return line.length > 42 ? `${line.slice(0, 42)}…` : line
}

function tighten(text: string): string {
  const line = text.replace(/\s+/g, " ").trim()
  if (!line) return ""
  return line.length > 72 ? `${line.slice(0, 72)}…` : line
}

function CanvasSources({ sources }: { sources: CanvasSource[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2" data-canvas-sources>
      <span className="text-xs text-muted-foreground">从画布带入</span>
      {sources.map((source) => (
        <Badge key={`${source.kind}:${source.title}`} variant="outline">
          {source.kind}
          <span className="max-w-48 truncate font-normal">{source.title}</span>
        </Badge>
      ))}
    </div>
  )
}

function SurveyDeck({
  draft,
  onChange,
}: {
  draft: SurveyDraft
  onChange: (next: SurveyDraft) => void
}) {
  const [index, setIndex] = React.useState(0)
  const [query, setQuery] = React.useState("")
  const [suggest, setSuggest] = React.useState("")
  const [exitAsk, setExitAsk] = React.useState(false)
  const [created, setCreated] = React.useState<string | null>(null)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const step = DECK_STEPS[index] ?? DECK_STEPS[0]
  const filled = [
    draft.mode !== "",
    draft.question.trim() !== "",
    draft.papers.length > 0,
  ].filter(Boolean).length
  const dirty =
    draft.mode !== "" ||
    draft.question.trim() !== "" ||
    draft.title.trim() !== "" ||
    draft.papers.length > 0
  const visiblePapers = PAPERS.filter((paper) => {
    const needle = query.trim().toLowerCase()
    if (!needle) return true
    return (
      paper.title.toLowerCase().includes(needle) ||
      paper.id.toLowerCase().includes(needle)
    )
  })

  function go(next: number) {
    setIndex(Math.min(Math.max(next, 0), DECK_STEPS.length - 1))
    setSuggest("")
  }

  React.useEffect(() => {
    const node = rootRef.current
    if (!node) return
    const onKey = (event: KeyboardEvent) => {
      if (!node.contains(document.activeElement) && document.activeElement !== node) {
        return
      }
      const target = event.target instanceof HTMLElement ? event.target : null
      const tag = target?.tagName ?? ""
      const typing = tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable === true
      if (typing) return
      if (event.key === "ArrowRight") {
        event.preventDefault()
        if (step.id === "type" && draft.mode === "") return
        go(index + 1)
      } else if (event.key === "ArrowLeft") {
        event.preventDefault()
        go(index - 1)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  function togglePaper(id: string) {
    const papers = draft.papers.includes(id)
      ? draft.papers.filter((item) => item !== id)
      : [...draft.papers, id]
    onChange({ ...draft, papers })
  }

  if (created) {
    return (
      <section
        data-slot="create-survey-deck"
        data-created=""
        className="flex flex-col gap-4 rounded-xl border bg-card p-4"
      >
        <h3 className="text-lg font-medium">调研已创建</h3>
        <p className="text-sm text-muted-foreground">
          「{created}」会带着画布上已经连好的对象开工。关系留在连线上。
        </p>
        <CanvasSources sources={CANVAS_SOURCES} />
        <div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setCreated(null)
              setIndex(0)
            }}
          >
            再看一遍
          </Button>
        </div>
      </section>
    )
  }

  const canAdvance = step.id !== "type" || draft.mode !== ""
  const questionReady = draft.question.trim() !== ""
  const titleValue = draft.title
  const titlePlaceholder = derivedTitle(draft.question) || "留空则用研究问题做标题"

  return (
    <section
      ref={rootRef}
      tabIndex={0}
      data-slot="create-survey-deck"
      data-step={step.id}
      className="flex flex-col gap-4 rounded-xl border bg-card p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-medium">新建文献调研</h3>
        <span className="text-xs text-muted-foreground tabular-nums">
          已填 {filled} / 3
        </span>
        <span className="flex-1" />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (dirty) setExitAsk(true)
            else setIndex(0)
          }}
        >
          关闭
        </Button>
      </header>
      <CanvasSources sources={CANVAS_SOURCES} />
      {exitAsk && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 p-3" role="group" aria-label="先关掉？">
          <p className="text-sm">已经写下的内容留在这次打开里。这次不会创建调研。</p>
          <span className="flex-1" />
          <Button variant="outline" size="sm" onClick={() => setExitAsk(false)}>
            继续填
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setExitAsk(false)
              setIndex(0)
              onChange({ mode: "", question: "", title: "", papers: [] })
            }}
          >
            先关掉
          </Button>
        </div>
      )}
      <ol className="flex items-center gap-2 overflow-x-auto" aria-label="调研步骤">
        {DECK_STEPS.map((item, itemIndex) => {
          const current = item.id === step.id
          const done =
            (item.id === "type" && draft.mode !== "") ||
            (item.id === "question" && draft.question.trim() !== "") ||
            (item.id === "seeds" && draft.papers.length > 0)
          return (
            <li key={item.id} className="flex items-center gap-2">
              {itemIndex > 0 && <span className="h-px w-4 bg-border" aria-hidden="true" />}
              <button
                type="button"
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-1 py-1 text-xs text-muted-foreground",
                  current && "text-foreground"
                )}
                aria-current={current ? "step" : undefined}
                onClick={() => go(itemIndex)}
              >
                <span
                  className={cn(
                    "flex size-5 items-center justify-center rounded-sm border text-xs tabular-nums",
                    current && "border-primary bg-primary text-primary-foreground",
                    !current && done && "border-primary text-primary"
                  )}
                >
                  {done && !current ? <CheckIcon className="size-3" /> : itemIndex + 1}
                </span>
                <span className="whitespace-nowrap">{item.name}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <div className="flex min-h-64 flex-col gap-3">
        {step.id === "type" && (
          <>
            <div>
              <h4 className="text-lg font-medium">这次想做哪种调研？</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                两种调研的收法不一样。这一步必选，不能跳过。
              </p>
            </div>
            <div className="grid gap-3 @xl/main:grid-cols-2" role="radiogroup" aria-label="调研类型">
              {SURVEY_TYPES.map((type) => {
                const selected = draft.mode === type.id
                return (
                  <button
                    key={type.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-selected={selected ? "" : undefined}
                    className={cn(
                      "flex flex-col gap-2 rounded-lg border bg-background p-4 text-left",
                      selected && "border-primary bg-primary/5"
                    )}
                    onClick={() => onChange({ ...draft, mode: type.id })}
                  >
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-medium">{type.name}</span>
                      <span className="text-xs text-muted-foreground">{type.en}</span>
                    </span>
                    <span className="text-sm text-muted-foreground">{type.description}</span>
                    <span className="text-xs">{type.requirement}</span>
                    {selected && (
                      <span className="text-xs text-primary">已选</span>
                    )}
                  </button>
                )
              })}
            </div>
          </>
        )}
        {step.id === "question" && (
          <>
            <div>
              <h4 className="text-lg font-medium">这次调研要回答什么问题？</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                一句话就够。越具体，后面检索越不容易跑偏。
              </p>
            </div>
            <Textarea
              value={draft.question}
              rows={4}
              aria-label="研究问题"
              placeholder="例：稀疏检索在小语料上还够用吗？"
              onChange={(event) => {
                onChange({ ...draft, question: event.target.value })
                setSuggest("")
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSuggest(tighten(draft.question))}
              >
                收成一句
              </Button>
              {suggest !== "" && (
                <>
                  <span className="text-sm">{suggest}</span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      onChange({ ...draft, question: suggest })
                      setSuggest("")
                    }}
                  >
                    用这句
                  </Button>
                </>
              )}
              {suggest === "" && draft.question.trim() === "" && (
                <span className="text-xs text-muted-foreground">先写几句，再收成一条。</span>
              )}
            </div>
          </>
        )}
        {step.id === "seeds" && (
          <>
            <div>
              <h4 className="text-lg font-medium">这次调研从哪些论文出发？</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                选外部文献。可以跳过，跳过不会清掉已经挂上的论文。
              </p>
            </div>
            {draft.papers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {draft.papers.map((id) => (
                  <Badge key={id} variant="secondary">
                    <span className="max-w-52 truncate">{paperTitle(id)}</span>
                    <button
                      type="button"
                      aria-label={`移除 ${paperTitle(id)}`}
                      onClick={() => togglePaper(id)}
                    >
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
              {visiblePapers.length === 0 && (
                <li className="text-sm text-muted-foreground">没有匹配的论文。</li>
              )}
              {visiblePapers.map((paper) => {
                const selected = draft.papers.includes(paper.id)
                return (
                  <li key={paper.id}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left",
                        selected && "border-primary bg-primary/5"
                      )}
                      onClick={() => togglePaper(paper.id)}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-sm border",
                          selected && "border-primary bg-primary text-primary-foreground"
                        )}
                      >
                        {selected && <CheckIcon className="size-3" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm">{paper.title}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{paper.year}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
        {step.id === "review" && (
          <>
            <div>
              <h4 className="text-lg font-medium">确认后创建</h4>
              <p className="mt-1 text-sm text-muted-foreground">
                看一眼再创建。标题留空时，用研究问题的第一行。
              </p>
            </div>
            <dl className="grid gap-3">
              <div className="grid gap-1">
                <dt className="text-xs text-muted-foreground">调研类型</dt>
                <dd className="text-sm">
                  {surveyType(draft.mode)
                    ? `${surveyType(draft.mode)?.name} · ${surveyType(draft.mode)?.requirement}`
                    : "待选"}
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-muted-foreground">研究问题</dt>
                <dd className="text-sm">
                  {draft.question.trim() === "" ? "待补" : draft.question.trim()}
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-xs text-muted-foreground">种子论文</dt>
                <dd className="text-sm">
                  {draft.papers.length === 0
                    ? "没有指定种子论文"
                    : draft.papers.map((id) => paperTitle(id)).join("、")}
                </dd>
              </div>
            </dl>
            <Field>
              <FieldLabel htmlFor="survey-title">标题</FieldLabel>
              <Input
                id="survey-title"
                value={titleValue}
                placeholder={titlePlaceholder}
                onChange={(event) => onChange({ ...draft, title: event.target.value })}
              />
            </Field>
            {!questionReady && (
              <p className="text-sm text-destructive">
                研究问题还空着。
                <Button variant="link" size="sm" onClick={() => go(1)}>
                  回到研究问题
                </Button>
              </p>
            )}
          </>
        )}
      </div>
      <footer className="flex flex-wrap items-center gap-2 border-t pt-3">
        <Button variant="outline" size="sm" disabled={index === 0} onClick={() => go(index - 1)}>
          上一张
        </Button>
        {step.id !== "type" && step.id !== "review" && (
          <Button variant="ghost" size="sm" onClick={() => go(index + 1)}>
            这张先跳过
          </Button>
        )}
        <span className="flex-1" />
        <span className="hidden items-center gap-1 text-xs text-muted-foreground @xl/main:inline-flex">
          <Kbd>←</Kbd>
          <Kbd>→</Kbd>
          翻卡
        </span>
        {step.id === "review" ? (
          <Button
            size="sm"
            disabled={!questionReady || draft.mode === ""}
            onClick={() => setCreated(draft.title.trim() || derivedTitle(draft.question))}
          >
            创建调研
          </Button>
        ) : (
          <Button size="sm" disabled={!canAdvance} onClick={() => go(index + 1)}>
            {step.id === "seeds" ? "查看复核" : "下一张"}
          </Button>
        )}
      </footer>
    </section>
  )
}

function QuestionnaireCard({
  draft,
  onChange,
}: {
  draft: SurveyDraft
  onChange: (next: SurveyDraft) => void
}) {
  const { shouldAnimate } = useMotionConfig()
  const [index, setIndex] = React.useState(0)
  const [other, setOther] = React.useState("")
  const [done, setDone] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const timer = React.useRef<number | null>(null)
  const step = ASK_STEPS[index] ?? ASK_STEPS[0]

  React.useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    }
  }, [])

  function advance(from: number) {
    if (timer.current !== null) window.clearTimeout(timer.current)
    const next = Math.min(from + 1, ASK_STEPS.length - 1)
    if (next === from) return
    if (!shouldAnimate) {
      setIndex(next)
      return
    }
    timer.current = window.setTimeout(() => setIndex(next), 420)
  }

  React.useEffect(() => {
    const node = rootRef.current
    if (!node || done) return
    const onKey = (event: KeyboardEvent) => {
      if (!node.contains(document.activeElement) && document.activeElement !== node) return
      const target = event.target instanceof HTMLElement ? event.target : null
      const tag = target?.tagName ?? ""
      if (tag === "INPUT" || tag === "TEXTAREA" || target?.isContentEditable === true) return
      if (step.id !== "type" && step.id !== "seeds") return
      const digit = Number(event.key)
      if (!Number.isInteger(digit) || digit < 1 || digit > PAPERS.length) return
      if (step.id === "type" && digit > SURVEY_TYPES.length) return
      event.preventDefault()
      if (step.id === "type") {
        const type = SURVEY_TYPES[digit - 1]
        if (!type) return
        onChange({ ...draft, mode: type.id })
        advance(index)
      } else {
        const paper = PAPERS[digit - 1]
        if (!paper) return
        const papers = draft.papers.includes(paper.id)
          ? draft.papers.filter((id) => id !== paper.id)
          : [...draft.papers, paper.id]
        onChange({ ...draft, papers })
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  function addOther() {
    const title = other.trim()
    if (title === "" || draft.papers.includes(title)) return
    onChange({ ...draft, papers: [...draft.papers, title] })
    setOther("")
  }

  return (
    <section
      ref={rootRef}
      tabIndex={0}
      data-slot="create-questionnaire"
      data-step={done ? "done" : step.id}
      className="mx-auto flex w-full max-w-xl flex-col gap-3 rounded-xl border bg-card p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <CanvasSources sources={CANVAS_SOURCES} />
      {done ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-base font-medium">问题已答完</h3>
          <p className="text-sm">
            {surveyType(draft.mode)?.name ?? "未选类型"}
            {draft.question.trim() !== "" ? ` · ${draft.question.trim()}` : ""}
          </p>
          <p className="text-sm text-muted-foreground">
            {draft.papers.length === 0
              ? "没有种子论文"
              : draft.papers.map((id) => paperTitle(id)).join("、")}
          </p>
          <div>
            <Button variant="outline" size="sm" onClick={() => { setDone(false); setIndex(0) }}>
              返回修改
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div>
            <h3 className="text-base font-medium">
              {step.id === "type" && "这次想做哪种调研？"}
              {step.id === "question" && "这次调研要回答什么问题？"}
              {step.id === "seeds" && "从哪些论文出发？"}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {step.id === "type" && "点一行，或按数字键。选中后进入下一题。"}
              {step.id === "question" && "写在这张卡里。回车不会提交整卡。"}
              {step.id === "seeds" && "可以多选。最后一行用来补一张列表里没有的论文。"}
            </p>
          </div>
          {step.id === "type" && (
            <div className="flex flex-col gap-2" role="radiogroup" aria-label="调研类型">
              {SURVEY_TYPES.map((type, typeIndex) => {
                const selected = draft.mode === type.id
                return (
                  <button
                    key={type.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={cn(
                      "flex items-start gap-3 rounded-lg border px-3 py-2 text-left",
                      selected && "border-primary bg-primary/5"
                    )}
                    onClick={() => {
                      onChange({ ...draft, mode: type.id })
                      advance(index)
                    }}
                  >
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium tabular-nums">
                      {typeIndex + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{type.name}</span>
                      <span className="block text-xs text-muted-foreground">{type.description}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
          {step.id === "question" && (
            <Textarea
              value={draft.question}
              rows={3}
              aria-label="研究问题"
              placeholder="例：稀疏检索在小语料上还够用吗？"
              onChange={(event) => onChange({ ...draft, question: event.target.value })}
            />
          )}
          {step.id === "seeds" && (
            <div className="flex flex-col gap-2">
              {PAPERS.map((paper, paperIndex) => {
                const selected = draft.papers.includes(paper.id)
                return (
                  <button
                    key={paper.id}
                    type="button"
                    aria-pressed={selected}
                    className={cn(
                      "flex items-center gap-3 rounded-lg border px-3 py-2 text-left",
                      selected && "border-primary bg-primary/5"
                    )}
                    onClick={() => {
                      const papers = selected
                        ? draft.papers.filter((id) => id !== paper.id)
                        : [...draft.papers, paper.id]
                      onChange({ ...draft, papers })
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-4 shrink-0 items-center justify-center rounded-sm border",
                        selected && "border-primary bg-primary text-primary-foreground"
                      )}
                    >
                      {selected && <CheckIcon className="size-3" />}
                    </span>
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium tabular-nums">
                      {paperIndex + 1}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm">{paper.title}</span>
                  </button>
                )
              })}
              <InputGroup>
                <InputGroupAddon>其他</InputGroupAddon>
                <InputGroupInput
                  value={other}
                  aria-label="其他论文"
                  placeholder="列表里没有的论文"
                  onChange={(event) => setOther(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault()
                      addOther()
                    }
                  }}
                />
              </InputGroup>
            </div>
          )}
          <footer className="flex flex-wrap items-center gap-2 border-t pt-3">
            <div className="flex items-center gap-1" aria-label="问题步骤">
              {ASK_STEPS.map((item, itemIndex) => (
                <Button
                  key={item.id}
                  variant={itemIndex === index ? "default" : "outline"}
                  size="icon-xs"
                  aria-label={`第 ${itemIndex + 1} 题，${item.name}`}
                  aria-current={itemIndex === index ? "step" : undefined}
                  onClick={() => setIndex(itemIndex)}
                >
                  {itemIndex + 1}
                </Button>
              ))}
            </div>
            <span className="flex-1" />
            <Button
              variant="outline"
              size="sm"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              上一题
            </Button>
            <Button
              size="sm"
              disabled={step.id === "type" && draft.mode === ""}
              onClick={() => {
                if (index >= ASK_STEPS.length - 1) setDone(true)
                else setIndex(index + 1)
              }}
            >
              {index >= ASK_STEPS.length - 1 ? "完成" : "下一题"}
            </Button>
          </footer>
        </>
      )}
    </section>
  )
}

function IdeaForm({
  draft,
  onChange,
}: {
  draft: IdeaDraft
  onChange: (next: IdeaDraft) => void
}) {
  const [error, setError] = React.useState("")
  const [created, setCreated] = React.useState(false)
  const score = Number(draft.score)
  const scoreInvalid = draft.score !== "" && (!Number.isFinite(score) || score < 0 || score > 10)

  if (created) {
    return (
      <section
        data-slot="create-idea-form"
        data-created=""
        className="mx-auto flex w-full max-w-md flex-col gap-3 rounded-xl border bg-card p-4"
      >
        <h3 className="text-base font-medium">Idea 已创建</h3>
        <p className="text-sm">{draft.title}</p>
        <CanvasSources sources={CANVAS_SOURCES} />
        <div>
          <Button variant="outline" size="sm" onClick={() => setCreated(false)}>
            返回修改
          </Button>
        </div>
      </section>
    )
  }

  return (
    <form
      data-slot="create-idea-form"
      className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-xl border bg-card p-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (draft.title.trim() === "") {
          setError("标题必填")
          return
        }
        if (scoreInvalid) {
          setError("评分要在 0 到 10 之间")
          return
        }
        setError("")
        setCreated(true)
      }}
    >
      <div>
        <h3 className="text-base font-medium">新建 Idea</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          只有三个字段，所以不翻卡。上游对象来自画布，这里不再选。
        </p>
      </div>
      <CanvasSources sources={CANVAS_SOURCES} />
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="idea-title">标题</FieldLabel>
          <Input
            id="idea-title"
            value={draft.title}
            aria-required
            placeholder="一句话说清要做什么"
            onChange={(event) => {
              onChange({ ...draft, title: event.target.value })
              setError("")
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="idea-body">粗糙想法</FieldLabel>
          <Textarea
            id="idea-body"
            rows={4}
            value={draft.body}
            placeholder="观察到什么、想验证什么、卡在哪"
            onChange={(event) => onChange({ ...draft, body: event.target.value })}
          />
          <FieldDescription>能写多粗写多粗。</FieldDescription>
        </Field>
        <Field data-invalid={scoreInvalid || undefined}>
          <FieldLabel htmlFor="idea-score">评分</FieldLabel>
          <Input
            id="idea-score"
            inputMode="decimal"
            value={draft.score}
            placeholder="0–10，可留空"
            aria-invalid={scoreInvalid || undefined}
            onChange={(event) => onChange({ ...draft, score: event.target.value })}
          />
          {scoreInvalid && <FieldError>评分要在 0 到 10 之间。</FieldError>}
        </Field>
      </FieldGroup>
      {error !== "" && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end">
        <Button type="submit" size="sm">
          创建 Idea
        </Button>
      </div>
    </form>
  )
}

export function CreateCardSchemes({ className }: { className?: string }) {
  const [scheme, setScheme] = React.useState<SchemeId>("deck")
  const [survey, setSurvey] = React.useState<SurveyDraft>({
    mode: "",
    question: "",
    title: "",
    papers: [],
  })
  const [idea, setIdea] = React.useState<IdeaDraft>({
    title: "",
    body: "",
    score: "",
  })

  return (
    <div
      data-slot="create-card-schemes"
      className={cn("@container/main flex flex-col gap-4", className)}
    >
      <SegmentedControl
        selectedKeys={[scheme]}
        onSelectionChange={(keys) => {
          const next = [...keys][0]
          if (next === "deck" || next === "questionnaire" || next === "form") {
            setScheme(next)
          }
        }}
        aria-label="新建卡片方案"
      >
        <SegmentedControlItem id="deck">翻卡向导</SegmentedControlItem>
        <SegmentedControlItem id="questionnaire">问卷卡</SegmentedControlItem>
        <SegmentedControlItem id="form">短表单</SegmentedControlItem>
      </SegmentedControl>
      <p className="text-sm text-muted-foreground">{schemeBlurb(scheme)}</p>
      {scheme === "deck" && <SurveyDeck draft={survey} onChange={setSurvey} />}
      {scheme === "questionnaire" && (
        <QuestionnaireCard draft={survey} onChange={setSurvey} />
      )}
      {scheme === "form" && <IdeaForm draft={idea} onChange={setIdea} />}
    </div>
  )
}
