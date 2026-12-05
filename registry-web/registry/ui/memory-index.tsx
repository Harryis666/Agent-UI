"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import { Input } from "@/registry/ui/input"

export interface MemoryThread {
  id: string
  title: string
  preview: string
  agent: string
  when: string
  group: string
  count: number
}

const DEFAULT_THREADS: MemoryThread[] = [
  {
    id: "t1",
    title: "整理本季销售简报",
    preview: "收入稳住了，风险在逾期而不是新单。",
    agent: "Atlas",
    when: "09:12",
    group: "今天",
    count: 6,
  },
  {
    id: "t2",
    title: "归纳客户反馈",
    preview: "重复的是导入冲突，以及续约前要看使用数据。",
    agent: "Nova",
    when: "07:40",
    group: "今天",
    count: 4,
  },
  {
    id: "t3",
    title: "为即将到期的合同草拟提醒",
    preview: "北岸实验室 11 月 18 日续约，先约一次看数据。",
    agent: "Quinn",
    when: "昨天",
    group: "昨天",
    count: 8,
  },
  {
    id: "t4",
    title: "哪些客户最容易流失",
    preview: "三个账户用量低、有逾期，而且没有续约回复。",
    agent: "Rhea",
    when: "10 月 21 日",
    group: "更早",
    count: 5,
  },
]

export function MemoryIndex({
  threads = DEFAULT_THREADS,
  className,
}: {
  threads?: MemoryThread[]
  className?: string
}) {
  const [items, setItems] = React.useState(threads)
  const [agent, setAgent] = React.useState("全部")
  const [query, setQuery] = React.useState("")
  const [opened, setOpened] = React.useState<string | null>(null)
  const agents = ["全部", ...new Set(items.map((item) => item.agent))]
  const visible = items.filter((item) => {
    const byAgent = agent === "全部" || item.agent === agent
    const byQuery = `${item.title} ${item.preview}`.toLowerCase().includes(query.trim().toLowerCase())
    return byAgent && byQuery
  })
  const groups = [...new Set(visible.map((item) => item.group))]
  const active = items.find((item) => item.id === opened)

  return (
    <div data-slot="memory-index" className={cn("flex h-[520px] w-full flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {agents.map((name) => (
          <Button
            key={name}
            variant={agent === name ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setAgent(name)}
          >
            {name}
          </Button>
        ))}
        <div className="ml-auto w-48">
          <Input
            value={query}
            placeholder="搜索对话"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      {active ? (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">{active.title}</p>
            <Button variant="ghost" size="sm" onClick={() => setOpened(null)}>
              返回
            </Button>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{active.preview}</p>
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          {groups.length === 0 ? (
            <p className="px-2 py-6 text-sm text-muted-foreground">没有匹配的对话。</p>
          ) : (
            groups.map((group) => (
              <section key={group} className="mb-3">
                <p className="px-1 py-1 text-xs text-muted-foreground">{group}</p>
                <ul className="flex flex-col gap-2">
                  {visible
                    .filter((item) => item.group === group)
                    .map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setOpened(item.id)}
                          className="flex w-full items-start justify-between gap-3 rounded-xl border bg-card px-3 py-3 text-left hover:bg-accent/40"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{item.title}</span>
                            <span className="mt-1 block line-clamp-2 text-xs text-muted-foreground">
                              {item.preview}
                            </span>
                          </span>
                          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            {item.count} · {item.when}
                          </span>
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            ))
          )}
        </div>
      )}
    </div>
  )
}
