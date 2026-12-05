"use client"

import * as React from "react"
import { FileTextIcon, MailIcon, PhoneIcon } from "lucide-react"

import { cn } from "@/registry/lib/utils"
import { Button } from "@/registry/ui/button"

export interface RecordField {
  label: string
  value: string
}

export interface RecordTab {
  id: string
  label: string
  rows: Array<{ title: string; meta: string }>
}

export interface RecordPageProps {
  title?: string
  subtitle?: string
  status?: string
  fields?: RecordField[]
  tabs?: RecordTab[]
  className?: string
}

const DEFAULT_FIELDS: RecordField[] = [
  { label: "行业", value: "实验室设备" },
  { label: "席位", value: "38" },
  { label: "负责人", value: "Mina Chen" },
  { label: "续约", value: "11 月 18 日" },
]

const DEFAULT_TABS: RecordTab[] = [
  {
    id: "overview",
    label: "概览",
    rows: [
      { title: "年度合同生效中", meta: "下次续约前先看使用数据" },
      { title: "有一张未逾期发票", meta: "INV-1836 · 已付" },
    ],
  },
  {
    id: "notes",
    label: "笔记",
    rows: [{ title: "财务不接受即时消息里的金额", meta: "本周 · Mina" }],
  },
  {
    id: "files",
    label: "文件",
    rows: [{ title: "使用说明.pdf", meta: "2.4 MB · 上周" }],
  },
]

export function RecordPage({
  title = "北岸实验室",
  subtitle = "客户 · 有生效合同",
  status = "生效",
  fields = DEFAULT_FIELDS,
  tabs = DEFAULT_TABS,
  className,
}: RecordPageProps) {
  const [tab, setTab] = React.useState(tabs[0]?.id ?? "overview")
  const [note, setNote] = React.useState<string | null>(null)
  const active = tabs.find((item) => item.id === tab) ?? tabs[0]
  const frameRef = React.useRef<HTMLDivElement>(null)

  function startResize(event: React.PointerEvent<HTMLDivElement>) {
    const frame = frameRef.current
    if (!frame) return
    const startX = event.clientX
    const current = Number.parseFloat(
      getComputedStyle(frame).getPropertyValue("--aside-w") || "280"
    )
    const move = (ev: PointerEvent) => {
      const next = Math.min(420, Math.max(220, current + ev.clientX - startX))
      frame.style.setProperty("--aside-w", `${next}px`)
    }
    const up = () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }

  return (
    <div
      ref={frameRef}
      data-slot="block-record-page"
      className={cn(
        "@container/record flex h-[560px] w-full overflow-hidden rounded-2xl border bg-background [--aside-w:280px]",
        className
      )}
    >
      <aside className="flex w-full shrink-0 flex-col gap-4 overflow-y-auto border-b p-4 @3xl/record:w-[var(--aside-w)] @3xl/record:border-r @3xl/record:border-b-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{title}</p>
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          </div>
          <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs text-success">
            {status}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setNote("已起草一封跟进邮件")}>
            <MailIcon />
            邮件
          </Button>
          <Button variant="outline" size="sm" onClick={() => setNote("已记下一次通话")}>
            <PhoneIcon />
            通话
          </Button>
          <Button variant="outline" size="sm" onClick={() => setNote("已打开文件抽屉")}>
            <FileTextIcon />
            文件
          </Button>
        </div>
        {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
        <dl className="flex flex-col gap-2 text-sm">
          {fields.map((field) => (
            <div key={field.label} className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">{field.label}</dt>
              <dd className="truncate font-medium tabular-nums">{field.value}</dd>
            </div>
          ))}
        </dl>
      </aside>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="调整侧栏宽度"
        className="hidden w-1.5 shrink-0 cursor-ew-resize bg-border/60 @3xl/record:block"
        onPointerDown={startResize}
      />
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="flex gap-1 border-b px-3 py-2">
          {tabs.map((item) => (
            <Button
              key={item.id}
              variant={item.id === active?.id ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        <ul className="flex flex-col divide-y divide-border overflow-y-auto">
          {(active?.rows ?? []).map((row) => (
            <li key={row.title} className="flex items-center justify-between gap-3 px-4 py-3">
              <span className="min-w-0 truncate text-sm">{row.title}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{row.meta}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
