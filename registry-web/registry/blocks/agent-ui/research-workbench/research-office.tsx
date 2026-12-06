"use client"

import * as React from "react"
import {
  CheckIcon,
  CoffeeIcon,
  Loader2Icon,
  MessageSquareIcon,
  ScrollTextIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"

import { cn } from "../../../lib/utils.ts"
import { Button } from "../../../ui/button.tsx"
import { PortalContainerProvider, usePortalContainer } from "../../../ui/portal-container.tsx"

/** Activity vocabulary shared with the host's deterministic tool projection. */
export type OfficeActivity =
  | "idle"
  | "literature"
  | "coding"
  | "visualizing"
  | "reviewing"
  | "waiting_approval"
  | "error"

export interface OfficeAgent {
  id: string
  name: string
  activity: OfficeActivity
  runId?: string
  sessionId?: string
  summary?: string
  runtime?: "dsh-native" | "claude-code" | "codex"
}

/** Percent-based placement so the manifest survives any stage width. */
export interface OfficeDesk {
  id: string
  x: number
  y: number
  agentId?: string
}

export interface OfficeRestArea {
  x: number
  y: number
}

export interface OfficeSprite {
  sheet: string
  frames: number
  fps: number
}

export interface OfficeManifest {
  width: number
  height: number
  desks: OfficeDesk[]
  restArea: OfficeRestArea
  /** Missing entries render the asset-free placeholder rather than an empty desk. */
  sprites?: Record<string, OfficeSprite>
}

export interface OfficeWeekDay {
  date: string
  count: number | null
}

export interface ResearchOfficeProps {
  agents: OfficeAgent[]
  manifest: OfficeManifest
  /** `null` means the host has no counter for that figure; render "未提供", never `0`. */
  stats?: { todayTokens: number | null; activeRuns: number | null; week: readonly OfficeWeekDay[] }
  selectedId?: string
  onSelect?: (agentId: string) => void
  onOpenChat?: (agentId: string) => void
  onOpenLog?: (runId: string) => void
  onApprove?: (runId: string) => void
  onReject?: (runId: string) => void
  loading?: boolean
  degraded?: string
  className?: string
}

const ACTIVITY_LABEL: Record<OfficeActivity, string> = {
  idle: "待命",
  literature: "查文献",
  coding: "写代码",
  visualizing: "画图",
  reviewing: "审阅",
  waiting_approval: "等确认",
  error: "出错",
}

const ACTIVITY_DOT: Record<OfficeActivity, string> = {
  idle: "bg-muted-foreground",
  literature: "bg-chart-1",
  coding: "bg-chart-2",
  visualizing: "bg-chart-3",
  reviewing: "bg-chart-4",
  waiting_approval: "bg-warning",
  error: "bg-destructive",
}

const errorOrDegraded = (activity: OfficeActivity) => activity === "error"

function Sprite({ agent, sprite }: { agent: OfficeAgent; sprite: OfficeSprite | undefined }) {
  // Without artwork the desk still shows who is there and what they are doing.
  if (!sprite) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "grid size-8 place-items-center rounded-md bg-muted font-mono text-xs text-foreground",
          errorOrDegraded(agent.activity) && "bg-destructive/15 text-destructive",
        )}
      >
        {agent.name.slice(0, 1)}
      </span>
    )
  }
  return (
    <span
      aria-hidden="true"
      className="block size-8 bg-no-repeat"
      style={{
        backgroundImage: `url("${sprite.sheet}")`,
        backgroundSize: `${sprite.frames * 100}% 700%`,
        backgroundPosition: `${(100 / Math.max(1, sprite.frames - 1)) * 0}% ${(100 / 6) * Object.keys(ACTIVITY_LABEL).indexOf(agent.activity)}%`,
        imageRendering: "pixelated",
      }}
    />
  )
}

