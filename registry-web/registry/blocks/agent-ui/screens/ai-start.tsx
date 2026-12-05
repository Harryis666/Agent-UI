"use client"

import * as React from "react"
import { ArrowUpIcon, CheckIcon } from "lucide-react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface AiStartTemplate {
  id: string
  name: string
  blurb: string
}

export interface AiStartProps {
  heading?: string
  body?: string
  examples?: string[]
  templates?: AiStartTemplate[]
  className?: string
}

const DEFAULT_EXAMPLES = [
  "逾期 7 天就起草一封提醒",
  "新线索进来时通知 Quinn",
  "合同签完后整理一份入职清单",
]

const DEFAULT_TEMPLATES: AiStartTemplate[] = [
  { id: "renewal", name: "续约提醒", blurb: "到期前 60 天开始跟进" },
  { id: "overdue", name: "逾期催收", blurb: "发票逾期后每天检查一次" },
  { id: "welcome", name: "欢迎新客户", blurb: "合同签署后发出下一步" },
]

function stepsFor(text: string) {
  return [
    `读懂请求：${text.slice(0, 28)}`,
    "放上一个触发器",
    "接上负责人和通知",
  ]
}

export function AiStart({
  heading = "想怎么开始？",
  body = "用一句话描述，或者从下面的模板出发。",
  examples = DEFAULT_EXAMPLES,
  templates = DEFAULT_TEMPLATES,
  className,
}: AiStartProps) {
  const { shouldAnimate } = useMotionConfig()
  const [prompt, setPrompt] = React.useState("")
  const [example, setExample] = React.useState(0)
  const [picked, setPicked] = React.useState<string[] | null>(null)
  const [done, setDone] = React.useState(0)
  const [chosenTemplate, setChosenTemplate] = React.useState<string | null>(null)
  const timers = React.useRef<number[]>([])

  React.useEffect(() => {
    if (!shouldAnimate || prompt || picked) return
    const id = window.setInterval(
      () => setExample((index) => (index + 1) % examples.length),
      3800
    )
    return () => window.clearInterval(id)
  }, [examples.length, picked, prompt, shouldAnimate])

  React.useEffect(() => {
    return () => {
      for (const id of timers.current) window.clearTimeout(id)
    }
  }, [])

  function build(text: string) {
    const lines = stepsFor(text)
    for (const id of timers.current) window.clearTimeout(id)
    timers.current = []
    setPicked(lines)
    setDone(shouldAnimate ? 0 : lines.length)
    if (!shouldAnimate) return
    lines.forEach((_, index) => {
      const timer = window.setTimeout(() => setDone(index + 1), 400 * (index + 1))
      timers.current.push(timer)
    })
  }

  return (
    <div
      data-slot="block-ai-start"
      className={cn(
        "@container/start relative flex min-h-[520px] w-full flex-col items-center overflow-y-auto rounded-2xl border bg-background px-4 py-10",
        className
      )}
    >
      <div className="flex w-full max-w-xl flex-col items-center gap-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold">{heading}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{body}</p>
        </div>

        {picked ? (
          <div role="status" className="w-full rounded-2xl border bg-card p-4">
            <p className="text-sm font-medium">正在搭好这几步</p>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">“{prompt}”</p>
            <ul className="mt-3 flex flex-col gap-2">
              {picked.map((line, index) => {
                const finished = index < done
                return (
                  <li key={line} className="flex items-center gap-2 text-sm">
                    <span
                      className={cn(
                        "flex size-5 items-center justify-center rounded-full border",
                        finished ? "bg-primary text-primary-foreground" : "text-transparent"
                      )}
                    >
                      <CheckIcon className="size-3" />
                    </span>
                    <span className={finished ? "text-foreground" : "text-muted-foreground"}>
                      {line}
                    </span>
                  </li>
                )
              })}
            </ul>
            {done >= picked.length ? (
              <p className="mt-3 text-xs text-success">已经放上画布，可以继续改。</p>
            ) : null}
          </div>
        ) : (
          <form
            className="flex w-full items-end gap-2 rounded-2xl border bg-card p-3"
            onSubmit={(event) => {
              event.preventDefault()
              const text = prompt.trim() || examples[example] || ""
              setPrompt(text)
              build(text)
            }}
          >
            <textarea
              value={prompt}
              placeholder={examples[example]}
              rows={2}
              onChange={(event) => setPrompt(event.target.value)}
              className="min-h-12 flex-1 resize-none bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" size="icon-sm" aria-label="开始搭建">
              <ArrowUpIcon />
            </Button>
          </form>
        )}

        <div className="grid w-full grid-cols-1 gap-2 @xl/start:grid-cols-3">
          {templates.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => {
                setChosenTemplate(template.name)
                setPrompt(template.blurb)
                build(template.blurb)
              }}
              className={cn(
                "rounded-xl border bg-card p-3 text-left",
                chosenTemplate === template.name && "border-ring"
              )}
            >
              <span className="block text-sm font-medium">{template.name}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{template.blurb}</span>
            </button>
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setPicked(null)
            setPrompt("")
            setChosenTemplate(null)
          }}
        >
          从空白开始
        </Button>
      </div>
    </div>
  )
}
