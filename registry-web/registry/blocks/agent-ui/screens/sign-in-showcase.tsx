"use client"

import * as React from "react"
import { CalendarIcon, GitBranchIcon, LinkIcon, StickyNoteIcon } from "lucide-react"

import { useMotionConfig } from "@/registry/hooks/use-motion-config"
import { cn } from "@/registry/lib/utils"

const SCENES = [
  {
    title: "工具进同一处",
    body: "收款、消息和日历汇进工作台，再从这里发出去。",
    icon: LinkIcon,
  },
  {
    title: "记录自己连上",
    body: "客户、合同和发票保持同步，不用再对一遍。",
    icon: LinkIcon,
  },
  {
    title: "会议自己记笔记",
    body: "开完会，摘要和任务已经躺在记录旁边。",
    icon: StickyNoteIcon,
  },
  {
    title: "流程在你休息时跑",
    body: "设一次触发器，提醒和分派会自己继续。",
    icon: GitBranchIcon,
  },
] as const

export function SignInShowcase({ className }: { className?: string }) {
  const { shouldAnimate } = useMotionConfig()
  const [scene, setScene] = React.useState(0)
  const current = SCENES[scene] ?? SCENES[0]
  const Icon = current.icon

  React.useEffect(() => {
    if (!shouldAnimate) return
    const id = window.setInterval(() => {
      setScene((index) => (index + 1) % SCENES.length)
    }, 4200)
    return () => window.clearInterval(id)
  }, [shouldAnimate])

  return (
    <div
      data-slot="block-sign-in-showcase"
      className={cn(
        "flex min-h-[420px] w-full flex-col justify-between rounded-2xl border bg-card p-8",
        className
      )}
    >
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <CalendarIcon className="size-4" />
        登录旁的展示
      </div>
      <div key={current.title} className="flex max-w-md flex-col gap-3 motion-safe:animate-in motion-safe:fade-in">
        <span className="flex size-12 items-center justify-center rounded-2xl border bg-background">
          <Icon className="size-5" />
        </span>
        <h2 className="text-2xl font-semibold">{current.title}</h2>
        <p className="text-sm text-muted-foreground">{current.body}</p>
      </div>
      <div className="flex gap-2">
        {SCENES.map((item, index) => (
          <button
            key={item.title}
            type="button"
            aria-label={item.title}
            aria-pressed={index === scene}
            onClick={() => setScene(index)}
            className={cn(
              "h-1.5 rounded-full",
              index === scene ? "w-8 bg-primary" : "w-4 bg-muted-foreground/30"
            )}
          />
        ))}
      </div>
    </div>
  )
}