function OfficePopover({
  agent,
  onClose,
  onOpenChat,
  onOpenLog,
  onApprove,
  onReject,
}: {
  agent: OfficeAgent
  onClose: () => void
  onOpenChat?: (agentId: string) => void
  onOpenLog?: (runId: string) => void
  onApprove?: (runId: string) => void
  onReject?: (runId: string) => void
}) {
  const container = usePortalContainer()
  const waiting = agent.activity === "waiting_approval"
  return (
    <PortalContainerProvider container={container}>
      <div
        role="dialog"
        aria-label={`${agent.name} 的当前任务`}
        data-slot="office-popover"
        className="pointer-events-auto absolute z-10 w-64 rounded-lg border bg-card p-3 text-sm text-card-foreground shadow-md"
      >
        <div className="flex items-start justify-between gap-2">
          <strong className="min-w-0 break-words">{agent.name}</strong>
          <Button type="button" size="sm" variant="ghost" onClick={onClose} aria-label="关闭浮卡">
            <XIcon aria-hidden="true" />
          </Button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {ACTIVITY_LABEL[agent.activity]}
          {agent.runtime && agent.runtime !== "dsh-native" ? ` · ${agent.runtime}` : ""}
        </p>
        {agent.summary ? <p className="mt-2 break-words">{agent.summary}</p> : null}
        <div className="mt-3 flex flex-wrap gap-2">
          {agent.sessionId && onOpenChat ? (
            <Button type="button" size="sm" variant="secondary" onClick={() => onOpenChat(agent.id)}>
              <MessageSquareIcon aria-hidden="true" />
              进入对话
            </Button>
          ) : null}
          {agent.runId && onOpenLog ? (
            <Button type="button" size="sm" variant="secondary" onClick={() => onOpenLog(agent.runId!)}>
              <ScrollTextIcon aria-hidden="true" />
              查看日志
            </Button>
          ) : null}
          {waiting && agent.runId && onApprove ? (
            <Button type="button" size="sm" onClick={() => onApprove(agent.runId!)}>
              <CheckIcon aria-hidden="true" />
              允许
            </Button>
          ) : null}
          {waiting && agent.runId && onReject ? (
            <Button type="button" size="sm" variant="destructive" onClick={() => onReject(agent.runId!)}>
              <XIcon aria-hidden="true" />
              拒绝
            </Button>
          ) : null}
        </div>
      </div>
    </PortalContainerProvider>
  )
}

function StatValue({ value, suffix }: { value: number | null; suffix: string }) {
  return (
    <span className="text-lg font-semibold tabular-nums">
      {value === null ? <span className="text-sm font-normal text-muted-foreground">未提供</span> : `${value}${suffix}`}
    </span>
  )
}

