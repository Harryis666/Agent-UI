"use client"

import * as React from "react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"
import {
  Message,
  MessageAvatar,
  MessageContent,
} from "@/registry/ui/message"

interface Thread {
  id: string
  name: string
  company: string
  preview: string
  messages: Array<{ id: string; author: string; text: string; mine?: boolean }>
}

const THREADS: Thread[] = [
  {
    id: "v",
    name: "林夏",
    company: "北岸实验室",
    preview: "周四下午两点可以。",
    messages: [
      { id: "1", author: "林夏", text: "下周能留 30 分钟看一下使用情况吗？" },
      { id: "2", author: "Mina", text: "周四下午两点可以，我把数字带上。", mine: true },
      { id: "3", author: "林夏", text: "周四下午两点可以。谢谢。" },
    ],
  },
  {
    id: "o",
    name: "Owen",
    company: "南湾制造",
    preview: "逾期那张发票我先内部确认。",
    messages: [{ id: "1", author: "Owen", text: "逾期那张发票我先内部确认。" }],
  },
]

export function MessageInbox({ className }: { className?: string }) {
  const [activeId, setActiveId] = React.useState(THREADS[0].id)
  const [draft, setDraft] = React.useState("")
  const [extra, setExtra] = React.useState<Record<string, Thread["messages"]>>({})
  const [action, setAction] = React.useState<string | null>(null)
  const active = THREADS.find((item) => item.id === activeId) ?? THREADS[0]
  const messages = [...active.messages, ...(extra[active.id] ?? [])]

  return (
    <div
      data-slot="block-message-inbox"
      className={cn(
        "@container/inbox flex h-[520px] w-full overflow-hidden rounded-2xl border bg-background",
        className
      )}
    >
      <aside className="w-full shrink-0 overflow-y-auto border-b @3xl/inbox:w-64 @3xl/inbox:border-r @3xl/inbox:border-b-0">
        {THREADS.map((thread) => (
          <button
            key={thread.id}
            type="button"
            onClick={() => setActiveId(thread.id)}
            className={cn(
              "flex w-full flex-col gap-0.5 px-3 py-3 text-left",
              thread.id === active.id ? "bg-accent" : "hover:bg-muted"
            )}
          >
            <span className="truncate text-sm font-medium">
              {thread.name} · {thread.company}
            </span>
            <span className="truncate text-xs text-muted-foreground">{thread.preview}</span>
          </button>
        ))}
      </aside>
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap gap-2 border-b p-3">
          {["记成任务", "附上文件", "约一次通话"].map((label) => (
            <Button key={label} variant="outline" size="sm" onClick={() => setAction(`已选择：${label}`)}>
              {label}
            </Button>
          ))}
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
          {messages.map((message) => (
            <Message key={message.id} align={message.mine ? "end" : "start"}>
              <MessageAvatar>
                <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs">
                  {message.author.slice(0, 1)}
                </span>
              </MessageAvatar>
              <MessageContent>
                <p className="text-xs text-muted-foreground">{message.author}</p>
                <p className="text-sm">{message.text}</p>
              </MessageContent>
            </Message>
          ))}
          {action ? <p className="text-xs text-muted-foreground">{action}</p> : null}
        </div>
        <form
          className="flex gap-2 border-t p-3"
          onSubmit={(event) => {
            event.preventDefault()
            const text = draft.trim()
            if (!text) return
            setExtra((prev) => ({
              ...prev,
              [active.id]: [
                ...(prev[active.id] ?? []),
                { id: `m-${Date.now()}`, author: "Mina", text, mine: true },
              ],
            }))
            setDraft("")
          }}
        >
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={`写给 ${active.name}`}
            className="h-9 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm outline-none"
          />
          <Button type="submit" size="sm">
            发送
          </Button>
        </form>
      </section>
    </div>
  )
}
