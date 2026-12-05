"use client"

import * as React from "react"
import { PlayIcon } from "lucide-react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface WorkflowNode {
  id: string
  column: "when" | "flow" | "then"
  title: string
  body: string
  live?: boolean
}

export interface WorkflowCanvasProps {
  name?: string
  summary?: string
  nodes?: WorkflowNode[]
  className?: string
}

const DEFAULT_NODES: WorkflowNode[] = [
  {
    id: "trigger",
    column: "when",
    title: "线索被创建",
    body: "有人新增一条线索，或一封邮件被认成线索。",
    live: true,
  },
  {
    id: "schedule",
    column: "when",
    title: "发生的当下",
    body: "不排日程，事件一到就跑。",
  },
  {
    id: "rule",
    column: "flow",
    title: "分给下一位销售",
    body: "轮流指定负责人，并在两天内建一条确认任务。",
  },
  {
    id: "task",
    column: "then",
    title: "建立任务",
    body: "标题用线索名，负责人就是刚分到的人。",
  },
  {
    id: "notify",
    column: "then",
    title: "通知收件箱",
    body: "给负责人留一条内部消息。",
  },
]

const COLUMNS = [
  { id: "when", label: "当" },
  { id: "flow", label: "流程" },
  { id: "then", label: "然后" },
] as const

export function WorkflowCanvas({
  name = "路由新线索",
  summary = "每条新线索交给下一位销售，并在两天内生成确认任务。",
  nodes = DEFAULT_NODES,
  className,
}: WorkflowCanvasProps) {
  const { shouldAnimate } = useMotionConfig()
  const [view, setView] = React.useState<"list" | "canvas">("canvas")
  const [selected, setSelected] = React.useState(nodes[0]?.id ?? "")
  const [enabled, setEnabled] = React.useState(true)
  const [running, setRunning] = React.useState<number | null>(null)
  const [log, setLog] = React.useState<string[]>(["昨天 · 1 次匹配"])
  const timers = React.useRef<number[]>([])
  const active = nodes.find((node) => node.id === selected) ?? nodes[0]

  React.useEffect(() => {
    return () => {
      for (const id of timers.current) window.clearTimeout(id)
    }
  }, [])

  function runNow() {
    for (const id of timers.current) window.clearTimeout(id)
    timers.current = []
    if (!shouldAnimate) {
      setRunning(nodes.length)
      setLog((prev) => ["刚刚 · 手动运行", ...prev].slice(0, 4))
      return
    }
    setRunning(0)
    nodes.forEach((_, index) => {
      const timer = window.setTimeout(() => setRunning(index + 1), 280 * (index + 1))
      timers.current.push(timer)
    })
    const done = window.setTimeout(() => {
      setLog((prev) => ["刚刚 · 手动运行", ...prev].slice(0, 4))
    }, 280 * (nodes.length + 1))
    timers.current.push(done)
  }

  return (
    <div
      data-slot="block-workflow-canvas"
      className={cn(
        "@container/flow flex h-[560px] w-full overflow-hidden rounded-2xl border bg-background",
        className
      )}
    >
      <div className="relative min-w-0 flex-1 overflow-auto bg-muted/20 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{summary}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={view === "list" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setView("list")}
            >
              列表
            </Button>
            <Button
              variant={view === "canvas" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setView("canvas")}
            >
              画布
            </Button>
            <Button size="sm" onClick={runNow} disabled={!enabled}>
              <PlayIcon />
              现在运行
            </Button>
          </div>
        </div>
        {view === "list" ? (
          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="flex items-center justify-between gap-3 px-3 py-3 text-sm">
              <span className="font-medium">{name}</span>
              <button
                type="button"
                aria-pressed={enabled}
                onClick={() => setEnabled((value) => !value)}
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs",
                  enabled ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
                )}
              >
                {enabled ? "开启" : "暂停"}
              </button>
            </div>
            <p className="px-3 pb-3 text-xs text-muted-foreground">
              触发：线索被创建 · 日程：发生时 · 步骤 {nodes.length}
            </p>
          </div>
        ) : null}
        <div className={cn("grid grid-cols-1 gap-3 @3xl/flow:grid-cols-3", view === "list" && "hidden")}>
          {COLUMNS.map((column) => (
            <div key={column.id} className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">{column.label}</p>
              {nodes
                .filter((node) => node.column === column.id)
                .map((node) => {
                  const index = nodes.findIndex((item) => item.id === node.id)
                  const lit = running !== null && index < running
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => setSelected(node.id)}
                      className={cn(
                        "rounded-xl border bg-card p-3 text-left",
                        selected === node.id && "border-ring",
                        lit && "bg-accent"
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{node.title}</span>
                        {node.live ? (
                          <span className="text-xs text-success">进行中</span>
                        ) : null}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">{node.body}</span>
                    </button>
                  )
                })}
            </div>
          ))}
        </div>
      </div>
      <aside className="hidden w-64 shrink-0 flex-col gap-3 border-l p-4 @3xl/flow:flex">
        <p className="text-sm font-semibold">{active?.title}</p>
        <p className="text-xs text-muted-foreground">{active?.body}</p>
        <div className="rounded-xl border px-3 py-2 text-xs text-success">检查通过，可以运行</div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">最近运行</p>
          <ul className="flex flex-col gap-1 text-sm">
            {log.map((item) => (
              <li key={item} className="truncate">
                {item}
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}