function ResearchOffice({
  agents,
  manifest,
  stats,
  selectedId,
  onSelect,
  onOpenChat,
  onOpenLog,
  onApprove,
  onReject,
  loading,
  degraded,
  className,
}: ResearchOfficeProps) {
  const [openId, setOpenId] = React.useState<string | null>(null)
  const byId = new Map(agents.map(agent => [agent.id, agent]))
  const seated = new Set(manifest.desks.map(desk => desk.agentId).filter(Boolean))
  const resting = agents.filter(agent => !seated.has(agent.id))
  const selected = openId ? byId.get(openId) : undefined
  const selectedDesk = manifest.desks.find(desk => desk.agentId === openId)

  if (loading) {
    return (
      <div className={cn("grid h-full place-items-center text-sm text-muted-foreground", className)} role="status">
        <span className="flex items-center gap-2">
          <Loader2Icon aria-hidden="true" className="size-4 animate-spin" />
          正在读取团队成员…
        </span>
      </div>
    )
  }

  return (
    <div className={cn("grid min-h-0 grid-cols-1 gap-4 @4xl/agents:grid-cols-[minmax(0,68fr)_minmax(0,32fr)]", className)}>
      <div className="relative min-h-[420px] overflow-hidden rounded-xl border bg-muted/30">
        {degraded ? (
          <p role="status" className="flex items-start gap-2 border-b bg-warning/10 px-3 py-2 text-xs text-warning">
            <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            <span className="min-w-0 break-words">{degraded}</span>
          </p>
        ) : null}
        <div className="relative h-[420px] w-full">
          <span
            aria-hidden="true"
            className="absolute flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground"
            style={{ left: `${manifest.restArea.x}%`, top: `${manifest.restArea.y}%` }}
          >
            <CoffeeIcon aria-hidden="true" className="size-3.5" />
            休息区
          </span>
          {manifest.desks.map(desk => {
            const agent = desk.agentId ? byId.get(desk.agentId) : undefined
            const active = agent && agent.id === selectedId
            return (
              <div
                key={desk.id}
                className="absolute"
                style={{ left: `${desk.x}%`, top: `${desk.y}%` }}
              >
                {agent ? (
                  <button
                    type="button"
                    onClick={() => {
                      setOpenId(agent.id)
                      onSelect?.(agent.id)
                    }}
                    aria-label={`${agent.name} · ${ACTIVITY_LABEL[agent.activity]}`}
                    aria-expanded={openId === agent.id}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-lg border bg-card px-2 py-1.5 text-xs shadow-sm motion-safe:transition-transform",
                      agent.activity !== "idle" && agent.activity !== "waiting_approval" && agent.activity !== "error" && "motion-safe:animate-pulse",
                      active && "ring-2 ring-ring",
                    )}
                  >
                    <Sprite agent={agent} sprite={manifest.sprites?.[agent.id]} />
                    <span className="max-w-24 truncate">{agent.name}</span>
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <span aria-hidden="true" className={cn("size-1.5 rounded-full", ACTIVITY_DOT[agent.activity])} />
                      {ACTIVITY_LABEL[agent.activity]}
                    </span>
                  </button>
                ) : (
                  <span aria-hidden="true" className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
                    空工位
                  </span>
                )}
                {selected && selectedDesk?.id === desk.id ? (
                  <OfficePopover
                    agent={selected}
                    onClose={() => setOpenId(null)}
                    {...(onOpenChat ? { onOpenChat } : {})}
                    {...(onOpenLog ? { onOpenLog } : {})}
                    {...(onApprove ? { onApprove } : {})}
                    {...(onReject ? { onReject } : {})}
                  />
                ) : null}
              </div>
            )
          })}
        </div>
        {resting.length > 0 ? (
          <ul className="absolute bottom-2 left-2 flex flex-wrap gap-2">
            {resting.map(agent => (
              <li key={agent.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOpenId(agent.id)
                    onSelect?.(agent.id)
                  }}
                  className="flex items-center gap-1 rounded-full border bg-card px-2 py-1 text-xs"
                >
                  <span aria-hidden="true" className={cn("size-1.5 rounded-full", ACTIVITY_DOT[agent.activity])} />
                  {agent.name}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <aside className="flex min-h-0 flex-col gap-3 rounded-xl border bg-card p-3 text-card-foreground">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <p className="text-xs text-muted-foreground">今日消耗 Token</p>
            <StatValue value={stats?.todayTokens ?? null} suffix="" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">并行活跃任务</p>
            <StatValue value={stats?.activeRuns ?? null} suffix="" />
          </div>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">本周科研活跃</p>
          <ol className="mt-1 flex gap-1.5">
            {(stats?.week ?? []).map(day => (
              <li key={day.date} className="grid place-items-center gap-1">
                <span
                  aria-hidden="true"
                  className={cn("size-2.5 rounded-full", day.count === null ? "border" : day.count > 0 ? "bg-chart-1" : "bg-muted")}
                />
                <span className="text-[10px] tabular-nums text-muted-foreground">{day.date.slice(5)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">
          <p className="text-xs text-muted-foreground">全部任务流</p>
          <ul className="mt-1 grid gap-1">
            {agents.length === 0 ? <li className="text-xs text-muted-foreground">还没有任务记录。</li> : null}
            {agents
              .filter(agent => agent.runId)
              .map(agent => (
                <li key={agent.id}>
                  <button
                    type="button"
                    onClick={() => (agent.sessionId && onOpenChat ? onOpenChat(agent.id) : agent.runId ? onOpenLog?.(agent.runId) : undefined)}
                    className="grid w-full gap-0.5 rounded-md px-1 py-1 text-left text-xs hover:bg-muted"
                  >
                    <span className="truncate">{agent.summary ?? agent.name}</span>
                    <span className="text-muted-foreground">{ACTIVITY_LABEL[agent.activity]}</span>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      </aside>
    </div>
  )
}

export { ResearchOffice }
